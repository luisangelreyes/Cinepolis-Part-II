"""
=============================================================================
EXTRACTOR MATILDE — v7.5 (BLINDADO + COBERTURA TOTAL + CLASIFICACION TBC/S/C)
=============================================================================

Mejoras sobre Matilde v6:
  1. Clasificacion exacta (TBC y S/C):
     Acepta {'AA', 'A', 'B', 'B15', 'C', 'D', 'TBC', 'S/C'}.
     Nunca sobreescribe 'TBC', 'S/C' ni valores vacios con 'A'.
  2. Fase 1 anti-corte prematuro:
     En lugar de cortar tras la primera respuesta GraphQL (pares > 0), espera
     estabilizacion de red (sin nuevas respuestas billboards/graphql por 4s)
     con scroll progresivo y exige un umbral minimo de peliculas por complejo
     (>=8 tradicionales, >=5 VIP) antes de darlo por completo.
  3. Fase 1.5 Rescate API-First inteligente (0 o incompletos):
     Rescata tanto complejos con 0 peliculas como complejos incompletos
     (< umbral). Ademas, guarda directamente los horarios encontrados en
     Fase 1.5 para no consultarlos dos veces en Fase 2.
  4. Fase 2 con cola de recuperacion final:
     Cualquier par (complejo, pelicula) que agote reintentos por HTTP 429 o
     error de red pasa a una ronda final de recuperacion tras enfriamiento.
  5. Soft-Delete protegido POR COMPLEJO:
     Solo desactiva funciones anteriores en complejos que obtuvieron >= 10
     funciones en esta corrida, evitando borrar carteleras por fallos parciales.
  6. Carga masiva en segundos a servidor remoto PostgreSQL (lee backend/.env)
     mediante tabla temporal staging + INSERT ... SELECT.

Uso:
  python matilde_v7_worker_playwright.py            (extraccion completa + BD)
  python matilde_v7_worker_playwright.py --solo-bd  (re-inyecta desde JSON local)
=============================================================================
"""

import os
import time
import random
import sys
import json
import traceback
from datetime import datetime, timedelta

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(__file__), "../.env"))
except ImportError:
    pass

DEFAULT_DB_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:1234@localhost:5432/secret_wars"
)

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None

try:
    from curl_cffi import requests as cffi_requests
except ImportError:
    cffi_requests = None

# ─── Forzar UTF-8 en consola Windows ───
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

# ═══════════════════════════════════════════════════════════════════════════
# CONFIGURACION
# ═══════════════════════════════════════════════════════════════════════════

COMPLEJOS = [
    {"nombre": "La Florida Acayucan",      "slug": "cinepolis-la-florida-acayucan",           "vip": False},
    {"nombre": "VIP El Dorado Veracruz",   "slug": "cinepolis-vip-el-dorado-veracruz",        "vip": True},
    {"nombre": "Las Americas Veracruz",    "slug": "cinepolis-las-americas-veracruz",         "vip": False},
    {"nombre": "VIP Las Americas Veracruz","slug": "cinepolis-vip-las-americas-veracruz",     "vip": True},
    {"nombre": "El Dorado Coatzacoalcos",  "slug": "cinepolis-el-dorado-coatzacoalcos",       "vip": False},
    {"nombre": "Acaya Coatzacoalcos",      "slug": "cinepolis-acaya-coatzacoalcos",           "vip": False},
    {"nombre": "Plaza Shangri La Cordoba", "slug": "cinepolis-plaza-shangri-la-cordoba",      "vip": False},
    {"nombre": "Plaza Museo Xalapa",       "slug": "cinepolis-plaza-museo-xalapa",            "vip": False},
    {"nombre": "Plaza Crystal Xalapa",     "slug": "cinepolis-plaza-crystal-xalapa",          "vip": False},
    {"nombre": "VIP Las Americas Xalapa",  "slug": "cinepolis-vip-las-americas-xalapa",       "vip": True},
    {"nombre": "Plaza Las Americas Xalapa","slug": "cinepolis-plaza-las-americas-xalapa",     "vip": False},
    {"nombre": "Chedraui Martinez Torre",  "slug": "cinepolis-chedraui-martinez-de-la-torre", "vip": False},
    {"nombre": "Plaza Minatitlan",         "slug": "cinepolis-plaza-minatitlan",              "vip": False},
    {"nombre": "Plaza Valle Orizaba",      "slug": "cinepolis-plaza-valle-orizaba",           "vip": False},
    {"nombre": "Rio Blanco Orizaba",       "slug": "cinepolis-rio-blanco-orizaba",            "vip": False},
    {"nombre": "Plaza Crystal Tuxpan",     "slug": "cinepolis-plaza-crystal-tuxpan",          "vip": False},
    {"nombre": "Portal Veracruz",          "slug": "cinepolis-portal-veracruz",               "vip": False},
    {"nombre": "Plaza del Puerto Veracruz","slug": "cinepolis-plaza-del-puerto-veracruz",     "vip": False},
    {"nombre": "El Dorado Veracruz",       "slug": "cinepolis-el-dorado-veracruz",            "vip": False},
]

MIN_PELICULAS_TRADICIONAL = 8
MIN_PELICULAS_VIP = 5
MIN_FUNCIONES_SOFT_DELETE = 10

CLASIFICACIONES_VALIDAS = {"AA", "A", "B", "B15", "C", "D", "TBC", "S/C"}

CDN_BASE_ASSETS = "https://tickets-static-content.cinepolis.com"
API_URL = "https://api-g.cinepolis.com/v1/billboards/graphql"
API_HEADERS = {
    "accept": "*/*",
    "content-type": "application/json",
    "country-id": "MX",
    "language": "ES",
    "origin": "https://cinepolis.com",
    "referer": "https://cinepolis.com/",
    "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "x-apikey": "lQM6Mkvri1iHksKKCfpAiwGXq0YUZA7Nn6XAXRPr4i13LwXo"
}

GRAPHQL_QUERY_HORARIOS = """
query Billboard($countryId: String!, $movieId: String!, $cinemas: String!, $timezone: String) {
  billboard(
    countryId: $countryId
    movieId: $movieId
    cinemas: $cinemas
    timezone: $timezone
  ) {
    schedules {
      dates {
        date
        languages {
          displayLanguage
          showtimes {
            sessionId
            datetime
            screen
            format { name }
            experience { name }
            movieVistaId
            cinemaVistaId
          }
        }
      }
    }
  }
}
"""

GRAPHQL_QUERY_MOVIES_MEDIA = """
query Movies($countryId: String!) {
  movies(countryId: $countryId) {
    edges {
      node {
        id
        name
        synopsis
        rating
        genre
        length
        media {
          resource
          type
          code
          sizes {
            large
            medium
            small
          }
        }
      }
    }
  }
}
"""

USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
]

IMPERSONATE_OPTIONS = ["chrome110", "chrome116", "chrome120", "safari15_5", "edge101"]


def ts():
    """Timestamp legible para logs."""
    return datetime.now().strftime("%H:%M:%S")


def normalizar_clasificacion(valor) -> str:
    """
    Normaliza la clasificacion oficial de la pelicula respetando TBC y S/C.
    Nunca degrada TBC, S/C ni vacios a 'A'.
    """
    cl = str(valor or "").strip().upper()
    if not cl or cl in ("NONE", "NULL", "N/A", "PENDIENTE", "POR DEFINIR", "TBD"):
        return "TBC"
    if cl in ("SC", "S/C", "SIN CLASIFICACION", "SIN CLASIFICACIÓN"):
        return "S/C"
    if cl in CLASIFICACIONES_VALIDAS:
        return cl
    # Manejar formatos tipo "B-15" -> "B15"
    cl_compacto = cl.replace("-", "").replace(" ", "")
    if cl_compacto in CLASIFICACIONES_VALIDAS:
        return cl_compacto
    return "TBC"


def umbral_peliculas(complejo: dict) -> int:
    return MIN_PELICULAS_VIP if complejo.get("vip") else MIN_PELICULAS_TRADICIONAL


# ═══════════════════════════════════════════════════════════════════════════
# EXTRACTOR PRINCIPAL — MATILDE V7.5
# ═══════════════════════════════════════════════════════════════════════════

class MatildeExtractorV7:
    def __init__(self, modo_debug: bool = True):
        self.peliculas_cache = {}            # movie_id -> {metadata}
        self.pares_complejo_pelicula = []    # lista de (complejo_slug, movie_id, categoria)
        self._pares_set = set()              # {(complejo_slug, movie_id)} para deduplicar rapido
        self._pares_ya_descargados = set()   # {(complejo_slug, movie_id)} ya resueltos en Fase 1.5
        self.funciones = []                  # lista de funciones extraidas
        self._funciones_dedup = set()        # {(complejo_slug, numero_sala, datetime, movie_id)}
        self.cola_reintentos = []            # pares que fallaron en Fase 2
        self.modo_debug = modo_debug
        self._muestra_guardada = False
        self.complejos_descubiertos = set()
        self.session = self._crear_session() if cffi_requests else None
        self._consecutivos_429 = 0

    def _crear_session(self, impersonate=None):
        imp = impersonate or random.choice(IMPERSONATE_OPTIONS)
        s = cffi_requests.Session(impersonate=imp)
        s.headers.update(API_HEADERS)
        return s

    def _registrar_par(self, slug: str, movie_id: str, categoria: str) -> bool:
        clave = (slug, movie_id)
        if clave in self._pares_set:
            return False
        self._pares_set.add(clave)
        self.pares_complejo_pelicula.append((slug, movie_id, categoria))
        self.complejos_descubiertos.add(slug)
        return True

    def _contar_peliculas_complejo(self, slug: str) -> int:
        return sum(1 for (s, _) in self._pares_set if s == slug)

    def _agregar_horarios_desde_schedules(self, complejo_slug: str, movie_id: str, schedules: list) -> int:
        """Parsea schedules de GraphQL y agrega funciones sin duplicados."""
        funciones_nuevas = 0
        for schedule in schedules or []:
            for day in schedule.get("dates") or []:
                for lang in day.get("languages") or []:
                    idioma_display = lang.get("displayLanguage", "Espanol")
                    for show in lang.get("showtimes") or []:
                        formato_data = show.get("format") or {}
                        exp_data = show.get("experience") or {}
                        sala_raw = show.get("screen", "")
                        num_sala = "".join(filter(str.isdigit, str(sala_raw))) or "1"
                        dt_raw = show.get("datetime", "")

                        movie_vista_id = show.get("movieVistaId")
                        if (
                            movie_vista_id
                            and movie_id in self.peliculas_cache
                            and not self.peliculas_cache[movie_id].get("vista_id")
                        ):
                            self.peliculas_cache[movie_id]["vista_id"] = movie_vista_id

                        dedup_key = (complejo_slug, num_sala, dt_raw, movie_id)
                        if dedup_key in self._funciones_dedup:
                            continue
                        self._funciones_dedup.add(dedup_key)

                        self.funciones.append({
                            "complejo_slug": complejo_slug,
                            "cinema_vista_id": show.get("cinemaVistaId", ""),
                            "session_id": show.get("sessionId", ""),
                            "datetime": dt_raw,
                            "numero_sala": num_sala,
                            "formato": formato_data.get("name", "2D"),
                            "idioma": idioma_display,
                            "experiencia": exp_data.get("name", "Tradicional"),
                            "movie_id": movie_id,
                        })
                        funciones_nuevas += 1
        return funciones_nuevas

    # ─── Helpers de media ───

    def _buscar_en_media(self, media_list: list, codes: list, tipo: str = "image") -> dict:
        if not media_list:
            return None
        for code in codes:
            for item in media_list:
                if isinstance(item, dict) and item.get("code") == code:
                    if not tipo or item.get("type") == tipo:
                        return item
        return None

    def _url_desde_media(self, item: dict) -> str:
        if not isinstance(item, dict):
            return None
        sizes = item.get("sizes") or {}
        ruta = sizes.get("large") or sizes.get("medium") or sizes.get("small")
        resource = (item.get("resource") or "").strip()

        if not ruta and not resource:
            return None

        if ruta and str(ruta).startswith("http"):
            ruta_str = str(ruta)
            if resource and not ruta_str.endswith(resource):
                return f"{ruta_str}{resource}" if ruta_str.endswith("/") else f"{ruta_str}/{resource}"
            return ruta_str.rstrip("/")

        if resource and resource.startswith("http"):
            return resource

        if ruta:
            base = f"{CDN_BASE_ASSETS}{ruta}" if not str(ruta).startswith("http") else str(ruta)
            if not base.endswith("/"):
                base += "/"
            return f"{base}{resource}" if resource else base.rstrip("/")

        return None

    # ─── Procesamiento de JSON GraphQL ───

    def _procesar_json(self, body, slug):
        """Extrae metadata de peliculas (respetando TBC/S/C) y pares complejo-pelicula."""
        data = body.get("data") or {}

        # 1. Extraer Peliculas Base
        movies_data = data.get("movies") or {}
        for edge in movies_data.get("edges") or []:
            node = edge.get("node") or {}
            mid = node.get("id")

            if self.modo_debug and node and not self._muestra_guardada:
                try:
                    with open("muestra_movie_node.json", "w", encoding="utf-8") as fdebug:
                        json.dump(node, fdebug, ensure_ascii=False, indent=2)
                    self._muestra_guardada = True
                except Exception:
                    pass

            if mid:
                clasif_norm = normalizar_clasificacion(node.get("rating"))
                if mid not in self.peliculas_cache:
                    genero_crudo = node.get("genre", "")
                    media_list = node.get("media") or []

                    poster_item = self._buscar_en_media(media_list, ["poster", "movie_card", "poster_vertical", "poster_horizontal"], tipo="image")
                    poster_url = self._url_desde_media(poster_item)
                    banner_item = self._buscar_en_media(media_list, ["header_movie_detail", "header_purchase_flow", "banner", "header", "carousel"], tipo="image")
                    banner_url = self._url_desde_media(banner_item)
                    trailer_item = self._buscar_en_media(media_list, ["trailer_mp4", "trailer", "video_mp4"], tipo="video")
                    trailer_url = self._url_desde_media(trailer_item)

                    self.peliculas_cache[mid] = {
                        "movie_id": mid,
                        "nombre": node.get("name", ""),
                        "clasificacion": clasif_norm,
                        "genero": ", ".join(genero_crudo) if isinstance(genero_crudo, list) else str(genero_crudo),
                        "duracion_min": node.get("length", 120) or 120,
                        "sinopsis": node.get("synopsis", "") or "",
                        "categoria": "Cartelera",
                        "vista_id": None,
                        "poster_url": poster_url,
                        "banner_url": banner_url,
                        "trailer_url": trailer_url,
                        "director": None,
                        "actores": [],
                    }
                else:
                    # Si antes quedo como TBC y ahora llego una clasificacion oficial, actualizar
                    if self.peliculas_cache[mid]["clasificacion"] in ("TBC", "S/C") and clasif_norm not in ("TBC", "S/C"):
                        self.peliculas_cache[mid]["clasificacion"] = clasif_norm

        # 2. Descubrir que peliculas se proyectan en este cine
        billboard = data.get("billboardByCinema") or data.get("billboard") or {}
        pares_nuevos = 0
        for sched in billboard.get("schedules") or []:
            mid = sched.get("movieId")
            if not mid:
                continue

            cat_raw = sched.get("category", "Cartelera")
            cat_map = {
                "Estreno": "Estreno",
                "Preventa": "Preventa",
                "Proximamente": "Proximamente",
                "+Que Cine": "+Que Cine",
                "Sala de Arte": "Sala de Arte",
                "Garantia Cinepolis": "Garantia Cinepolis",
            }
            categoria_limpia = cat_map.get(cat_raw, "Cartelera")

            if mid in self.peliculas_cache:
                self.peliculas_cache[mid]["categoria"] = categoria_limpia

            if self._registrar_par(slug, mid, categoria_limpia):
                pares_nuevos += 1

        return pares_nuevos

    # ─── FASE 1: Descubrimiento con Playwright SIN corte prematuro ───

    def _fase1_descubrir_con_playwright(self, page, complejo, intento):
        """
        Espera a que se estabilicen TODAS las respuestas billboards/graphql
        (no solo la primera) haciendo scroll progresivo.
        """
        slug = complejo["slug"]
        timeout_nav = 45000 + (intento * 15000)
        timeout_primera = 18000 + (intento * 5000)

        respuestas_cine = []
        ultima_resp_ts = [0.0]

        def on_resp(r):
            if "billboards/graphql" in r.url and r.request.method != "OPTIONS":
                try:
                    body = r.json()
                    respuestas_cine.append(body)
                    ultima_resp_ts[0] = time.time()
                except Exception:
                    pass

        page.on("response", on_resp)

        ahora = datetime.now()
        if ahora.hour >= 22:
            manana = ahora + timedelta(days=1)
            url_objetivo = f"https://cinepolis.com/mx?cinema={slug}&date={manana.strftime('%Y-%m-%d')}"
        else:
            url_objetivo = f"https://cinepolis.com/mx?cinema={slug}"

        try:
            page.evaluate("window.localStorage.clear(); window.sessionStorage.clear();")
        except Exception:
            pass

        try:
            page.goto(url_objetivo, wait_until="domcontentloaded", timeout=timeout_nav)

            # 1) Esperar la primera respuesta GraphQL
            try:
                page.wait_for_response(
                    lambda r: "billboards/graphql" in r.url and r.request.method != "OPTIONS",
                    timeout=timeout_primera
                )
            except Exception:
                pass

            # 2) Scroll progresivo para disparar todas las secciones y lazy-load
            for fraccion in (0.33, 0.66, 1.0):
                try:
                    page.evaluate(f"window.scrollTo(0, document.body.scrollHeight * {fraccion})")
                except Exception:
                    pass
                time.sleep(1.5)

            # 3) Esperar estabilizacion de red (4s sin nuevas respuestas billboards/graphql, max 16s)
            inicio_espera = time.time()
            while (time.time() - inicio_espera) < 16.0:
                if ultima_resp_ts[0] > 0 and (time.time() - ultima_resp_ts[0]) >= 4.0:
                    break
                time.sleep(0.5)

        except Exception as e:
            print(f"    [{ts()}] Intento {intento+1}: Error navegacion ({type(e).__name__})")

        page.remove_listener("response", on_resp)

        pares_nuevos = 0
        for body in respuestas_cine:
            pares_nuevos += self._procesar_json(body, slug)

        return pares_nuevos, len(respuestas_cine)

    def _fase1(self):
        """FASE 1: Descubrimiento completo con umbral minimo por complejo."""
        print(f"\n[{ts()}] ══════════════════════════════════════════════════")
        print(f"[{ts()}] FASE 1: Descubrimiento de peliculas por complejo")
        print(f"[{ts()}] ══════════════════════════════════════════════════")

        MAX_REINTENTOS = 4

        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=False,
                args=[
                    "--disable-blink-features=AutomationControlled",
                    "--no-sandbox",
                ]
            )
            ctx = browser.new_context(
                user_agent=random.choice(USER_AGENTS),
                viewport={"width": 1280, "height": 800}
            )
            page = ctx.new_page()

            print(f"\n[{ts()}] [FASE 0] Bypass inicial de Cloudflare...")
            try:
                page.goto("https://cinepolis.com", wait_until="domcontentloaded", timeout=30000)
                time.sleep(5)
                print(f"[{ts()}] [FASE 0] OK - Pagina principal cargada")
            except Exception as e:
                print(f"[{ts()}] [FASE 0] Advertencia: {e}")
                time.sleep(3)

            for i, complejo in enumerate(COMPLEJOS, 1):
                slug = complejo["slug"]
                nombre = complejo["nombre"]
                min_esp = umbral_peliculas(complejo)
                print(f"\n[{ts()}] [{i:>2}/{len(COMPLEJOS)}] {nombre} ({slug}) [min esperado: {min_esp}]")

                exito_completo = False

                for intento in range(MAX_REINTENTOS):
                    if intento > 0:
                        espera = 8 + (intento * 5) + random.uniform(0, 4)
                        print(f"    [{ts()}] Esperando {espera:.0f}s antes de reintento {intento+1}...")
                        time.sleep(espera)

                        if intento >= 2:
                            try:
                                ctx.close()
                            except Exception:
                                pass
                            ctx = browser.new_context(
                                user_agent=random.choice(USER_AGENTS),
                                viewport={"width": 1280, "height": 800}
                            )
                            page = ctx.new_page()
                            try:
                                page.goto("https://cinepolis.com", wait_until="domcontentloaded", timeout=30000)
                                time.sleep(3)
                            except Exception:
                                pass

                    nuevos, n_resp = self._fase1_descubrir_con_playwright(page, complejo, intento)
                    total_cine = self._contar_peliculas_complejo(slug)

                    if total_cine >= min_esp:
                        print(f"    [{ts()}] OK - {total_cine} peliculas descubiertas ({n_resp} resp GraphQL, intento {intento+1})")
                        exito_completo = True
                        break
                    else:
                        print(f"    [{ts()}] Intento {intento+1}/{MAX_REINTENTOS}: Incompleto ({total_cine}/{min_esp} pelis, +{nuevos}, {n_resp} resp)")

                if not exito_completo:
                    total_cine = self._contar_peliculas_complejo(slug)
                    print(f"    [{ts()}] INCOMPLETO ({total_cine}/{min_esp}) -> Pasara a rescate API en Fase 1.5")

                time.sleep(random.uniform(2.0, 4.0))

            browser.close()

        print(f"\n[{ts()}] ── Resumen Fase 1 ──")
        print(f"[{ts()}] Complejos con >=1 peli: {len(self.complejos_descubiertos)}/{len(COMPLEJOS)}")
        print(f"[{ts()}] Peliculas en catalogo:  {len(self.peliculas_cache)}")
        print(f"[{ts()}] Pares descubiertos:     {len(self.pares_complejo_pelicula)}")

    # ─── FASE 1.5: Rescate API-First para complejos faltantes O incompletos ───

    def _fase15_fallback_api(self):
        """
        Rescata cualquier complejo con 0 peliculas O por debajo de su umbral
        minimo probando las peliculas faltantes del catalogo via API directa.
        Guarda inmediatamente los horarios descargados para ahorrar llamadas en Fase 2.
        """
        complejos_incompletos = [
            c for c in COMPLEJOS
            if self._contar_peliculas_complejo(c["slug"]) < umbral_peliculas(c)
        ]

        if not complejos_incompletos:
            print(f"\n[{ts()}] [FASE 1.5] Todos los complejos superaron su umbral minimo. Saltando rescate.")
            return

        print(f"\n[{ts()}] ══════════════════════════════════════════════════════════")
        print(f"[{ts()}] FASE 1.5: Rescate API para {len(complejos_incompletos)} complejos faltantes/incompletos")
        print(f"[{ts()}] ══════════════════════════════════════════════════════════")

        if not self.peliculas_cache:
            print(f"[{ts()}] ERROR CRITICO: No hay peliculas en catalogo.")
            return

        peliculas_ids = list(self.peliculas_cache.keys())

        for complejo in complejos_incompletos:
            slug = complejo["slug"]
            nombre = complejo["nombre"]
            antes = self._contar_peliculas_complejo(slug)
            faltantes = [mid for mid in peliculas_ids if (slug, mid) not in self._pares_set]

            print(f"\n[{ts()}] Rescate: {nombre} ({slug}) — tenia {antes}, probando {len(faltantes)} pelis faltantes...")
            pares_rescatados = 0

            for j, movie_id in enumerate(faltantes, 1):
                nombre_peli = self.peliculas_cache[movie_id].get("nombre", movie_id)

                payload = {
                    "operationName": "Billboard",
                    "variables": {
                        "movieId": movie_id,
                        "cinemas": slug,
                        "countryId": "MX",
                        "timezone": "America/Mexico_City",
                    },
                    "query": GRAPHQL_QUERY_HORARIOS,
                }

                intentos_api = 0
                max_intentos_api = 5

                while intentos_api < max_intentos_api:
                    try:
                        response = self.session.post(API_URL, json=payload, timeout=20)

                        if response.status_code == 429:
                            intentos_api += 1
                            espera = 10 * (2 ** (intentos_api - 1))
                            print(f"    [{ts()}] HTTP 429. Esperando {espera}s (intento {intentos_api})...")
                            time.sleep(espera)
                            self.session = self._crear_session()
                            continue

                        if response.status_code != 200:
                            break

                        data = response.json().get("data") or {}
                        schedules = (data.get("billboard") or {}).get("schedules") or []

                        n_funcs = self._agregar_horarios_desde_schedules(slug, movie_id, schedules)
                        if n_funcs > 0:
                            self._registrar_par(slug, movie_id, self.peliculas_cache[movie_id].get("categoria", "Cartelera"))
                            self._pares_ya_descargados.add((slug, movie_id))
                            pares_rescatados += 1
                            print(f"    [{ts()}] [{j}/{len(faltantes)}] RESCATADA: {nombre_peli} (+{n_funcs} funcs)")

                        break

                    except Exception as e:
                        intentos_api += 1
                        if intentos_api < max_intentos_api:
                            time.sleep(5)
                            self.session = self._crear_session()
                        else:
                            print(f"    [{ts()}] Error persistente para {nombre_peli}: {e}")
                        break

                time.sleep(random.uniform(1.5, 2.8))

            despues = self._contar_peliculas_complejo(slug)
            print(f"    [{ts()}] Rescate terminado para {nombre}: {antes} -> {despues} peliculas (+{pares_rescatados})")

    # ─── FASE 1.2: Enriquecer media y clasificacion ───

    def _fase12_enriquecer_media(self):
        peliculas_sin_poster = [
            mid for mid, p in self.peliculas_cache.items()
            if not p.get("poster_url")
        ]

        if not peliculas_sin_poster:
            print(f"\n[{ts()}] [FASE 1.2] Todas las peliculas ya tienen poster. Saltando.")
            return

        print(f"\n[{ts()}] ══════════════════════════════════════════════════════════")
        print(f"[{ts()}] FASE 1.2: Enriquecer media para {len(peliculas_sin_poster)}/{len(self.peliculas_cache)} peliculas")
        print(f"[{ts()}] ══════════════════════════════════════════════════════════")

        payload = {
            "operationName": "Movies",
            "variables": {"countryId": "MX"},
            "query": GRAPHQL_QUERY_MOVIES_MEDIA
        }

        catalogo_api = {}
        for intento in range(1, 6):
            try:
                response = self.session.post(API_URL, json=payload, timeout=30)
                if response.status_code == 429:
                    time.sleep(10 * (2 ** (intento - 1)))
                    self.session = self._crear_session()
                    continue
                if response.status_code != 200:
                    time.sleep(5)
                    continue
                data = response.json()
                if data.get("errors"):
                    break
                for edge in (data.get("data") or {}).get("movies", {}).get("edges", []):
                    node = edge.get("node") or {}
                    if node.get("id"):
                        catalogo_api[node["id"]] = node
                break
            except Exception:
                time.sleep(5)
                self.session = self._crear_session()

        enriquecidas = 0
        for mid in peliculas_sin_poster:
            node = catalogo_api.get(mid)
            if not node:
                continue

            # Actualizar clasificacion si la API trae una oficial
            cl_api = normalizar_clasificacion(node.get("rating"))
            if self.peliculas_cache[mid]["clasificacion"] in ("TBC", "S/C") and cl_api not in ("TBC", "S/C"):
                self.peliculas_cache[mid]["clasificacion"] = cl_api

            media_list = node.get("media") or []
            if not media_list:
                continue

            poster_url = self._url_desde_media(self._buscar_en_media(media_list, ["poster", "movie_card", "poster_vertical", "poster_horizontal"], tipo="image"))
            banner_url = self._url_desde_media(self._buscar_en_media(media_list, ["header_movie_detail", "header_purchase_flow", "banner", "header", "carousel"], tipo="image"))
            trailer_url = self._url_desde_media(self._buscar_en_media(media_list, ["trailer_mp4", "trailer", "video_mp4"], tipo="video"))

            if poster_url:
                self.peliculas_cache[mid]["poster_url"] = poster_url
            if banner_url:
                self.peliculas_cache[mid]["banner_url"] = banner_url
            if trailer_url:
                self.peliculas_cache[mid]["trailer_url"] = trailer_url

            sinopsis_api = node.get("synopsis", "") or ""
            if sinopsis_api and (not self.peliculas_cache[mid].get("sinopsis") or self.peliculas_cache[mid]["sinopsis"] == "Sin sinopsis disponible"):
                self.peliculas_cache[mid]["sinopsis"] = sinopsis_api

            if poster_url or banner_url or trailer_url:
                enriquecidas += 1

        # Fallback TMDB para las restantes
        restantes = [
            (mid, p.get("nombre", mid)) for mid, p in self.peliculas_cache.items()
            if not p.get("poster_url") or not p.get("sinopsis") or p.get("sinopsis") == "Sin sinopsis disponible" or len(p.get("sinopsis", "")) < 20
        ]
        if restantes:
            print(f"\n[{ts()}] [FASE 1.2 TMDB] Consultando TMDB para {len(restantes)} peliculas...")
            for mid, nombre in restantes:
                tmdb_data = self._consultar_tmdb(nombre)
                if tmdb_data:
                    if not self.peliculas_cache[mid].get("poster_url") and tmdb_data.get("poster_url"):
                        self.peliculas_cache[mid]["poster_url"] = tmdb_data["poster_url"]
                        enriquecidas += 1
                    if not self.peliculas_cache[mid].get("banner_url") and tmdb_data.get("banner_url"):
                        self.peliculas_cache[mid]["banner_url"] = tmdb_data["banner_url"]
                    if (not self.peliculas_cache[mid].get("sinopsis") or len(self.peliculas_cache[mid].get("sinopsis", "")) < 20 or self.peliculas_cache[mid]["sinopsis"] == "Sin sinopsis disponible") and tmdb_data.get("sinopsis"):
                        self.peliculas_cache[mid]["sinopsis"] = tmdb_data["sinopsis"]

        ahora_con_poster = sum(1 for p in self.peliculas_cache.values() if p.get("poster_url"))
        print(f"[{ts()}] Peliculas con poster: {ahora_con_poster}/{len(self.peliculas_cache)}")

    def _consultar_tmdb(self, titulo: str) -> dict:
        import urllib.request
        import urllib.parse
        tmdb_key = "097fd457526d3f04a7ee9a8cc001bf60"
        titulo_limpio = titulo.replace("Menú Temático", "").replace("Menu Tematico", "").replace("Trivia Night", "").strip(": ")
        url = f"https://api.themoviedb.org/3/search/movie?api_key={tmdb_key}&language=es-MX&query={urllib.parse.quote(titulo_limpio)}"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode())
                results = data.get("results") or []
                if results:
                    best = results[0]
                    p_path = best.get("poster_path")
                    b_path = best.get("backdrop_path")
                    return {
                        "poster_url": f"https://image.tmdb.org/t/p/w780{p_path}" if p_path else None,
                        "banner_url": f"https://image.tmdb.org/t/p/w1280{b_path}" if b_path else None,
                        "sinopsis": best.get("overview") or None
                    }
        except Exception:
            pass
        return {}

    # ─── FASE 2: Descarga de horarios con cola de reintentos ───

    def _consultar_api_horarios(self, complejo_slug, movie_id):
        """Retorna (ok_bool, funciones_nuevas)."""
        payload = {
            "operationName": "Billboard",
            "variables": {
                "movieId": movie_id,
                "cinemas": complejo_slug,
                "countryId": "MX",
                "timezone": "America/Mexico_City",
            },
            "query": GRAPHQL_QUERY_HORARIOS,
        }

        intentos = 0
        max_intentos = 6

        while intentos < max_intentos:
            try:
                response = self.session.post(API_URL, json=payload, timeout=20)

                if response.status_code == 429:
                    intentos += 1
                    self._consecutivos_429 += 1

                    if self._consecutivos_429 >= 3:
                        print(f"      [{ts()}] PAUSA GLOBAL: 3x HTTP 429 seguidos. Esperando 60s...")
                        time.sleep(60)
                        self._consecutivos_429 = 0

                    espera = 5 * (2 ** (intentos - 1))
                    print(f"      [{ts()}] HTTP 429. Reintentando en {espera}s ({intentos}/{max_intentos})...")
                    time.sleep(espera)
                    self.session = self._crear_session()
                    continue

                self._consecutivos_429 = 0

                if response.status_code != 200:
                    print(f"      [{ts()}] HTTP {response.status_code}")
                    intentos += 1
                    if intentos < max_intentos:
                        time.sleep(5)
                    continue

                data = response.json().get("data") or {}
                schedules = (data.get("billboard") or {}).get("schedules") or []
                n = self._agregar_horarios_desde_schedules(complejo_slug, movie_id, schedules)
                return True, n

            except Exception as e:
                intentos += 1
                if intentos < max_intentos:
                    print(f"      [{ts()}] Error de red ({e}). Reintentando...")
                    time.sleep(5)
                    self.session = self._crear_session()
                else:
                    print(f"      [{ts()}] Error persistente: {e}")
                    return False, 0

        return False, 0

    def _fase2(self):
        pendientes = [
            par for par in self.pares_complejo_pelicula
            if (par[0], par[1]) not in self._pares_ya_descargados
        ]
        total_pares = len(pendientes)
        print(f"\n[{ts()}] ══════════════════════════════════════════════════")
        print(f"[{ts()}] FASE 2: Descargando horarios para {total_pares} pares pendientes")
        print(f"[{ts()}]         (Ya descargados en Fase 1.5: {len(self._pares_ya_descargados)})")
        print(f"[{ts()}] ══════════════════════════════════════════════════")

        for i, par in enumerate(pendientes, 1):
            complejo_slug, movie_id, categoria = par
            nombre_peli = self.peliculas_cache.get(movie_id, {}).get("nombre", movie_id)

            if i % 25 == 0 or i == 1:
                print(f"\n[{ts()}] --- Progreso: {i}/{total_pares} ({len(self.funciones)} funciones) ---")

            print(f"  [{ts()}] [{i:>3}/{total_pares}] {complejo_slug} -> {nombre_peli}")
            ok, funciones_nuevas = self._consultar_api_horarios(complejo_slug, movie_id)

            if ok:
                if funciones_nuevas > 0:
                    print(f"    +{funciones_nuevas} funciones")
            else:
                self.cola_reintentos.append(par)
                print(f"    [ENCOLADO] Fallo tras reintentos -> se reintentara al final")

            time.sleep(random.uniform(2.5, 4.5))

        # Ronda final de recuperacion para pares fallidos
        if self.cola_reintentos:
            print(f"\n[{ts()}] ── RONDA DE RECUPERACION: {len(self.cola_reintentos)} pares fallidos (enfriando 30s) ──")
            time.sleep(30)
            self.session = self._crear_session()
            for j, (complejo_slug, movie_id, _) in enumerate(self.cola_reintentos, 1):
                nombre_peli = self.peliculas_cache.get(movie_id, {}).get("nombre", movie_id)
                print(f"  [{ts()}] [RECUP {j}/{len(self.cola_reintentos)}] {complejo_slug} -> {nombre_peli}")
                ok, n = self._consultar_api_horarios(complejo_slug, movie_id)
                if ok and n > 0:
                    print(f"    [RECUPERADO] +{n} funciones")
                time.sleep(random.uniform(3.5, 6.0))

    # ─── FASE 3: Validacion Final ───

    def _fase3_validacion(self):
        print(f"\n[{ts()}] ══════════════════════════════════════════════════")
        print(f"[{ts()}] FASE 3: Validacion Final de Cobertura")
        print(f"[{ts()}] ══════════════════════════════════════════════════")

        cobertura = {}
        for f in self.funciones:
            slug = f["complejo_slug"]
            cobertura[slug] = cobertura.get(slug, 0) + 1

        total_ok = 0
        complejos_bajos = []

        for complejo in COMPLEJOS:
            slug = complejo["slug"]
            nombre = complejo["nombre"]
            count = cobertura.get(slug, 0)
            n_pelis = self._contar_peliculas_complejo(slug)

            if count >= MIN_FUNCIONES_SOFT_DELETE:
                total_ok += 1
                print(f"  OK       {nombre:28s}: {count:>4} funciones ({n_pelis:>2} pelis)")
            else:
                complejos_bajos.append(nombre)
                print(f"  BAJO     {nombre:28s}: {count:>4} funciones ({n_pelis:>2} pelis) [soft-delete protegido]")

        # Resumen de clasificaciones
        from collections import Counter
        cl_counts = Counter(normalizar_clasificacion(p.get("clasificacion")) for p in self.peliculas_cache.values())
        print(f"\n[{ts()}] ── RESULTADO ──")
        print(f"[{ts()}] Cobertura saludable: {total_ok}/{len(COMPLEJOS)} complejos")
        print(f"[{ts()}] Total funciones:     {len(self.funciones)}")
        print(f"[{ts()}] Total peliculas:     {len(self.peliculas_cache)}")
        print(f"[{ts()}] Clasificaciones:     {dict(cl_counts)}")

        return len(complejos_bajos) == 0

    def ejecutar(self):
        if sync_playwright is None or cffi_requests is None:
            print("Faltan dependencias. Ejecuta: pip install playwright curl_cffi && playwright install chromium")
            sys.exit(1)

        print("=" * 70)
        print("  WORKER MATILDE v7.5 (COBERTURA TOTAL + TBC/S/C + RESCATE API)")
        print(f"  Inicio: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 70)

        self._fase1()
        self._fase15_fallback_api()
        self._fase12_enriquecer_media()
        self._fase2()
        return self._fase3_validacion()


# ═══════════════════════════════════════════════════════════════════════════
# EXPORTADOR (SQL + JSON + CSV + BD REMOTA OPTIMIZADA)
# ═══════════════════════════════════════════════════════════════════════════

class ExportadorVisionWorkerV7:
    def __init__(self, peliculas_cache, funciones):
        self.peliculas_cache = peliculas_cache
        self.funciones = funciones

    def _complejos_aptos_soft_delete(self) -> list:
        conteo = {}
        for f in self.funciones:
            s = f["complejo_slug"]
            conteo[s] = conteo.get(s, 0) + 1
        return sorted(s for s, n in conteo.items() if n >= MIN_FUNCIONES_SOFT_DELETE)

    def guardar_sql(self, ruta="cartelera_vision_worker_v7.sql"):
        ts_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        lines = [
            "-- ============================================================",
            f"-- WORKER MATILDE v7.5 -- {ts_str}",
            "-- ============================================================\n",
            "BEGIN;\n",
            "-- -- 0. PREPARACION ARQUITECTONICA --",
            "ALTER TABLE PELICULA DROP CONSTRAINT IF EXISTS pelicula_vista_id_key;",
            "ALTER TABLE FUNCION ADD COLUMN IF NOT EXISTS activa BOOLEAN NOT NULL DEFAULT TRUE;",
            "ALTER TABLE FUNCION DROP CONSTRAINT IF EXISTS uq_funcion_logica;",
            "ALTER TABLE FUNCION ADD CONSTRAINT uq_funcion_logica UNIQUE (sala_id, fecha_funcion, hora_inicio);\n",
            "CREATE TEMP TABLE tmp_funciones_activas (complejo_slug VARCHAR, numero_sala INT, fecha DATE, hora_inicio TIME);\n",
            "-- -- 1. UPSERT PELICULAS ----",
        ]

        def _sql_val(v):
            if not v:
                return "NULL"
            clean = " ".join(str(v).split()).replace("'", "''")
            return f"'{clean}'"

        for mid, p in self.peliculas_cache.items():
            vista_id = (p.get("vista_id") or mid).replace("'", "''")
            cl = normalizar_clasificacion(p.get("clasificacion")).replace("'", "''")
            ge = str(p.get("genero", "")).replace("'", "''")
            n = str(p.get("nombre", "")).replace("'", "''")
            dur = "".join(filter(str.isdigit, str(p.get("duracion_min", "120")))) or "120"
            cat = str(p.get("categoria", "Cartelera")).replace("'", "''")

            poster_sql = _sql_val(p.get("poster_url"))
            banner_sql = _sql_val(p.get("banner_url"))
            trailer_sql = _sql_val(p.get("trailer_url"))
            sinopsis_sql = _sql_val(p.get("sinopsis") or "Sin sinopsis disponible")

            lines.append(
                f"INSERT INTO PELICULA (vista_id, titulo, slug, clasificacion, genero, duracion_min, sinopsis, categoria, poster_url, banner_url, trailer_url) "
                f"VALUES ('{vista_id}', '{n}', '{mid}', '{cl}', '{ge}', {dur}, {sinopsis_sql}, '{cat}', {poster_sql}, {banner_sql}, {trailer_sql}) "
                f"ON CONFLICT (slug) DO UPDATE SET clasificacion = EXCLUDED.clasificacion, categoria = EXCLUDED.categoria, "
                f"sinopsis = CASE "
                f"    WHEN EXCLUDED.sinopsis IS NOT NULL AND EXCLUDED.sinopsis != '' AND EXCLUDED.sinopsis != 'Sin sinopsis disponible' AND LENGTH(EXCLUDED.sinopsis) > 5 "
                f"    THEN EXCLUDED.sinopsis ELSE PELICULA.sinopsis END, "
                f"poster_url = COALESCE(EXCLUDED.poster_url, PELICULA.poster_url), "
                f"banner_url = COALESCE(EXCLUDED.banner_url, PELICULA.banner_url), "
                f"trailer_url = COALESCE(EXCLUDED.trailer_url, PELICULA.trailer_url);"
            )

        lines.append("\n-- -- 2. SALAS Y FORMATOS ---")
        infra_map = {
            "Tradicional": "Tradicional", "VIP": "VIP", "Macro XE": "MACRO XE",
            "XE": "MACRO XE", "IMAX": "IMAX", "4DX": "4DX", "Junior": "Junior",
            "SJ": "Junior", "SP": "Tradicional",
        }
        salas_vistas = set()
        formatos_vistos = set()
        for f in self.funciones:
            clave_sala = (f["complejo_slug"], f["numero_sala"])
            if clave_sala not in salas_vistas:
                salas_vistas.add(clave_sala)
                tipo_sala = infra_map.get(f.get("experiencia"), "Tradicional")
                lines.append(
                    f"INSERT INTO SALA (numero_sala, nombre_sala, capacidad_asientos, tipo_sala, complejo_id) "
                    f"SELECT {f['numero_sala']}, 'Sala {f['numero_sala']}', 100, '{tipo_sala}', c.complejo_id "
                    f"FROM COMPLEJO c WHERE c.slug = '{f['complejo_slug']}' "
                    f"ON CONFLICT (complejo_id, numero_sala) DO NOTHING;"
                )

            fmt = f.get("formato", "2D")
            if fmt not in ["2D", "3D", "IMAX 3D"]:
                fmt = "2D"
            clave_fmt = (f["complejo_slug"], f["numero_sala"], fmt)
            if clave_fmt not in formatos_vistos:
                formatos_vistos.add(clave_fmt)
                lines.append(
                    f"INSERT INTO SALA_FORMATO_SALA (sala_id, formato_id) "
                    f"SELECT s.sala_id, fs.formato_id FROM SALA s JOIN COMPLEJO c ON s.complejo_id = c.complejo_id "
                    f"CROSS JOIN FORMATO_SALA fs WHERE c.slug = '{f['complejo_slug']}' AND s.numero_sala = {f['numero_sala']} AND fs.nombre_formato = '{fmt}' "
                    f"ON CONFLICT DO NOTHING;"
                )

        lines.append("\n-- -- 3. UPSERT FUNCIONES ----")
        for f in self.funciones:
            try:
                dt_obj = datetime.fromisoformat(f["datetime"])
                fecha = dt_obj.strftime("%Y-%m-%d")
                hora_raw = int(dt_obj.strftime("%H"))
                hora_ini = f"{hora_raw % 24:02d}:{dt_obj.strftime('%M:%S')}"
                hora_fin = f"{(hora_raw + 2) % 24:02d}:{dt_obj.strftime('%M:%S')}"
            except Exception:
                continue

            idioma_raw = str(f.get("idioma", "")).upper()
            idioma_val = "Subtitulada" if "SUB" in idioma_raw else ("Doblada" if "DOB" in idioma_raw else "Español")
            fmt = f.get("formato", "2D") if f.get("formato") in ["2D", "3D", "IMAX 3D"] else "2D"

            lines.append(f"INSERT INTO tmp_funciones_activas VALUES ('{f['complejo_slug']}', {f['numero_sala']}, '{fecha}', '{hora_ini}');")
            lines.append(
                f"INSERT INTO FUNCION (fecha_funcion, hora_inicio, hora_termino, idioma, es_preventa, formato_id, sala_id, pelicula_id, activa) "
                f"SELECT '{fecha}', '{hora_ini}', '{hora_fin}', '{idioma_val}', FALSE, fs.formato_id, s.sala_id, p.pelicula_id, TRUE "
                f"FROM COMPLEJO c JOIN SALA s ON s.complejo_id = c.complejo_id CROSS JOIN FORMATO_SALA fs CROSS JOIN PELICULA p "
                f"WHERE c.slug = '{f['complejo_slug']}' AND s.numero_sala = {f['numero_sala']} AND fs.nombre_formato = '{fmt}' AND p.slug = '{f['movie_id']}' "
                f"ON CONFLICT (sala_id, fecha_funcion, hora_inicio) DO UPDATE SET activa = TRUE, formato_id = EXCLUDED.formato_id, pelicula_id = EXCLUDED.pelicula_id;"
            )

        lines.append("\n-- -- 4. SOFT-DELETE PROTEGIDO POR COMPLEJO --")
        aptos = self._complejos_aptos_soft_delete()
        if aptos:
            in_slugs = ", ".join(f"'{s}'" for s in aptos)
            lines.append(f"""
UPDATE FUNCION f
SET activa = FALSE
FROM SALA s
JOIN COMPLEJO c ON s.complejo_id = c.complejo_id
WHERE f.sala_id = s.sala_id
  AND c.slug IN ({in_slugs})
  AND f.fecha_funcion >= CURRENT_DATE
  AND NOT EXISTS (
      SELECT 1 FROM tmp_funciones_activas t
      WHERE t.complejo_slug = c.slug
        AND t.numero_sala = s.numero_sala
        AND f.fecha_funcion = t.fecha
        AND f.hora_inicio = t.hora_inicio
  );
""")
        else:
            lines.append("-- [FAIL-SAFE] Ningun complejo alcanzo el minimo para soft-delete.")

        lines.append("DROP TABLE tmp_funciones_activas;")
        lines.append("COMMIT;")

        with open(ruta, "w", encoding="utf-8") as f:
            f.write("\n".join(lines))
        print(f"  [SQL WORKER] {ruta} guardado exitosamente.")

    def guardar_json(self, ruta="cartelera_veracruz_completa.json"):
        # Garantizar que todas las peliculas en el JSON lleven la clasificacion normalizada
        pelis_limpias = []
        for p in self.peliculas_cache.values():
            p_copy = dict(p)
            p_copy["clasificacion"] = normalizar_clasificacion(p_copy.get("clasificacion"))
            pelis_limpias.append(p_copy)

        payload = {
            "generado": datetime.now().isoformat(),
            "version_worker": "matilde_v7.5",
            "peliculas": pelis_limpias,
            "funciones": self.funciones,
        }
        with open(ruta, "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
        print(f"  [JSON] {ruta} guardado exitosamente ({len(self.funciones)} funciones, {len(pelis_limpias)} peliculas).")

    def guardar_csv(self, ruta_peliculas="peliculas.csv", ruta_funciones="funciones.csv"):
        import csv as _csv
        if self.peliculas_cache:
            pelis_rows = [
                {**p, "clasificacion": normalizar_clasificacion(p.get("clasificacion"))}
                for p in self.peliculas_cache.values()
            ]
            with open(ruta_peliculas, "w", newline="", encoding="utf-8") as f:
                writer = _csv.DictWriter(f, fieldnames=list(pelis_rows[0].keys()))
                writer.writeheader()
                writer.writerows(pelis_rows)
            print(f"  [CSV] {ruta_peliculas} guardado exitosamente.")

        if self.funciones:
            with open(ruta_funciones, "w", newline="", encoding="utf-8") as f:
                writer = _csv.DictWriter(f, fieldnames=list(self.funciones[0].keys()))
                writer.writeheader()
                writer.writerows(self.funciones)
            print(f"  [CSV] {ruta_funciones} guardado exitosamente.")

    def aplicar_bd(self, db_url=None):
        """Sincronizacion masiva transaccional hacia PostgreSQL (remoto o local)."""
        target_url = db_url or DEFAULT_DB_URL
        safe_host = target_url.split("@")[-1] if "@" in target_url else target_url
        print(f"\n[{ts()}] ══════════════════════════════════════════════════")
        print(f"[{ts()}] INYECCION DIRECTA A POSTGRESQL -> {safe_host}")
        print(f"[{ts()}] ══════════════════════════════════════════════════")
        try:
            from sqlalchemy import create_engine, text
            engine = create_engine(
                target_url,
                pool_pre_ping=True,
                connect_args={"connect_timeout": 15}
            )
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE PELICULA DROP CONSTRAINT IF EXISTS pelicula_vista_id_key;"))
                conn.execute(text("ALTER TABLE FUNCION ADD COLUMN IF NOT EXISTS activa BOOLEAN NOT NULL DEFAULT TRUE;"))
                conn.execute(text("ALTER TABLE FUNCION DROP CONSTRAINT IF EXISTS uq_funcion_logica;"))
                conn.execute(text("ALTER TABLE FUNCION ADD CONSTRAINT uq_funcion_logica UNIQUE (sala_id, fecha_funcion, hora_inicio);"))

                # 1. Upsert Peliculas (respetando TBC y S/C)
                query_peli = text("""
                    INSERT INTO PELICULA (vista_id, titulo, slug, clasificacion, genero, duracion_min, sinopsis, categoria, poster_url, banner_url, trailer_url)
                    VALUES (:vista_id, :titulo, :slug, :clasificacion, :genero, :duracion_min, :sinopsis, :categoria, :poster_url, :banner_url, :trailer_url)
                    ON CONFLICT (slug) DO UPDATE SET
                        clasificacion = EXCLUDED.clasificacion,
                        categoria = EXCLUDED.categoria,
                        genero = EXCLUDED.genero,
                        duracion_min = EXCLUDED.duracion_min,
                        sinopsis = CASE
                            WHEN EXCLUDED.sinopsis IS NOT NULL AND EXCLUDED.sinopsis != '' AND EXCLUDED.sinopsis != 'Sin sinopsis disponible' AND LENGTH(EXCLUDED.sinopsis) > 5
                            THEN EXCLUDED.sinopsis
                            ELSE PELICULA.sinopsis
                        END,
                        poster_url = COALESCE(EXCLUDED.poster_url, PELICULA.poster_url),
                        banner_url = COALESCE(EXCLUDED.banner_url, PELICULA.banner_url),
                        trailer_url = COALESCE(EXCLUDED.trailer_url, PELICULA.trailer_url);
                """)

                pelis_batch = []
                for mid, p in self.peliculas_cache.items():
                    vista_id = p.get("vista_id") or mid
                    cl = normalizar_clasificacion(p.get("clasificacion"))
                    dur = int("".join(filter(str.isdigit, str(p.get("duracion_min", "120")))) or "120")
                    sinopsis_val = " ".join(str(p.get("sinopsis", "") or "Sin sinopsis disponible").split())

                    pelis_batch.append({
                        "vista_id": str(vista_id),
                        "titulo": str(p.get("nombre", "")),
                        "slug": str(mid),
                        "clasificacion": cl,
                        "genero": str(p.get("genero", "")),
                        "duracion_min": dur,
                        "sinopsis": sinopsis_val,
                        "categoria": p.get("categoria", "Cartelera"),
                        "poster_url": p.get("poster_url"),
                        "banner_url": p.get("banner_url"),
                        "trailer_url": p.get("trailer_url"),
                    })

                if pelis_batch:
                    conn.execute(query_peli, pelis_batch)
                print(f"  [{ts()}] [BD] {len(pelis_batch)} peliculas sincronizadas (con TBC/S/C respetados).")

                # 2. Salas y formatos
                salas_vistas = set()
                salas_batch = []
                formatos_vistos = set()
                formatos_batch = []
                infra_map = {
                    "Tradicional": "Tradicional", "VIP": "VIP", "Macro XE": "MACRO XE",
                    "XE": "MACRO XE", "IMAX": "IMAX", "4DX": "4DX", "Junior": "Junior",
                    "SJ": "Junior", "SP": "Tradicional"
                }
                for f in self.funciones:
                    clave = (f["complejo_slug"], f["numero_sala"])
                    if clave not in salas_vistas:
                        salas_vistas.add(clave)
                        salas_batch.append({
                            "num": int(f["numero_sala"]),
                            "nom": f"Sala {f['numero_sala']}",
                            "tipo": infra_map.get(f.get("experiencia"), "Tradicional"),
                            "slug": f["complejo_slug"],
                        })

                    fmt = f.get("formato", "2D")
                    if fmt not in ["2D", "3D", "IMAX 3D"]:
                        fmt = "2D"
                    clave_fmt = (f["complejo_slug"], int(f["numero_sala"]), fmt)
                    if clave_fmt not in formatos_vistos:
                        formatos_vistos.add(clave_fmt)
                        formatos_batch.append({
                            "slug": f["complejo_slug"],
                            "num": int(f["numero_sala"]),
                            "fmt": fmt,
                        })

                if salas_batch:
                    conn.execute(text("""
                        INSERT INTO SALA (numero_sala, nombre_sala, capacidad_asientos, tipo_sala, complejo_id)
                        SELECT :num, :nom, 100, :tipo, c.complejo_id
                        FROM COMPLEJO c WHERE c.slug = :slug
                        ON CONFLICT (complejo_id, numero_sala) DO NOTHING;
                    """), salas_batch)

                if formatos_batch:
                    conn.execute(text("""
                        INSERT INTO SALA_FORMATO_SALA (sala_id, formato_id)
                        SELECT s.sala_id, fs.formato_id FROM SALA s JOIN COMPLEJO c ON s.complejo_id = c.complejo_id
                        CROSS JOIN FORMATO_SALA fs WHERE c.slug = :slug AND s.numero_sala = :num AND fs.nombre_formato = :fmt
                        ON CONFLICT DO NOTHING;
                    """), formatos_batch)

                # 3. Staging masivo + 1 solo INSERT INTO FUNCION ... SELECT
                conn.execute(text("""
                    CREATE TEMP TABLE tmp_funciones_activas (
                        complejo_slug VARCHAR,
                        numero_sala INT,
                        fecha DATE,
                        hora_inicio TIME,
                        hora_termino TIME,
                        idioma VARCHAR,
                        formato VARCHAR,
                        movie_id VARCHAR
                    );
                """))

                staging_batch = []
                for f in self.funciones:
                    try:
                        dt_obj = datetime.fromisoformat(f["datetime"])
                        fecha = dt_obj.strftime("%Y-%m-%d")
                        hora_raw = int(dt_obj.strftime("%H"))
                        hora_ini = f"{hora_raw % 24:02d}:{dt_obj.strftime('%M:%S')}"
                        hora_fin = f"{(hora_raw + 2) % 24:02d}:{dt_obj.strftime('%M:%S')}"
                    except Exception:
                        continue

                    idioma_raw = str(f.get("idioma", "")).upper()
                    idioma_val = "Subtitulada" if "SUB" in idioma_raw else ("Doblada" if "DOB" in idioma_raw else "Español")
                    fmt = f.get("formato", "2D") if f.get("formato") in ["2D", "3D", "IMAX 3D"] else "2D"

                    staging_batch.append({
                        "slug": f["complejo_slug"],
                        "num": int(f["numero_sala"]),
                        "fecha": fecha,
                        "hora_ini": hora_ini,
                        "hora_fin": hora_fin,
                        "idioma": idioma_val,
                        "fmt": fmt,
                        "mid": f["movie_id"],
                    })

                if staging_batch:
                    conn.execute(
                        text("INSERT INTO tmp_funciones_activas (complejo_slug, numero_sala, fecha, hora_inicio, hora_termino, idioma, formato, movie_id) VALUES (:slug, :num, :fecha, :hora_ini, :hora_fin, :idioma, :fmt, :mid);"),
                        staging_batch
                    )
                    conn.execute(text("""
                        INSERT INTO FUNCION (fecha_funcion, hora_inicio, hora_termino, idioma, es_preventa, formato_id, sala_id, pelicula_id, activa)
                        SELECT DISTINCT ON (s.sala_id, t.fecha, t.hora_inicio)
                            t.fecha, t.hora_inicio, t.hora_termino, t.idioma, FALSE, fs.formato_id, s.sala_id, p.pelicula_id, TRUE
                        FROM tmp_funciones_activas t
                        JOIN COMPLEJO c ON c.slug = t.complejo_slug
                        JOIN SALA s ON s.complejo_id = c.complejo_id AND s.numero_sala = t.numero_sala
                        JOIN FORMATO_SALA fs ON fs.nombre_formato = t.formato
                        JOIN PELICULA p ON p.slug = t.movie_id
                        ORDER BY s.sala_id, t.fecha, t.hora_inicio
                        ON CONFLICT (sala_id, fecha_funcion, hora_inicio)
                        DO UPDATE SET activa = TRUE, formato_id = EXCLUDED.formato_id, pelicula_id = EXCLUDED.pelicula_id;
                    """))
                print(f"  [{ts()}] [BD] {len(staging_batch)} funciones sincronizadas en PostgreSQL.")

                # 4. Soft-delete protegido POR COMPLEJO
                aptos = self._complejos_aptos_soft_delete()
                if aptos:
                    res_sd = conn.execute(text("""
                        UPDATE FUNCION f
                        SET activa = FALSE
                        FROM SALA s
                        JOIN COMPLEJO c ON s.complejo_id = c.complejo_id
                        WHERE f.sala_id = s.sala_id
                          AND c.slug = ANY(:slugs)
                          AND f.fecha_funcion >= CURRENT_DATE
                          AND f.activa = TRUE
                          AND NOT EXISTS (
                              SELECT 1 FROM tmp_funciones_activas t
                              WHERE t.complejo_slug = c.slug
                                AND t.numero_sala = s.numero_sala
                                AND f.fecha_funcion = t.fecha
                                AND f.hora_inicio = t.hora_inicio
                          );
                    """), {"slugs": aptos})
                    print(f"  [{ts()}] [BD] Soft-delete aplicado en {len(aptos)}/19 complejos saludables ({res_sd.rowcount} funciones desactivadas).")
                else:
                    print(f"  [{ts()}] [BD] Fail-safe: Ningun complejo alcanzo el minimo ({MIN_FUNCIONES_SOFT_DELETE}) para soft-delete.")

                conn.execute(text("DROP TABLE IF EXISTS tmp_funciones_activas;"))

            print(f"[{ts()}] Sincronizacion directa con PostgreSQL completada exitosamente!")
        except Exception as e:
            print(f"[{ts()}] Advertencia BD: No se pudo conectar/actualizar directamente en PostgreSQL ({e}).")
            print(f"[{ts()}] Los archivos SQL, JSON y CSV se guardaron correctamente para ejecucion manual.")


# ═══════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════

def main():
    if "--solo-bd" in sys.argv:
        ruta_json = "cartelera_veracruz_completa.json"
        if not os.path.exists(ruta_json):
            ruta_json = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../cartelera_veracruz_completa.json"))
        print(f"Cargando JSON existente: {ruta_json}")
        with open(ruta_json, "r", encoding="utf-8") as f:
            data = json.load(f)
        pelis_cache = {p["movie_id"]: p for p in data.get("peliculas", [])}
        exportador = ExportadorVisionWorkerV7(pelis_cache, data.get("funciones", []))
        exportador.aplicar_bd()
        return

    print("\n" + "=" * 70)
    print("  EXTRACTOR WORKER MATILDE v7.5")
    print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 70 + "\n")

    inicio = time.time()
    extractor = MatildeExtractorV7()
    cobertura_ok = extractor.ejecutar()

    if extractor.funciones:
        exportador = ExportadorVisionWorkerV7(extractor.peliculas_cache, extractor.funciones)
        exportador.guardar_sql()
        exportador.guardar_json()
        exportador.guardar_csv()
        exportador.aplicar_bd()

        duracion = time.time() - inicio
        minutos = int(duracion // 60)
        segundos = int(duracion % 60)

        print(f"\n{'=' * 70}")
        print(f"  EXTRACCION COMPLETADA (MATILDE v7.5)")
        print(f"  Funciones: {len(extractor.funciones)}")
        print(f"  Peliculas: {len(extractor.peliculas_cache)}")
        print(f"  Cobertura: {'19/19 SALUDABLE' if cobertura_ok else 'PARCIAL (ver resumen)'}")
        print(f"  Duracion:  {minutos}m {segundos}s")
        print(f"{'=' * 70}")
    else:
        print("\n  Fallo la extraccion. Cinepolis no devolvio horarios.")


if __name__ == "__main__":
    main()
