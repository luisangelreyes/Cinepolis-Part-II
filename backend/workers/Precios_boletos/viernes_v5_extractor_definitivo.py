"""
=============================================================================
Viernes V5.0 — EXTRACTOR DEFINITIVO DE PRECIOS DE BOLETO (Proyecto Vision)
=============================================================================

Mejoras sobre V4.1:
  1. Fix crash bookingFee: null / packageContent: null en la API actual de
     Cinepolis (usa `(valor or 0) / 100.0`).
  2. Conexion remota via backend/.env (DATABASE_URL) con pool_pre_ping y
     transacciones cortas (no mantiene abierta la BD durante el scraping).
  3. Resuelve `tipo_sala` REAL desde la tabla SALA (complejo_slug + numero_sala)
     y distingue salas con areas especiales en ASIENTO_PLANTILLA (Puff,
     Camastro, Junior, VIP), evitando mezclar MACRO XE en Tradicional.
  4. Filtra eventos especiales (+Que Cine, Conciertos, Trivia Night, Menu
     Tematico, Live Viewing) para no contaminar tarifas regulares con $250+.
  5. Muestreo multiple inteligente (3 muestras exitosas de hasta 8 candidatas
     alternando peliculas y priorizando horarios >= 15:00) + seleccion por
     moda/mediana para evitar tanto matinees como eventos atipicos.
  6. Reutiliza x-apikey estatica directo; Playwright solo se abre como
     fallback si la API devuelve 401/403.
  7. UPSERT directo a PRECIO_BOLETO (SIN TRUNCATE destructivo) + SQL respaldo.

Uso:
  python viernes_v5_extractor_definitivo.py             (todos + inyecta BD)
  python viernes_v5_extractor_definitivo.py --solo-sql  (solo genera SQL)
  python viernes_v5_extractor_definitivo.py veracruz    (filtra por slug)
=============================================================================
"""

import os
import sys
import time
import random
import json
import logging
import unicodedata
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from pathlib import Path

# Evitar errores de codificacion en consola Windows
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

try:
    from dotenv import load_dotenv
    _SCRIPT_DIR = Path(__file__).resolve().parent
    load_dotenv(_SCRIPT_DIR / "../../.env")
except ImportError:
    _SCRIPT_DIR = Path(__file__).resolve().parent

DEFAULT_DB_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:1234@localhost:5432/secret_wars"
)

try:
    from curl_cffi import requests as cffi_requests
except ImportError:
    cffi_requests = None

from sqlalchemy import create_engine, text

# ─────────────────────────────────────────────────────────────────────────────
# CONFIGURACION
# ─────────────────────────────────────────────────────────────────────────────
URL_TICKET = "https://api-g.cinepolis.com/v1/ticket/graphql"
API_KEY_ESTATICA = os.environ.get(
    "VIERNES_APIKEY",
    "lQM6Mkvri1iHksKKCfpAiwGXq0YUZA7Nn6XAXRPr4i13LwXo"
)

MUESTRAS_OBJETIVO = 3       # cuantas respuestas validas reunir por combinacion
MAX_CANDIDATAS    = 8       # cuantas sesiones candidatas guardar por si fallan (101/104)
MARGEN_MINUTOS    = 30      # ignorar funciones que empiezan en menos de 30 min

_ROOT_DIR = _SCRIPT_DIR.parent.parent.parent
RUTAS_JSON_CANDIDATAS = [
    _ROOT_DIR / "cartelera_veracruz_completa.json",
    _SCRIPT_DIR.parent / "cartelera_veracruz_completa.json",
    Path("cartelera_veracruz_completa.json"),
]

COMPLEJO_VISTA_SLUGS = [
    ("cinepolis-la-florida-acayucan",           "611",  "La Florida Acayucan"),
    ("cinepolis-vip-el-dorado-veracruz",        "545",  "VIP El Dorado Veracruz"),
    ("cinepolis-las-americas-veracruz",         "126",  "Las Americas Veracruz"),
    ("cinepolis-vip-las-americas-veracruz",     "192",  "VIP Las Americas Veracruz"),
    ("cinepolis-el-dorado-coatzacoalcos",       "635",  "El Dorado Coatzacoalcos"),
    ("cinepolis-acaya-coatzacoalcos",           "658",  "Acaya Coatzacoalcos"),
    ("cinepolis-plaza-shangri-la-cordoba",      "443",  "Plaza Shangri-La Cordoba"),
    ("cinepolis-plaza-museo-xalapa",            "125",  "Plaza Museo Xalapa"),
    ("cinepolis-plaza-crystal-xalapa",          "040",  "Plaza Crystal Xalapa"),
    ("cinepolis-vip-las-americas-xalapa",       "665",  "VIP Las Americas Xalapa"),
    ("cinepolis-plaza-las-americas-xalapa",     "247",  "Plaza Las Americas Xalapa"),
    ("cinepolis-chedraui-martinez-de-la-torre", "573",  "Chedraui Martinez de la Torre"),
    ("cinepolis-plaza-minatitlan",              "139",  "Plaza Minatitlan"),
    ("cinepolis-plaza-valle-orizaba",           "388",  "Plaza Valle Orizaba"),
    ("cinepolis-rio-blanco-orizaba",            "609",  "Rio Blanco Orizaba"),
    ("cinepolis-plaza-crystal-tuxpan",          "298",  "Plaza Crystal Tuxpan"),
    ("cinepolis-portal-veracruz",               "1103", "Portal Veracruz"),
    ("cinepolis-plaza-del-puerto-veracruz",     "260",  "Plaza del Puerto Veracruz"),
    ("cinepolis-el-dorado-veracruz",            "484",  "El Dorado Veracruz"),
]

COMPLEJOS_VIP = {"545", "192", "665"}
EXPERIENCIAS_IGNORAR = {"SP"}  # Sala Privada / Evento Especial

# Palabras clave en titulo/slug de eventos especiales que tienen tarifa atipica ($200-$450)
PALABRAS_EVENTO_ESPECIAL = (
    "trivia-night", "menu-tematico", "live-viewing", "world-tour",
    "concierto", "en-vivo", "bts-", "stray-kids", "rammstein",
    "nmixx", "yorushika", "opera", "ballet", "maraton", "infinity-vision",
)

FORMATO_MAP = {
    "2d":      11,
    "3d":      12,
    "imax":    5,
    "imax 3d": 13,
}

IMPERSONATE_OPTIONS = ["chrome116", "chrome120", "chrome124", "safari15_5", "edge101"]

OUTPUT_DIR = _ROOT_DIR / "output_precios"
OUTPUT_DIR.mkdir(exist_ok=True)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler(OUTPUT_DIR / "friday_v5.log", encoding="utf-8"),
    ],
)
log = logging.getLogger(__name__)

QUERY_TICKETS = """
query Tickets($countryId: String!, $sessionId: String!, $cinemaVistaId: String!) {
  tickets(countryId: $countryId, cinemaVistaId: $cinemaVistaId, sessionId: $sessionId) {
    areaCategoryCode
    tickets {
      id
      ticketTypeCode
      description
      priceInCents
      bookingFee
      type
      isPackageTicket
      packageContent {
        concessions { charge displayName }
      }
    }
  }
}
"""


# ─────────────────────────────────────────────────────────────────────────────
# HELPERS DE PRECIO, TIPO DE SALA Y JSON
# ─────────────────────────────────────────────────────────────────────────────

# Alias de nombres de boleto que la API de Cinepolis escribe distinto (sin acento / abreviado)
ALIAS_TIPO_BOLETO = {
    "admision general":        "Admisión General",
    "admision general 3d":     "Admisión General 3D",
    "3 era edad":              "Tercera Edad",
    "3era edad":               "Tercera Edad",
    "tercera edad":            "Tercera Edad",
    "adulto mayor":            "Tercera Edad",
    "3 era edad 3d":           "Tercera Edad 3D",
    "3era edad 3d":            "Tercera Edad 3D",
    "tercera edad 3d":         "Tercera Edad 3D",
    "ninos":                   "Niños",
    "nino":                    "Niños",
    "ninos 3d":                "Niños Digital 3D",
    "ninos digital 3d":        "Niños Digital 3D",
    "admision general puff super": "Admisión General Puff Super",
    "admision general puff plus":  "Admisión General Puff Plus",
    "admision general camastro":   "Admisión General Camastro",
    "admision general 4dx-3d":     "Admisión General 4Dx-3D",
}


def clave_sin_acentos(texto: str) -> str:
    """Normaliza a minusculas sin acentos ni espacios extra para empatar TIPO_BOLETO sin duplicar."""
    s = " ".join((texto or "").strip().lower().split())
    return "".join(ch for ch in unicodedata.normalize("NFKD", s) if not unicodedata.combining(ch))


def normalizar_nombre_boleto(description: str) -> str:
    clave = clave_sin_acentos(description)
    if clave in ALIAS_TIPO_BOLETO:
        return ALIAS_TIPO_BOLETO[clave]
    return " ".join((description or "").strip().split())


def localizar_json() -> Path | None:
    for p in RUTAS_JSON_CANDIDATAS:
        if p.exists():
            return p
    return None


def es_evento_especial(movie_id: str, peliculas_meta: dict) -> bool:
    slug = (movie_id or "").lower()
    if any(k in slug for k in PALABRAS_EVENTO_ESPECIAL):
        return True
    meta = peliculas_meta.get(movie_id) or {}
    cat = (meta.get("categoria") or "").lower()
    gen = (meta.get("genero") or "").lower()
    if "+que cine" in cat or "concierto" in gen or "en vivo" in gen:
        return True
    return False


def inferir_tipo_sala(exp: str, vista_id: str, desc_boleto: str = "", tipo_sala_bd: str = "") -> str:
    """Usa el tipo_sala real de la tabla SALA si existe; si no, infiere sin degradar MACRO XE."""
    if tipo_sala_bd:
        return tipo_sala_bd
    exp_u = (exp or "").strip().upper()
    desc_u = (desc_boleto or "").strip().upper()
    if "VIP" in exp_u or "VIP" in desc_u or vista_id in COMPLEJOS_VIP:
        return "VIP"
    if exp_u in ("XE", "MACRO XE") or "MACRO" in exp_u or "MACRO XE" in desc_u:
        return "MACRO XE"
    if "4DX" in exp_u or "4D" in exp_u or "4DX" in desc_u:
        return "4DX"
    if exp_u in ("SJ", "JUNIOR") or "JUNIOR" in exp_u or "JUNIOR" in desc_u:
        return "Junior"
    if "IMAX" in exp_u or "IMAX" in desc_u:
        return "IMAX"
    return "Tradicional"


def resolver_formato_id(desc_boleto: str, fallback_fmt: str) -> int:
    desc_u = (desc_boleto or "").upper()
    if "IMAX" in desc_u:
        return 13 if "3D" in desc_u else 5
    if "3D" in desc_u:
        return 12
    return FORMATO_MAP.get((fallback_fmt or "2d").strip().lower(), 11)


def elegir_precio_regular(precios: list[float]) -> float:
    """
    Elige el precio regular de taquilla entre varias muestras:
      - Si hay 3+ muestras, usa la moda (si empata, el mayor de los empatados).
        Esto descarta tanto matinees aisladas como un evento atipico de $250.
      - Si hay 1 o 2 muestras, toma el mayor (descarta posible matinee).
    """
    if not precios:
        return 0.0
    if len(precios) <= 2:
        return max(precios)
    conteo = Counter(round(p, 2) for p in precios)
    max_freq = max(conteo.values())
    if max_freq >= 2:
        candidatos = [p for p, freq in conteo.items() if freq == max_freq]
        return max(candidatos)
    # Todas distintas: usar mediana para descartar extremos (matinee y concierto)
    ordenados = sorted(precios)
    return ordenados[len(ordenados) // 2]


def extraer_precio_y_cargo(ticket: dict) -> tuple[float, float, float, str | None]:
    """
    Manejo 100% seguro de nulls (priceInCents, bookingFee, packageContent).
    Separa el precio base del boleto de cargos extra obligatorios incluidos en
    packageContent.concessions (ej. 'Renta Lentes 3D' por $3.00).
    """
    precio_base = (ticket.get("priceInCents") or 0) / 100.0
    cargo_srv   = (ticket.get("bookingFee") or 0) / 100.0
    cargo_extra = 0.0
    conceptos   = []
    pkg = ticket.get("packageContent") or {}
    for extra in (pkg.get("concessions") or []):
        if isinstance(extra, dict):
            monto = (extra.get("charge") or 0) / 100.0
            if monto > 0:
                cargo_extra += monto
                nombre_extra = " ".join(str(extra.get("displayName") or "").strip().split())
                if nombre_extra and nombre_extra not in conceptos:
                    conceptos.append(nombre_extra)
    concepto_extra = " + ".join(conceptos)[:100] if conceptos and cargo_extra > 0 else None
    return round(precio_base, 2), round(cargo_srv, 2), round(cargo_extra, 2), concepto_extra


# ─────────────────────────────────────────────────────────────────────────────
# PASO 1: LEER METADATOS DE BD (CONEXION CORTA)
# ─────────────────────────────────────────────────────────────────────────────

def cargar_metadatos_bd(db_url: str) -> tuple[dict, dict, dict, dict]:
    """
    Lee en una sola conexion corta:
      - slug_to_id: {slug: complejo_id}
      - mapa_boletos: {nombre.lower(): tipo_boleto_id}
      - sala_tipo_map: {(slug, numero_sala): tipo_sala}
      - sala_areas_map: {(slug, numero_sala): tuple(sorted(area_codes))}
    """
    engine = create_engine(db_url, pool_pre_ping=True, connect_args={"connect_timeout": 15})
    with engine.connect() as conn:
        slug_to_id = {
            r.slug: r.complejo_id
            for r in conn.execute(text("SELECT slug, complejo_id FROM COMPLEJO")).fetchall()
        }
        mapa_boletos = {
            clave_sin_acentos(r.nombre): r.tipo_boleto_id
            for r in conn.execute(text("SELECT tipo_boleto_id, nombre FROM TIPO_BOLETO ORDER BY tipo_boleto_id")).fetchall()
        }
        sala_tipo_map = {
            (r.slug, int(r.numero_sala)): r.tipo_sala
            for r in conn.execute(text("""
                SELECT c.slug, s.numero_sala, s.tipo_sala
                FROM SALA s
                JOIN COMPLEJO c ON s.complejo_id = c.complejo_id
            """)).fetchall()
        }
        areas_raw = conn.execute(text("""
            SELECT DISTINCT c.slug, s.numero_sala, ap.area_category_code
            FROM ASIENTO_PLANTILLA ap
            JOIN SALA s ON ap.sala_id = s.sala_id
            JOIN COMPLEJO c ON s.complejo_id = c.complejo_id
            WHERE ap.area_category_code IS NOT NULL
        """)).fetchall()
        tmp_areas = defaultdict(set)
        for r in areas_raw:
            tmp_areas[(r.slug, int(r.numero_sala))].add(r.area_category_code)
        sala_areas_map = {k: tuple(sorted(v)) for k, v in tmp_areas.items()}

    engine.dispose()
    log.info(
        f"✓ Metadatos BD cargados: {len(slug_to_id)} complejos, "
        f"{len(sala_tipo_map)} salas reales, {len(mapa_boletos)} tipos de boleto."
    )
    return slug_to_id, mapa_boletos, sala_tipo_map, sala_areas_map


# ─────────────────────────────────────────────────────────────────────────────
# PASO 2: SELECCIONAR SESIONES REPRESENTATIVAS DEL JSON
# ─────────────────────────────────────────────────────────────────────────────

def cargar_sesiones_desde_json(sala_tipo_map: dict, sala_areas_map: dict, filtro_slug: str = "") -> dict:
    """
    Agrupa candidatas por (slug, vista_id, formato, tipo_sala_real, area_sig).
    Prioriza funciones futuras de peliculas regulares en horario vespertino (>=15:00)
    alternando peliculas para evitar matinees y errores (101)/(104).
    """
    ruta = localizar_json()
    if not ruta:
        log.error("❌ No se encontro cartelera_veracruz_completa.json. Corre Matilde primero.")
        return {}

    log.info(f"Leyendo JSON: {ruta}")
    with open(ruta, "r", encoding="utf-8") as f:
        data = json.load(f)

    peliculas_meta = {p.get("movie_id"): p for p in (data.get("peliculas") or []) if p.get("movie_id")}
    funciones_raw = data.get("funciones") or []

    limite = datetime.now() + timedelta(minutes=MARGEN_MINUTOS)
    candidatas_futuras = defaultdict(list)
    candidatas_todas = defaultdict(list)
    ignoradas_evento = 0
    descartadas_pasadas = 0

    for fun in funciones_raw:
        slug = str(fun.get("complejo_slug") or "").strip()
        vid  = str(fun.get("cinema_vista_id") or "").strip()
        sid  = str(fun.get("session_id") or "").strip()
        fmt  = str(fun.get("formato") or "2D").strip()
        exp  = str(fun.get("experiencia") or "Tradicional").strip()
        mid  = str(fun.get("movie_id") or "").strip()
        dt_str = str(fun.get("datetime") or "").strip()

        if not (slug and vid and sid):
            continue
        if filtro_slug and filtro_slug not in slug.lower():
            continue
        if exp.upper() in EXPERIENCIAS_IGNORAR:
            continue

        try:
            num_sala = int("".join(filter(str.isdigit, str(fun.get("numero_sala", "1")))) or "1")
        except ValueError:
            num_sala = 1

        tipo_sala_real = sala_tipo_map.get((slug, num_sala)) or inferir_tipo_sala(exp, vid)
        area_sig = sala_areas_map.get((slug, num_sala), ())
        es_especial = es_evento_especial(mid, peliculas_meta)

        if es_especial:
            ignoradas_evento += 1

        dt_obj = None
        if dt_str:
            try:
                dt_obj = datetime.fromisoformat(dt_str.replace("Z", "")).replace(tzinfo=None)
            except ValueError:
                dt_obj = None

        item = {
            "session_id": sid,
            "movie_id": mid,
            "datetime": dt_obj,
            "es_especial": es_especial,
            "exp": exp,
            "hora": dt_obj.hour if dt_obj else 18,
        }

        clave = (slug, vid, fmt, tipo_sala_real, area_sig)
        candidatas_todas[clave].append(item)

        if dt_obj is not None and dt_obj < limite:
            descartadas_pasadas += 1
            continue

        candidatas_futuras[clave].append(item)

    def _seleccionar_candidatas(lista: list[dict]) -> list[dict]:
        # Deduplicar por session_id
        unicas = list({c["session_id"]: c for c in lista}.values())
        # Ordenar: primero NO eventos especiales, luego horarios >= 15:00 (evita matinee), luego mas proximas
        unicas.sort(key=lambda c: (
            c["es_especial"],
            0 if c["hora"] >= 15 else 1,
            c["datetime"] is None,
            c["datetime"] or datetime.max,
        ))
        # Alternar entre peliculas distintas
        por_peli = defaultdict(list)
        for c in unicas:
            por_peli[c["movie_id"]].append(c)
        elegidas = []
        colas = list(por_peli.values())
        while colas and len(elegidas) < MAX_CANDIDATAS:
            for cola in list(colas):
                if len(elegidas) >= MAX_CANDIDATAS:
                    break
                elegidas.append(cola.pop(0))
                if not cola:
                    colas.remove(cola)
        return elegidas

    mapa_final = {}
    fallbacks = 0
    for clave, todas in candidatas_todas.items():
        fuente = candidatas_futuras.get(clave)
        if not fuente:
            fuente = todas
            fallbacks += 1
        mapa_final[clave] = _seleccionar_candidatas(fuente)

    log.info(
        f"✓ {len(mapa_final)} combinaciones (complejo, formato, tipo_sala, areas) | "
        f"{descartadas_pasadas} pasadas descartadas | {ignoradas_evento} funciones de eventos especiales degradadas | "
        f"{fallbacks} usaron fallback."
    )
    return mapa_final


# ─────────────────────────────────────────────────────────────────────────────
# PASO 3: API KEY FALLBACK (SOLO SI FALLA LA ESTATICA) + CONSULTA GRAPHQL
# ─────────────────────────────────────────────────────────────────────────────

def renovar_apikey_playwright() -> str | None:
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        log.error("Playwright no esta instalado para renovar API key.")
        return None

    log.info("Renovando x-apikey via Playwright (una sola vez)...")
    llave = None
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=False,
                args=["--disable-blink-features=AutomationControlled", "--no-sandbox"],
            )
            ctx = browser.new_context(
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36"
            )
            page = ctx.new_page()

            def on_request(req):
                nonlocal llave
                if "graphql" in req.url and not llave:
                    for h in ("x-apikey", "x-api-key"):
                        if h in req.headers:
                            llave = req.headers[h]

            page.on("request", on_request)
            page.goto("https://cinepolis.com", wait_until="domcontentloaded", timeout=30000)
            time.sleep(5)
            browser.close()
    except Exception as e:
        log.warning(f"Error renovando llave con Playwright: {e}")

    return llave


OK, VACIO, LLAVE_INVALIDA, ERROR = "OK", "VACIO", "LLAVE_INVALIDA", "ERROR"


def consultar_tickets(http, api_key: str, vista_id: str, session_id: str) -> tuple[str, list]:
    payload = {
        "query": QUERY_TICKETS,
        "variables": {"countryId": "MX", "cinemaVistaId": str(vista_id), "sessionId": str(session_id)},
    }
    headers = {
        "accept": "*/*",
        "content-type": "application/json",
        "country-id": "MX",
        "origin": "https://cinepolis.com",
        "referer": "https://cinepolis.com/",
        "x-apikey": api_key,
    }

    for intento in range(1, 4):
        try:
            resp = http.post(
                URL_TICKET,
                json=payload,
                headers=headers,
                impersonate=random.choice(IMPERSONATE_OPTIONS),
                timeout=15,
            )
            if resp.status_code in (401, 403):
                return LLAVE_INVALIDA, []
            if resp.status_code == 429:
                wait = min(int(resp.headers.get("retry-after") or 0) or (4 * (2 ** intento)), 120)
                log.warning(f"    [429] Rate-limit. Esperando {wait}s (intento {intento}/3)...")
                time.sleep(wait)
                continue
            if resp.status_code != 200:
                return ERROR, []

            data = resp.json()
            if data.get("errors"):
                err_txt = str(data["errors"]).lower()
                if any(k in err_txt for k in ("unauthorized", "forbidden", "apikey", "invalid key")):
                    return LLAVE_INVALIDA, []
                log.debug(f"    GraphQL error session={session_id}: {str(data['errors'])[:160]}")
                return ERROR, []

            areas = (data.get("data") or {}).get("tickets") or []
            return (OK, areas) if areas else (VACIO, [])
        except Exception as e:
            log.warning(f"    Error de red session={session_id} (intento {intento}/3): {e}")
            time.sleep(3 * intento)

    return ERROR, []


# ─────────────────────────────────────────────────────────────────────────────
# PASO 4: GUARDAR SQL Y APLICAR UPSERT DIRECTO A BD
# ─────────────────────────────────────────────────────────────────────────────

def aplicar_y_guardar(registros: list[dict], db_url: str, aplicar_a_bd: bool = True):
    if not registros:
        log.error("❌ No se obtuvo ninguna tarifa valida.")
        return

    ts = datetime.now().strftime("%Y%m%d_%H%M")
    sql_path = OUTPUT_DIR / f"precios_v5_{ts}.sql"

    # 1. Aplicar directo a BD (si aplica) resolviendo cualquier TIPO_BOLETO nuevo
    complejos_actualizados = sorted({r["complejo_id"] for r in registros})
    if aplicar_a_bd:
        safe_host = db_url.split("@")[-1] if "@" in db_url else db_url
        log.info(f"\nInyectando {len(registros)} tarifas (reemplazo limpio por complejo) en PostgreSQL -> {safe_host}")
        engine = create_engine(db_url, pool_pre_ping=True, connect_args={"connect_timeout": 15})
        try:
            with engine.begin() as conn:
                mapa_bol = {}
                for r_tb in conn.execute(text("SELECT tipo_boleto_id, nombre FROM TIPO_BOLETO ORDER BY tipo_boleto_id")).fetchall():
                    k_tb = clave_sin_acentos(r_tb.nombre)
                    mapa_bol.setdefault(k_tb, r_tb.tipo_boleto_id)

                # Resolver o crear nuevos TIPO_BOLETO usando nombre normalizado (sin duplicar por acentos)
                for r in registros:
                    nombre_b = normalizar_nombre_boleto(r["descripcion"])
                    r["descripcion"] = nombre_b
                    key = clave_sin_acentos(nombre_b)
                    if key not in mapa_bol:
                        log.info(f"  [+] Registrando nuevo TIPO_BOLETO: '{nombre_b}'")
                        nuevo_id = conn.execute(text("""
                            INSERT INTO TIPO_BOLETO (nombre, descripcion, es_promocional, precio_fijo)
                            VALUES (:nombre, :nombre, false, null)
                            ON CONFLICT ON CONSTRAINT uq_tipo_boleto_nombre DO UPDATE SET nombre = EXCLUDED.nombre
                            RETURNING tipo_boleto_id;
                        """), {"nombre": nombre_b}).scalar()
                        mapa_bol[key] = nuevo_id
                    r["tipo_boleto_id"] = mapa_bol[key]

                # Borrar tarifas viejas SOLO de los complejos que si se extrajeron en esta corrida
                # (evita tarifas duplicadas u obsoletas sin afectar complejos faltantes)
                res_del = conn.execute(
                    text("DELETE FROM PRECIO_BOLETO WHERE complejo_id = ANY(:cids);"),
                    {"cids": complejos_actualizados},
                )

                # Insertar tarifas frescas en lote (incluye desglose de cargo_extra / lentes 3D)
                batch = [
                    {
                        "cid": r["complejo_id"],
                        "fid": r["formato_id"],
                        "tbid": r["tipo_boleto_id"],
                        "tsala": r["tipo_sala"],
                        "area": r["area_category_code"] or None,
                        "precio": r["precio"],
                        "cargo": r["cargo"],
                        "cargo_extra": r.get("cargo_extra", 0.0),
                        "concepto_extra": r.get("concepto_extra") or None,
                    }
                    for r in registros
                ]

                conn.execute(text("""
                    INSERT INTO PRECIO_BOLETO
                        (complejo_id, formato_id, tipo_boleto_id, tipo_sala, area_category_code,
                         precio, cargo_servicio_online, cargo_extra, concepto_extra)
                    VALUES (:cid, :fid, :tbid, :tsala, :area, :precio, :cargo, :cargo_extra, :concepto_extra)
                    ON CONFLICT ON CONSTRAINT uq_precio_boleto DO UPDATE
                    SET precio = EXCLUDED.precio,
                        cargo_servicio_online = EXCLUDED.cargo_servicio_online,
                        cargo_extra = EXCLUDED.cargo_extra,
                        concepto_extra = EXCLUDED.concepto_extra;
                """), batch)

            log.info(
                f"✅ {len(batch)} tarifas actualizadas en {len(complejos_actualizados)} complejos "
                f"({res_del.rowcount} tarifas antiguas reemplazadas)."
            )
        except Exception as e:
            log.error(f"⚠ Error aplicando a PostgreSQL ({e}). Se guardara el archivo SQL de respaldo.")
        finally:
            engine.dispose()

    # 2. Guardar SQL de respaldo (reemplazo limpio por complejo)
    in_cids = ", ".join(str(c) for c in complejos_actualizados)
    lineas = [
        "-- ============================================================",
        f"-- Viernes V5.0 — Precios de Boleto (reemplazo limpio por complejo) — {ts}",
        "-- ============================================================",
        "BEGIN;\n",
        f"DELETE FROM PRECIO_BOLETO WHERE complejo_id IN ({in_cids});\n",
    ]
    for r in registros:
        tbid = r.get("tipo_boleto_id")
        if not tbid:
            continue
        area = (r.get("area_category_code") or "").replace("'", "''")
        area_sql = f"'{area}'" if area else "NULL"
        tsala = r["tipo_sala"].replace("'", "''")
        cext = float(r.get("cargo_extra") or 0.0)
        conc = (r.get("concepto_extra") or "").replace("'", "''")
        conc_sql = f"'{conc}'" if conc else "NULL"
        lineas.append(
            f"INSERT INTO PRECIO_BOLETO "
            f"(complejo_id, formato_id, tipo_boleto_id, tipo_sala, area_category_code, precio, cargo_servicio_online, cargo_extra, concepto_extra) "
            f"VALUES ({r['complejo_id']}, {r['formato_id']}, {tbid}, '{tsala}', {area_sql}, {r['precio']:.2f}, {r['cargo']:.2f}, {cext:.2f}, {conc_sql}) "
            f"ON CONFLICT ON CONSTRAINT uq_precio_boleto DO UPDATE "
            f"SET precio = EXCLUDED.precio, cargo_servicio_online = EXCLUDED.cargo_servicio_online, "
            f"cargo_extra = EXCLUDED.cargo_extra, concepto_extra = EXCLUDED.concepto_extra;"
        )
    lineas.append("\nCOMMIT;")
    sql_path.write_text("\n".join(lineas), encoding="utf-8")
    log.info(f"✓ SQL de respaldo guardado: {sql_path}")


# ─────────────────────────────────────────────────────────────────────────────
# MAIN
# ─────────────────────────────────────────────────────────────────────────────

def main():
    if cffi_requests is None:
        print("Faltan dependencias. Ejecuta: pip install curl_cffi")
        sys.exit(1)

    args = sys.argv[1:]
    solo_sql = "--solo-sql" in args
    filtro_slug = next((a.strip().lower() for a in args if not a.startswith("--")), "")

    log.info("=" * 70)
    log.info("  VIERNES V5.0 — EXTRACTOR DEFINITIVO DE PRECIOS DE BOLETO")
    log.info(f"  Objetivo: {MUESTRAS_OBJETIVO} muestras validas/combinacion | Modo BD: {'SOLO SQL' if solo_sql else 'UPSERT DIRECTO'}")
    log.info("=" * 70)

    try:
        slug_to_id, mapa_boletos, sala_tipo_map, sala_areas_map = cargar_metadatos_bd(DEFAULT_DB_URL)
    except Exception as e:
        log.error(f"❌ No se pudo conectar a PostgreSQL para leer metadatos ({e}).")
        return

    mapa_sesiones = cargar_sesiones_desde_json(sala_tipo_map, sala_areas_map, filtro_slug=filtro_slug)
    if not mapa_sesiones:
        return

    http = cffi_requests.Session()
    api_key = API_KEY_ESTATICA
    llave_renovada = False
    abortar = False

    # Acumulador: (complejo_id, formato_id, desc_lower, tipo_sala, area_code) -> {precios, cargos, desc}
    acumulados = {}

    for slug, vista_id, nombre_cine in COMPLEJO_VISTA_SLUGS:
        if abortar:
            break
        if filtro_slug and filtro_slug not in slug.lower():
            continue

        complejo_id = slug_to_id.get(slug)
        if not complejo_id:
            log.warning(f"  ! Complejo '{slug}' no existe en BD. Omitiendo.")
            continue

        combos_cine = {k: v for k, v in mapa_sesiones.items() if k[0] == slug}
        if not combos_cine:
            log.warning(f"━━ [{complejo_id:02d}] {nombre_cine}: sin sesiones en JSON.")
            continue

        log.info(f"\n━━ [{complejo_id:02d}] {nombre_cine} (vista_id={vista_id}) — {len(combos_cine)} combinaciones")

        for (c_slug, vid, fmt, tipo_sala_real, area_sig), candidatas in combos_cine.items():
            if abortar:
                break

            muestras_ok = 0
            log.info(
                f"  · ({fmt} / {tipo_sala_real} / areas={list(area_sig) or ['base']}): "
                f"{len(candidatas)} candidatas"
            )

            for cand in candidatas:
                if muestras_ok >= MUESTRAS_OBJETIVO:
                    break

                sid = cand["session_id"]
                time.sleep(random.uniform(1.0, 2.0))
                estado, areas_tickets = consultar_tickets(http, api_key, vista_id, sid)

                if estado == LLAVE_INVALIDA:
                    if llave_renovada:
                        log.error("  [ERROR FATAL] La API key renovada tambien fue rechazada.")
                        abortar = True
                        break
                    llave_renovada = True
                    nueva = renovar_apikey_playwright()
                    if not nueva:
                        abortar = True
                        break
                    api_key = nueva
                    estado, areas_tickets = consultar_tickets(http, api_key, vista_id, sid)
                    if estado == LLAVE_INVALIDA:
                        abortar = True
                        break

                if estado != OK:
                    log.debug(f"    [~] session={sid} devolvio {estado}, probando siguiente candidata...")
                    continue

                boletos_encontrados_en_sesion = 0
                for area in areas_tickets:
                    area_code = (area.get("areaCategoryCode") or "").strip()
                    for t in (area.get("tickets") or []):
                        if t.get("isPackageTicket") or (t.get("type") or "").lower() != "general":
                            continue
                        description = normalizar_nombre_boleto(t.get("description") or "")
                        if not description:
                            continue

                        precio_base, cargo_srv, cargo_extra, concepto_extra = extraer_precio_y_cargo(t)
                        if precio_base <= 0:
                            continue

                        formato_id = resolver_formato_id(description, fmt)
                        tipo_sala = inferir_tipo_sala(cand["exp"], vista_id, description, tipo_sala_bd=tipo_sala_real)
                        key_bol = clave_sin_acentos(description)

                        clave_tarifa = (complejo_id, formato_id, key_bol, tipo_sala, area_code)
                        if clave_tarifa not in acumulados:
                            acumulados[clave_tarifa] = {
                                "complejo_id": complejo_id,
                                "formato_id": formato_id,
                                "descripcion": description,
                                "tipo_boleto_id": mapa_boletos.get(key_bol),
                                "tipo_sala": tipo_sala,
                                "area_category_code": area_code,
                                "precios": [],
                                "cargos": [],
                                "extras": [],
                                "conceptos": [],
                            }
                        acumulados[clave_tarifa]["precios"].append(precio_base)
                        acumulados[clave_tarifa]["cargos"].append(cargo_srv)
                        acumulados[clave_tarifa]["extras"].append(cargo_extra)
                        if concepto_extra:
                            acumulados[clave_tarifa]["conceptos"].append(concepto_extra)
                        boletos_encontrados_en_sesion += 1

                if boletos_encontrados_en_sesion > 0:
                    muestras_ok += 1
                    log.info(f"    ✓ muestra {muestras_ok}/{MUESTRAS_OBJETIVO} OK (session={sid}, {boletos_encontrados_en_sesion} tarifas)")

            if muestras_ok == 0:
                log.warning(f"    ⚠ Sin respuestas validas para ({fmt}/{tipo_sala_real}) en {nombre_cine}")

    # Consolidar tarifas con moda/mediana
    registros_finales = []
    for datos in acumulados.values():
        precio_final = elegir_precio_regular(datos["precios"])
        cargo_final = max(datos["cargos"]) if datos["cargos"] else 0.0
        extra_final = elegir_precio_regular(datos["extras"]) if datos["extras"] else 0.0
        concepto_final = (
            Counter(datos["conceptos"]).most_common(1)[0][0]
            if extra_final > 0 and datos["conceptos"]
            else None
        )
        if len(set(datos["precios"])) > 1:
            log.info(
                f"  [AJUSTE] C{datos['complejo_id']:02d} {datos['tipo_sala']} Fmt:{datos['formato_id']} "
                f"'{datos['descripcion']}': observados {datos['precios']} -> elegido ${precio_final:.2f}"
            )
        registros_finales.append({
            "complejo_id":        datos["complejo_id"],
            "formato_id":         datos["formato_id"],
            "tipo_boleto_id":     datos["tipo_boleto_id"],
            "descripcion":        datos["descripcion"],
            "tipo_sala":          datos["tipo_sala"],
            "area_category_code": datos["area_category_code"],
            "precio":             precio_final,
            "cargo":              cargo_final,
            "cargo_extra":        extra_final,
            "concepto_extra":     concepto_final,
        })

    aplicar_y_guardar(registros_finales, DEFAULT_DB_URL, aplicar_a_bd=not solo_sql)

    complejos_ok = len({r["complejo_id"] for r in registros_finales})
    log.info(f"\n📊 Resumen final: {len(registros_finales)} tarifas en {complejos_ok} complejos.")


if __name__ == "__main__":
    main()
