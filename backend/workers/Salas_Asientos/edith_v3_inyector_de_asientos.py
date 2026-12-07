"""
=============================================================================
EDITH V3: EXTRACTOR AUTOMATIZADO DE BUTACAS (Proyecto Vision — Matilde V7)
=============================================================================

Version completa: procesa TODOS los complejos de cartelera_veracruz_completa.json.
(Validada antes con edith_v3_acaya.py en Acaya Coatzacoalcos y VIP Las Americas.)

Cambios vs V2:
  - Silla de ruedas / acompanante: se leen de originalStatus de la butaca
    ('Special' -> Silla de ruedas, 'Companion' -> Especial). seatStyle llega
    siempre "Normal", por eso V2 los ponia como Tradicional.
  - Complejos VIP: se manda experience="VIP" a la API (Matilde guarda
    "Tradicional"); si no, la API devuelve el area como TRADICIONAL.
  - Tipo de asiento: se resuelve con originalStatus + areaCategories (nombre
    y seatType) + descripcion del AREA (VIP, MACRO, Puff, Camastro, etc.).
    Los tipos que la BD no acepta (Puff, 4DX...) se guardan como 'Especial';
    el tipo real queda en el CSV de detalle (columna tipo_detalle).
  - Mapeo case-insensitive ("NORMAL", "Wheelchair", "puff plus"...).
  - Por cada butaca se calcula: numero de butaca (del id), posicion en la
    fila (1..N), total de butacas en la fila, pasillo a izquierda/derecha,
    si es orilla, rowIndex/columnIndex originales y datos del area.
  - Consulta GraphQL "autoajustable": pide campos extra del area/asiento y,
    si el servidor dice que alguno no existe, lo quita y reintenta solo.
  - Prueba hasta N sesiones por sala (si la primera ya paso o falla).
  - Detecta butacas duplicadas (misma sala+fila+columna) en vez de pisarlas.
  - SQL con el mismo formato que V2, apegado al esquema real de la BD: solo
    columnas que existen en ASIENTO_PLANTILLA, no altera la tabla y usa
    AND NOT EXISTS (como V1) porque la tabla no tiene UNIQUE para ON CONFLICT.
    Valida tipo_asiento contra el CHECK, largos de VARCHAR y numero_sala INT.
  - Solo usa funciones futuras del JSON, alternando peliculas.
  - Respeta el Retry-After de la API cuando responde 429 (bloqueo temporal).
  - Corrige el crash cuando la llave renovada tambien fallaba.
  - La llave se puede pasar por variable de entorno EDITH_APIKEY.

Genera (mismos nombres y formato que V2):
  * catalogo_asientos_fisicos.csv      (formato V2: 7 columnas)
  * asientos_vision_inserts.sql        (INSERTs para ASIENTO_PLANTILLA)
  * catalogo_asientos_detalle.csv      (todo el detalle por butaca)
  * resumen_filas.csv                  (una fila por fila de cada sala)
  * asientos_duplicados.csv / asientos_rechazados.csv  (solo si hay)

Uso:
  python edith_v3_inyector_de_asientos.py              (todos los complejos)
  python edith_v3_inyector_de_asientos.py xalapa       (solo slugs que contengan 'xalapa';
                                                        salidas con sufijo _xalapa)
=============================================================================
"""

import json
import csv
import os
import re
import time
import random
import sys
from collections import defaultdict, Counter
from datetime import datetime, timedelta

try:
    from curl_cffi import requests as cffi_requests
except ImportError:
    cffi_requests = None  # se valida en main() para permitir importar el modulo en pruebas

# Forzar UTF-8 en consola Windows
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

# ===========================================================================
# CONFIGURACION
# ===========================================================================

_SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
_ROOT_DIR   = os.path.abspath(os.path.join(_SCRIPT_DIR, "..", "..", ".."))

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(_SCRIPT_DIR, "..", "..", ".env"))
except ImportError:
    pass

DEFAULT_DB_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:1234@localhost:5432/secret_wars"
)

JSON_ENTRADA    = os.path.join(_ROOT_DIR, "cartelera_veracruz_completa.json")
# Vacio = todos los complejos. Opcional desde la terminal:
#   python edith_v3_inyector_de_asientos.py <texto>
FILTRO_COMPLEJO = sys.argv[1].strip() if len(sys.argv) > 1 else ""
_SUFIJO = ("_" + re.sub(r"[^a-z0-9]+", "-", FILTRO_COMPLEJO.lower()).strip("-")) if FILTRO_COMPLEJO else ""

CSV_SALIDA      = os.path.join(_SCRIPT_DIR, f"catalogo_asientos_fisicos{_SUFIJO}.csv")
CSV_DETALLE     = os.path.join(_SCRIPT_DIR, f"catalogo_asientos_detalle{_SUFIJO}.csv")
CSV_FILAS       = os.path.join(_SCRIPT_DIR, f"resumen_filas{_SUFIJO}.csv")
# Formato del catalogo principal: identico al de EDITH V2
COLUMNAS_CSV_V2 = ["complejo_slug", "sala_numero", "fila", "columna",
                   "id_silla_api", "tipo_asiento", "area_category_code"]
CSV_DUPLICADOS  = os.path.join(_SCRIPT_DIR, f"asientos_duplicados{_SUFIJO}.csv")
CSV_RECHAZADAS  = os.path.join(_SCRIPT_DIR, f"asientos_rechazados{_SUFIJO}.csv")
SQL_SALIDA      = os.path.join(_SCRIPT_DIR, f"asientos_vision_inserts{_SUFIJO}.sql")

API_URL = "https://api-g.cinepolis.com/v1/ticket/graphql"

# Llave: primero variable de entorno, si no, la de Matilde V7
APIKEY_ESTATICA = os.environ.get(
    "EDITH_APIKEY", "lQM6Mkvri1iHksKKCfpAiwGXq0YUZA7Nn6XAXRPr4i13LwXo"
)

PAUSA_MIN              = 1.5
PAUSA_MAX              = 3.5
MAX_INTENTOS           = 4
MAX_SESIONES_POR_SALA  = 6     # cuantas funciones distintas probar por sala
MARGEN_MINUTOS         = 30    # ignorar funciones que empiezan en menos de esto
DIAS_JSON_VIEJO        = 3     # avisar si el JSON de Matilde tiene mas dias que esto
MAX_AJUSTES_ESQUEMA    = 10    # cuantas veces puede quitar campos invalidos
MAX_ESPERA_429         = 3600  # segundos maximos a esperar si la API pide Retry-After

# --- Esquema real de la BD (revisado en information_schema) ---------------
# ASIENTO.tipo_asiento tiene CHECK con estos valores; ASIENTO_PLANTILLA se
# cruza con ASIENTO por (sala, fila, columna), asi que se usan los mismos.
TIPOS_ASIENTO_BD = {"Tradicional", "Especial", "MACRO XE", "VIP", "IMAX", "Silla de ruedas"}
LARGO_MAX_BD = {"fila": 5, "asiento_api_id": 100, "tipo_asiento": 20, "area_category_code": 20}
# El detalle extra (numero de butaca, pasillos, etc.) solo va al CSV:
# ASIENTO_PLANTILLA no tiene esas columnas y el SQL no altera el esquema.

IMPERSONATE_OPTIONS = ["chrome110", "chrome116", "chrome120", "safari15_5", "edge101"]

# ===========================================================================
# QUERY GRAPHQL AUTOAJUSTABLE
# ===========================================================================
# Campos base: ya se sabe que existen (V2 funcionaba con ellos).
# Campos opcionales: se piden si existen; si el servidor responde
# 'Cannot query field "x"', se quitan automaticamente.

CAMPOS_BASE = {
    "area":     ["areaCategoryCode", "description"],
    "row":      ["physicalName"],
    "seat":     ["id", "seatStyle"],
    "position": ["columnIndex", "rowIndex"],
}

CAMPOS_OPCIONALES = {
    "area":     ["number", "rowCount", "columnCount", "left", "top", "width", "height"],
    "row":      [],
    "seat":     ["priority", "status", "originalStatus"],
    "position": ["areaNumber"],
    # Hermano de 'areas' dentro de seatLayoutData (visto en la respuesta del sitio):
    # describe cada areaCategoryCode (nombre comercial y seatType).
    "areaCategories": ["areaCategoryCode", "seatType", "name", "description"],
}

# Copia mutable: aqui se van quitando los que el servidor rechace
_campos_activos = {k: list(v) for k, v in CAMPOS_OPCIONALES.items()}


def construir_query() -> str:
    def campos(tipo):
        return "\n".join(CAMPOS_BASE.get(tipo, []) + _campos_activos[tipo])

    bloque_categorias = ""
    if _campos_activos["areaCategories"]:
        bloque_categorias = f"""areaCategories {{
        {campos("areaCategories")}
      }}"""

    return f"""
query Seats($countryId: String!, $sessionId: String!, $cinemaVistaId: String!, $experience: String) {{
  seats(
    countryId: $countryId
    sessionId: $sessionId
    cinemaVistaId: $cinemaVistaId
    experience: $experience
  ) {{
    seatLayoutData {{
      {bloque_categorias}
      areas {{
        {campos("area")}
        rows {{
          {campos("row")}
          seats {{
            {campos("seat")}
            position {{
              {campos("position")}
            }}
          }}
        }}
      }}
    }}
  }}
}}
"""


# El servidor usa comillas simples: Cannot query field 'seatType' on type 'Seats'.
_RE_CAMPO_INVALIDO = re.compile(r"""[Ff]ield ["'](\w+)["']""")


def podar_campos_invalidos(errores) -> bool:
    """Quita de la query los campos opcionales que el servidor rechazo.
    Devuelve True si quito al menos uno."""
    quitado = False
    for err in errores or []:
        msg = str(err.get("message", "")) if isinstance(err, dict) else str(err)
        for nombre in _RE_CAMPO_INVALIDO.findall(msg):
            if nombre == "areaCategories" and _campos_activos["areaCategories"]:
                _campos_activos["areaCategories"].clear()
                print("    [esquema] 'areaCategories' no existe, se omite.")
                quitado = True
                continue
            for tipo, lista in _campos_activos.items():
                if nombre in lista:
                    lista.remove(nombre)
                    print(f"    [esquema] Campo '{nombre}' no existe en '{tipo}', se omite.")
                    quitado = True
    return quitado


def _es_error_de_llave(errores) -> bool:
    texto = json.dumps(errores, ensure_ascii=False).lower()
    return any(p in texto for p in ("unauthorized", "forbidden", "apikey", "api key", "invalid key"))


# ===========================================================================
# RESOLUCION DE TIPO DE ASIENTO
# ===========================================================================

# seatStyle que describen la butaca en si (tienen prioridad sobre el area)
# Cinepolis NO marca la silla de ruedas en seatStyle (llega "Normal"):
# la marca con priority = 0. En todas las salas probadas son 2 lugares
# contiguos en la fila A junto a un hueco (el icono wheelchair.svg del sitio).
PRIORIDAD_SILLA_RUEDAS = 0

# originalStatus es el estado "de fabrica" de la butaca (status cambia a
# Sold/Reserved con las ventas). Valores vistos: Empty, Special, Companion.
ESTADOS_ESPECIALES = {
    "special":   "Silla de ruedas",
    "companion": "Especial",
}

ESTILOS_ESPECIALES = {
    "wheelchair": "Silla de ruedas",
    "handicap":   "Silla de ruedas",
    "companion":  "Especial",
    "special":    "Especial",
}

# Palabras clave a buscar en la descripcion del area / areaCategoryCode.
# El ORDEN importa: lo mas especifico primero ("puff super" antes que "puff").
PALABRAS_CLAVE_TIPO = [
    ("puff super",      "Puff Super"),
    ("puff plus",       "Puff Plus"),
    ("puff",            "Puff"),
    ("camastro",        "Camastro"),
    ("silla de ruedas", "Silla de ruedas"),
    ("wheelchair",      "Silla de ruedas"),
    ("discapac",        "Silla de ruedas"),
    ("acompa",          "Especial"),
    ("companion",       "Especial"),
    ("macro",           "MACRO XE"),
    ("imax",            "IMAX"),
    ("vip",             "VIP"),
    ("4dx",             "4DX"),
    ("screenx",         "ScreenX"),
    ("d-box",           "D-BOX"),
    ("dbox",            "D-BOX"),
    ("love",            "Love Seat"),
    ("tradicional",     "Tradicional"),
    ("normal",          "Tradicional"),
    ("standard",        "Tradicional"),
    ("estandar",        "Tradicional"),
    ("general",         "Tradicional"),
]


def _buscar_palabra_clave(texto: str):
    t = (texto or "").strip().lower()
    if not t:
        return None
    for clave, tipo in PALABRAS_CLAVE_TIPO:
        if clave in t:
            return tipo
    return None


def resolver_tipo(seat_style, area_desc, area_code, prioridad=None,
                  cat_seat_type="", cat_nombre="", original_status="") -> str:
    """
    0) originalStatus 'Special' -> Silla de ruedas, 'Companion' -> Especial
       (confirmado contra la API: coincide 1:1 con priority = 0).
       Respaldo: priority == PRIORIDAD_SILLA_RUEDAS -> "Silla de ruedas".
    1) Si el seatStyle o el seatType de la categoria es especial
       (silla de ruedas, acompanante) -> manda.
    2) Si no, el tipo lo da el AREA (nombre de categoria, descripcion o codigo).
    3) Si no, se intenta con el propio seatStyle.
    4) Si nada coincide pero el area tiene descripcion, se conserva tal cual
       (title case) para no perder tipos nuevos.
    """
    estado_fijo = (original_status or "").strip().lower()
    if estado_fijo in ESTADOS_ESPECIALES:
        return ESTADOS_ESPECIALES[estado_fijo]
    # Respaldo SOLO si la API no mando originalStatus: las butacas 'Broken'
    # (fuera de servicio) tambien traen priority = 0 y no son silla de ruedas.
    if not estado_fijo and _a_int(prioridad) == PRIORIDAD_SILLA_RUEDAS:
        return "Silla de ruedas"

    for est in (seat_style, cat_seat_type):
        estilo = (est or "").strip().lower()
        if estilo in ESTILOS_ESPECIALES:
            return ESTILOS_ESPECIALES[estilo]

    for fuente in (cat_seat_type, cat_nombre, area_desc, area_code, seat_style):
        tipo = _buscar_palabra_clave(fuente)
        if tipo:
            return tipo

    if area_desc and area_desc.strip():
        return area_desc.strip().title()
    return "Tradicional"


def tipo_para_bd(tipo_detalle: str) -> str:
    """
    Reduce el tipo detallado a uno de los valores que acepta la BD
    (CHECK de ASIENTO.tipo_asiento). Puff, Camastro, 4DX, etc. pasan a
    'Especial'; su precio se distingue por area_category_code.
    """
    if tipo_detalle in TIPOS_ASIENTO_BD:
        return tipo_detalle
    if _buscar_palabra_clave(tipo_detalle) or tipo_detalle != "Tradicional":
        return "Especial"
    return "Tradicional"


# ===========================================================================
# FASE 0: CARGAR DATOS DEL JSON DE MATILDE V7
# ===========================================================================

def cargar_salas_desde_json(ruta: str) -> list:
    """
    Devuelve salas unicas por (complejo_slug, numero_sala), cada una con
    una LISTA de sesiones candidatas (para reintentar si una falla).
    """
    print(f"  Leyendo JSON: {ruta}")
    with open(ruta, "r", encoding="utf-8") as f:
        data = json.load(f)

    funciones = data.get("funciones", [])
    print(f"  Total funciones en JSON: {len(funciones)}")

    filtro = FILTRO_COMPLEJO.strip().lower()
    todos_slugs = sorted({str(fn.get("complejo_slug") or "").strip() for fn in funciones} - {""})
    funciones = [fn for fn in funciones if filtro in str(fn.get("complejo_slug") or "").lower()]
    if FILTRO_COMPLEJO:
        print(f"  Filtro de complejo: '{FILTRO_COMPLEJO}' -> {len(funciones)} funciones")
    print(f"  Complejos a procesar: {len({fn.get('complejo_slug') for fn in funciones})}")
    if not funciones:
        print("  [AVISO] Ningun complejo coincide. Slugs disponibles en el JSON:")
        for sl in todos_slugs:
            print(f"    - {sl}")

    # Avisar si el JSON es viejo: las funciones pasadas ya no devuelven butacas
    generado = _parse_fecha(data.get("generado"))
    if generado and (datetime.now() - generado).days > DIAS_JSON_VIEJO:
        print(f"  [AVISO] El JSON se genero el {generado:%Y-%m-%d} "
              f"({(datetime.now() - generado).days} dias). Conviene correr Matilde V7 de nuevo.")

    limite = datetime.now() + timedelta(minutes=MARGEN_MINUTOS)
    vistas = {}
    pasadas = 0

    for fn in funciones:
        slug        = str(fn.get("complejo_slug") or "").strip()
        sala_num    = str(fn.get("numero_sala") or "").strip()
        session_id  = str(fn.get("session_id") or "").strip()
        vista_id    = str(fn.get("cinema_vista_id") or "").strip()
        experiencia = experiencia_para_api(slug, fn.get("experiencia"))
        fecha       = _parse_fecha(fn.get("datetime"))

        if not slug or not sala_num or not session_id or not vista_id:
            continue

        clave = (slug, sala_num)
        if clave not in vistas:
            vistas[clave] = {
                "complejo_slug":   slug,
                "complejo_nombre": slug.replace("cinepolis-", "").replace("-", " ").title(),
                "sala_numero":     sala_num,
                "_candidatas":     {},
            }

        # La API rechaza funciones que ya pasaron (errores 101/104)
        if fecha is not None and fecha < limite:
            pasadas += 1
            continue

        vistas[clave]["_candidatas"].setdefault(session_id, {
            "session_id":      session_id,
            "cinema_vista_id": vista_id,
            "experiencia":     experiencia,
            "datetime":        fecha,
            "movie_id":        str(fn.get("movie_id") or ""),
        })

    salas = []
    for s in vistas.values():
        s["sesiones"] = _elegir_sesiones(list(s.pop("_candidatas").values()))
        if not s["sesiones"]:
            print(f"  [AVISO] {s['complejo_nombre']} - Sala {s['sala_numero']}: "
                  f"no tiene funciones futuras en el JSON.")
        salas.append(s)

    print(f"  Funciones pasadas descartadas: {pasadas}")
    print(f"  Salas unicas identificadas: {len(salas)}")
    return salas


def experiencia_para_api(slug: str, experiencia) -> str:
    """
    La API arma el mapa segun el parametro 'experience'. Matilde guarda
    'Tradicional' tambien en los complejos VIP, y con eso la API devuelve
    el area como TRADICIONAL. En un complejo VIP se manda 'VIP'.
    """
    exp = str(experiencia or "Tradicional").strip() or "Tradicional"
    if "-vip-" in f"-{slug.lower()}-" and exp.lower() == "tradicional":
        return "VIP"
    return exp


def _parse_fecha(valor):
    try:
        return datetime.fromisoformat(str(valor)).replace(tzinfo=None)
    except (TypeError, ValueError):
        return None


def _elegir_sesiones(candidatas: list) -> list:
    """
    Ordena por fecha (la mas proxima primero) y alterna entre peliculas,
    porque el error 104 ("pelicula no disponible") suele afectar a todas
    las funciones de la misma pelicula.
    """
    candidatas.sort(key=lambda c: (c["datetime"] is None, c["datetime"] or datetime.max))
    por_pelicula = defaultdict(list)
    for c in candidatas:
        por_pelicula[c["movie_id"]].append(c)

    elegidas = []
    colas = list(por_pelicula.values())
    while colas and len(elegidas) < MAX_SESIONES_POR_SALA:
        for cola in list(colas):
            if len(elegidas) >= MAX_SESIONES_POR_SALA:
                break
            elegidas.append(cola.pop(0))
            if not cola:
                colas.remove(cola)
    return elegidas


# ===========================================================================
# FASE 1: FALLBACK — OBTENER LLAVE DINAMICA VIA PLAYWRIGHT
# ===========================================================================

def obtener_llave_dinamica():
    """Captura la x-apikey desde el trafico de cinepolis.com (solo si la estatica falla)."""
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("  [WARN] Playwright no esta instalado.")
        print("         Ejecuta: pip install playwright && playwright install chromium")
        return None

    print("\n" + "=" * 65)
    print("  FALLBACK PLAYWRIGHT: Renovando llave dinamica...")
    print("=" * 65)

    llave_secreta = None

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=False,
            args=["--disable-blink-features=AutomationControlled", "--no-sandbox"]
        )
        context = browser.new_context(
            viewport={"width": 1280, "height": 800},
            user_agent=(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36"
            )
        )
        page = context.new_page()

        def on_request(request):
            nonlocal llave_secreta
            if "graphql" in request.url:
                key = request.headers.get("x-apikey")
                if key and not llave_secreta:
                    llave_secreta = key

        page.on("request", on_request)

        try:
            print("  Navegando a cinepolis.com...")
            page.goto("https://cinepolis.com", wait_until="networkidle", timeout=30000)
            time.sleep(4)
        except Exception:
            print("  [WARN] Timeout en Playwright, revisando si se capturo llave...")

        browser.close()

    if llave_secreta:
        print(f"  [EXITO] Llave capturada: {llave_secreta[:10]}...\n")
    else:
        print("  [ERROR] No se pudo capturar la x-apikey.\n")

    return llave_secreta


# ===========================================================================
# FASE 2: CONSULTA A LA API
# ===========================================================================

def _hacer_headers(api_key: str) -> dict:
    return {
        "accept": "*/*",
        "content-type": "application/json",
        "country-id": "MX",
        "origin": "https://cinepolis.com",
        "referer": "https://cinepolis.com/",
        "user-agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36"
        ),
        "x-apikey": api_key,
    }


# Estados que devuelve consultar_asientos
OK, VACIO, LLAVE_INVALIDA, ERROR = "OK", "VACIO", "LLAVE_INVALIDA", "ERROR"


def consultar_asientos(session_id, cinema_vista_id, experiencia, api_key):
    """
    Devuelve (estado, areas):
      (OK, [areas...])      datos validos
      (VACIO, [])           la API respondio pero sin butacas
      (LLAVE_INVALIDA, [])  HTTP 401/403 o error de autorizacion
      (ERROR, [])           cualquier otro fallo (probar otra sesion)
    """
    headers = _hacer_headers(api_key)
    imp     = random.choice(IMPERSONATE_OPTIONS)
    intento = 0
    ajustes = 0

    while intento < MAX_INTENTOS:
        intento += 1
        payload = {
            "operationName": "Seats",
            "variables": {
                "countryId":     "MX",
                "sessionId":     session_id,
                "cinemaVistaId": cinema_vista_id,
                "experience":    experiencia,
            },
            "query": construir_query(),
        }

        try:
            response = cffi_requests.post(
                API_URL, json=payload, headers=headers,
                impersonate=imp, timeout=15
            )
        except Exception as e:
            print(f"    [x] Error de red (intento {intento}): {e}")
            time.sleep(5 * intento)
            continue

        status = response.status_code

        if status in (401, 403):
            print(f"    [LLAVE] HTTP {status}: llave invalida o expirada.")
            return LLAVE_INVALIDA, []

        if status == 429:
            # La API manda Retry-After (visto: ~2900 s). Respetarlo evita que
            # se sigan quemando sesiones y salas mientras dura el bloqueo.
            retry_after = _a_int(response.headers.get("retry-after"))
            espera = min(max(retry_after or 0, 10 * intento), MAX_ESPERA_429)
            hora = (datetime.now() + timedelta(seconds=espera)).strftime("%H:%M")
            print(f"    [429] Rate limit. Esperando {espera}s (hasta ~{hora})... (intento {intento})")
            time.sleep(espera)
            continue

        if status not in (200, 400):
            print(f"    [x] HTTP {status}")
            return ERROR, []

        # 200 o 400 (los servidores GraphQL devuelven 400 en errores de esquema)
        try:
            data = response.json()
        except ValueError:
            print(f"    [x] HTTP {status} con respuesta no-JSON (posible pagina de bloqueo).")
            time.sleep(5 * intento)
            continue

        errores = data.get("errors")
        if errores:
            if _es_error_de_llave(errores):
                print("    [LLAVE] La API reporto error de autorizacion.")
                return LLAVE_INVALIDA, []
            if ajustes < MAX_AJUSTES_ESQUEMA and podar_campos_invalidos(errores):
                ajustes += 1
                intento -= 1          # ajustar el esquema no cuenta como intento fallido
                continue
            msg = str(errores[0].get("message", "")) if isinstance(errores[0], dict) else str(errores[0])
            codigo = re.search(r"\((\d+)\)\s*$", msg)
            if codigo:   # 101 = funcion ya no disponible, 104 = pelicula no disponible
                print(f"    [-] Sesion {session_id} no disponible (codigo {codigo.group(1)})")
            else:
                print(f"    [!] Error GraphQL: {str(errores)[:300]}")
            return ERROR, []

        seats_data  = (data.get("data") or {}).get("seats") or {}
        layout_data = seats_data.get("seatLayoutData") or {}
        areas       = layout_data.get("areas") or []
        # Pegar a cada area su categoria (nombre comercial / seatType)
        categorias = {str(c.get("areaCategoryCode") or ""): c
                      for c in (layout_data.get("areaCategories") or []) if isinstance(c, dict)}
        for a in areas:
            a["_categoria"] = categorias.get(str(a.get("areaCategoryCode") or ""), {})
        return (OK, areas) if areas else (VACIO, [])

    return ERROR, []


# ===========================================================================
# FASE 3: PARSEO Y ENRIQUECIMIENTO DE BUTACAS
# ===========================================================================

_RE_NUMERO_FINAL = re.compile(r"(\d+)\s*$")


def _a_int(valor):
    try:
        return int(valor)
    except (TypeError, ValueError):
        return None


def parsear_areas(areas: list, complejo_slug: str, sala_numero: str, session_id: str = "") -> list:
    """
    Convierte la respuesta de la API en butacas normalizadas y enriquecidas.
    Por cada butaca calcula su posicion dentro de la fila y los pasillos.
    """
    butacas = []

    for idx_area, area in enumerate(areas):
        area_code   = (area.get("areaCategoryCode") or "").strip()
        area_desc   = (area.get("description") or "").strip()
        categoria   = area.get("_categoria") or {}
        cat_nombre  = (categoria.get("name") or "").strip()
        cat_seat_t  = (categoria.get("seatType") or "").strip()
        area_numero = _a_int(area.get("number"))
        if area_numero is None:
            area_numero = idx_area + 1

        for fila_datos in area.get("rows") or []:
            letra_fila = (fila_datos.get("physicalName") or "").strip()

            # 1) Recolectar solo butacas reales (los pasillos no traen id)
            asientos_fila = []
            for asiento in fila_datos.get("seats") or []:
                id_silla = str(asiento.get("id") or "").strip()
                if not id_silla:
                    continue
                pos     = asiento.get("position") or {}
                col_api = _a_int(pos.get("columnIndex"))
                row_api = _a_int(pos.get("rowIndex"))
                asientos_fila.append((col_api, row_api, id_silla, asiento))

            if not asientos_fila:
                continue

            # 2) Ordenar de izquierda a derecha segun la cuadricula de la API
            asientos_fila.sort(key=lambda t: (t[0] is None, t[0] if t[0] is not None else 0))
            total_fila = len(asientos_fila)

            for i, (col_api, row_api, id_silla, asiento) in enumerate(asientos_fila):
                estilo = asiento.get("seatStyle")

                # Pasillo = hueco de mas de 1 columna con la butaca vecina
                col_prev = asientos_fila[i - 1][0] if i > 0 else None
                col_next = asientos_fila[i + 1][0] if i < total_fila - 1 else None
                pasillo_izq = (col_api is not None and col_prev is not None and col_api - col_prev > 1)
                pasillo_der = (col_api is not None and col_next is not None and col_next - col_api > 1)

                tipo_det = resolver_tipo(estilo, area_desc, area_code, asiento.get("priority"),
                                         cat_seat_t, cat_nombre, asiento.get("originalStatus"))
                m = _RE_NUMERO_FINAL.search(id_silla)
                numero_butaca = int(m.group(1)) if m else None

                butacas.append({
                    "complejo_slug":      complejo_slug,
                    "sala_numero":        sala_numero,
                    "session_id_origen":  session_id,
                    "area_numero":        area_numero,
                    "area_category_code": area_code,
                    "area_descripcion":   area_desc,
                    "categoria_nombre":   cat_nombre,
                    "categoria_seat_type": cat_seat_t,
                    "fila":               letra_fila,
                    "row_index_api":      row_api,
                    # columna en base 1 (la BD exige columna > 0)
                    "columna":            (col_api + 1) if col_api is not None else (i + 1),
                    "column_index_api":   col_api,
                    "id_silla_api":       id_silla,
                    "numero_butaca":      numero_butaca,
                    "etiqueta":           f"{letra_fila}{numero_butaca if numero_butaca is not None else id_silla}",
                    "numero_en_fila":     i + 1,
                    "total_en_fila":      total_fila,
                    "es_orilla":          i == 0 or i == total_fila - 1,
                    "pasillo_izquierda":  pasillo_izq,
                    "pasillo_derecha":    pasillo_der,
                    "seat_style_api":     estilo or "",
                    "prioridad_api":      asiento.get("priority"),
                    "status_api":         asiento.get("status"),
                    "original_status_api": asiento.get("originalStatus"),
                    "tipo_detalle":       tipo_det,
                    "tipo_asiento":       tipo_para_bd(tipo_det),
                })

    return butacas


def separar_duplicados(butacas: list):
    """
    La BD tiene UNIQUE (sala_id, fila, columna). Si dos butacas caen en la
    misma clave, la segunda pisaria a la primera. Aqui se separan para revisarlas.
    """
    vistos, unicas, duplicadas = set(), [], []
    for b in butacas:
        clave = (b["complejo_slug"], b["sala_numero"], b["fila"], b["columna"])
        if clave in vistos:
            duplicadas.append(b)
        else:
            vistos.add(clave)
            unicas.append(b)
    return unicas, duplicadas


def resumir_filas(butacas: list) -> list:
    grupos = defaultdict(list)
    for b in butacas:
        grupos[(b["complejo_slug"], b["sala_numero"], b["area_numero"], b["fila"])].append(b)

    resumen = []
    for (slug, sala, area_num, fila), bs in grupos.items():
        numeros = [b["numero_butaca"] for b in bs if b["numero_butaca"] is not None]
        tipos   = Counter(b["tipo_asiento"] for b in bs)
        resumen.append({
            "complejo_slug":    slug,
            "sala_numero":      sala,
            "area_numero":      area_num,
            "area_descripcion": bs[0]["area_descripcion"],
            "fila":             fila,
            "row_index_api":    bs[0]["row_index_api"],
            "total_butacas":    len(bs),
            "butaca_min":       min(numeros) if numeros else "",
            "butaca_max":       max(numeros) if numeros else "",
            "pasillos":         sum(1 for b in bs if b["pasillo_derecha"]),
            "tipos":            "; ".join(f"{t}={n}" for t, n in tipos.most_common()),
        })

    resumen.sort(key=lambda r: (r["complejo_slug"], _a_int(r["sala_numero"]) or 0,
                                r["sala_numero"], r["area_numero"],
                                r["row_index_api"] if r["row_index_api"] is not None else 0))
    return resumen


# ===========================================================================
# EXPORTACION
# ===========================================================================

def validar_para_bd(butacas: list):
    """
    Revisa cada butaca contra el esquema real de ASIENTO_PLANTILLA / SALA.
    Devuelve (validas, rechazadas). Las rechazadas llevan el motivo.
    """
    validas, rechazadas = [], []
    for b in butacas:
        motivos = []
        if not str(b["sala_numero"]).isdigit():
            motivos.append("numero_sala no es entero (SALA.numero_sala es INTEGER)")
        if not b["fila"]:
            motivos.append("fila vacia (NOT NULL)")
        for campo, col in (("fila", "fila"), ("id_silla_api", "asiento_api_id"),
                           ("tipo_asiento", "tipo_asiento"), ("area_category_code", "area_category_code")):
            largo = len(str(b[campo] or ""))
            if largo > LARGO_MAX_BD[col]:
                motivos.append(f"{col} mide {largo} (max {LARGO_MAX_BD[col]})")
        if b["tipo_asiento"] not in TIPOS_ASIENTO_BD:
            motivos.append(f"tipo_asiento '{b['tipo_asiento']}' no permitido")
        if not isinstance(b["columna"], int) or b["columna"] <= 0:
            motivos.append("columna debe ser > 0")

        if motivos:
            rechazadas.append({**b, "motivo_rechazo": "; ".join(motivos)})
        else:
            validas.append(b)
    return validas, rechazadas


def guardar_sql(butacas: list, ruta: str):
    """
    Genera un script SQL transaccional que REEMPLAZA las plantillas anteriores
    de cada sala escaneada:
      1) DELETE FROM ASIENTO_PLANTILLA de las salas incluidas en este lote.
      2) INSERT INTO ASIENTO_PLANTILLA con las butacas nuevas de EDITH V3.
      3) Actualiza SALA.capacidad_asientos con el total real de butacas.
      4) Sincroniza la tabla ASIENTO en funciones activas/futuras (actualiza
         tipo_asiento/area_category_code, elimina sobrantes disponibles e
         inserta butacas faltantes).
    """
    ts = datetime.now().strftime("%Y-%m-%d %H:%M")
    salas_unicas = sorted({(b["complejo_slug"], int(b["sala_numero"])) for b in butacas})

    lines = [
        "-- ============================================================",
        "-- REEMPLAZO DE ASIENTO_PLANTILLA -- Proyecto Vision (EDITH V3)",
        f"-- Generado: {ts} | Salas: {len(salas_unicas)} | Butacas: {len(butacas)}",
        "-- ============================================================\n",
        "BEGIN;\n",
        "-- 1. Eliminar plantillas anteriores de las salas escaneadas en esta corrida",
    ]

    for slug_raw, sala_num in salas_unicas:
        slug = slug_raw.replace("'", "''")
        lines.append(
            f"DELETE FROM ASIENTO_PLANTILLA ap\n"
            f"USING SALA s JOIN COMPLEJO c ON s.complejo_id = c.complejo_id\n"
            f"WHERE ap.sala_id = s.sala_id AND c.slug = '{slug}' AND s.numero_sala = {sala_num};"
        )

    lines.append("\n-- 2. Insertar nuevas plantillas de butacas")
    for b in butacas:
        slug      = b["complejo_slug"].replace("'", "''")
        sala_num  = int(b["sala_numero"])
        fila      = b["fila"].replace("'", "''")
        col       = int(b["columna"])
        tipo      = b["tipo_asiento"].replace("'", "''")
        api_id    = b["id_silla_api"].replace("'", "''")
        area_code = (b.get("area_category_code") or "").replace("'", "''")
        area_sql  = f"'{area_code}'" if area_code else "NULL"

        lines.append(
            f"INSERT INTO ASIENTO_PLANTILLA (asiento_api_id, sala_id, fila, columna, tipo_asiento, area_category_code)\n"
            f"SELECT '{api_id}', s.sala_id, '{fila}', {col}, '{tipo}', {area_sql}\n"
            f"FROM SALA s\n"
            f"JOIN COMPLEJO c ON s.complejo_id = c.complejo_id\n"
            f"WHERE c.slug = '{slug}' AND s.numero_sala = {sala_num};\n"
        )

    lines.append("-- 3. Actualizar capacidad_asientos real en SALA y sincronizar ASIENTO de funciones futuras")
    for slug_raw, sala_num in salas_unicas:
        slug = slug_raw.replace("'", "''")
        lines.append(
            f"UPDATE SALA s\n"
            f"SET capacidad_asientos = sub.cnt\n"
            f"FROM (\n"
            f"    SELECT ap.sala_id, COUNT(*) AS cnt\n"
            f"    FROM ASIENTO_PLANTILLA ap\n"
            f"    GROUP BY ap.sala_id\n"
            f") sub, COMPLEJO c\n"
            f"WHERE s.sala_id = sub.sala_id AND s.complejo_id = c.complejo_id\n"
            f"  AND c.slug = '{slug}' AND s.numero_sala = {sala_num};\n"
            f"\n"
            f"DELETE FROM ASIENTO a\n"
            f"USING FUNCION f JOIN SALA s ON f.sala_id = s.sala_id JOIN COMPLEJO c ON s.complejo_id = c.complejo_id\n"
            f"WHERE a.funcion_id = f.funcion_id\n"
            f"  AND c.slug = '{slug}' AND s.numero_sala = {sala_num}\n"
            f"  AND f.fecha_funcion >= CURRENT_DATE\n"
            f"  AND a.estado = 'disponible'\n"
            f"  AND NOT EXISTS (\n"
            f"      SELECT 1 FROM ASIENTO_PLANTILLA ap\n"
            f"      WHERE ap.sala_id = s.sala_id AND ap.fila = a.fila AND ap.columna = a.columna\n"
            f"  );\n"
            f"\n"
            f"UPDATE ASIENTO a\n"
            f"SET tipo_asiento = ap.tipo_asiento,\n"
            f"    asiento_api_id = ap.asiento_api_id,\n"
            f"    area_category_code = COALESCE(ap.area_category_code, '0000000001')\n"
            f"FROM FUNCION f\n"
            f"JOIN SALA s ON f.sala_id = s.sala_id\n"
            f"JOIN COMPLEJO c ON s.complejo_id = c.complejo_id\n"
            f"JOIN ASIENTO_PLANTILLA ap ON ap.sala_id = s.sala_id\n"
            f"WHERE a.funcion_id = f.funcion_id\n"
            f"  AND a.fila = ap.fila AND a.columna = ap.columna\n"
            f"  AND c.slug = '{slug}' AND s.numero_sala = {sala_num}\n"
            f"  AND f.fecha_funcion >= CURRENT_DATE;\n"
            f"\n"
            f"INSERT INTO ASIENTO (asiento_api_id, fila, columna, tipo_asiento, area_category_code, estado, funcion_id)\n"
            f"SELECT ap.asiento_api_id, ap.fila, ap.columna, ap.tipo_asiento, COALESCE(ap.area_category_code, '0000000001'), 'disponible', f.funcion_id\n"
            f"FROM FUNCION f\n"
            f"JOIN SALA s ON f.sala_id = s.sala_id\n"
            f"JOIN COMPLEJO c ON s.complejo_id = c.complejo_id\n"
            f"JOIN ASIENTO_PLANTILLA ap ON ap.sala_id = s.sala_id\n"
            f"WHERE c.slug = '{slug}' AND s.numero_sala = {sala_num}\n"
            f"  AND f.fecha_funcion >= CURRENT_DATE\n"
            f"  AND NOT EXISTS (\n"
            f"      SELECT 1 FROM ASIENTO a2\n"
            f"      WHERE a2.funcion_id = f.funcion_id AND a2.fila = ap.fila AND a2.columna = ap.columna\n"
            f"  );\n"
        )

    lines.append("COMMIT;")

    with open(ruta, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"  SQL guardado (reemplazo completo): {ruta}")


def aplicar_bd(butacas: list, db_url: str = None):
    """
    Reemplaza directamente en PostgreSQL (servidor remoto o local) las plantillas
    de las salas escaneadas usando una tabla temporal de alta velocidad, y
    sincroniza los asientos de las funciones futuras.
    """
    if not butacas:
        return

    target_url = db_url or DEFAULT_DB_URL
    safe_host = target_url.split("@")[-1] if "@" in target_url else target_url
    print(f"\n  [BD] Sincronizando {len(butacas)} butacas en PostgreSQL -> {safe_host} ...")

    try:
        from sqlalchemy import create_engine, text
        engine = create_engine(
            target_url,
            pool_pre_ping=True,
            connect_args={"connect_timeout": 15}
        )
        with engine.begin() as conn:
            conn.execute(text("""
                CREATE TEMP TABLE tmp_plantilla_v3 (
                    complejo_slug VARCHAR(100),
                    numero_sala INT,
                    asiento_api_id VARCHAR(100),
                    fila VARCHAR(5),
                    columna INT,
                    tipo_asiento VARCHAR(20),
                    area_category_code VARCHAR(20)
                );
            """))

            batch = [
                {
                    "slug": b["complejo_slug"],
                    "sala_num": int(b["sala_numero"]),
                    "api_id": str(b["id_silla_api"]),
                    "fila": str(b["fila"]),
                    "col": int(b["columna"]),
                    "tipo": str(b["tipo_asiento"]),
                    "area": (b.get("area_category_code") or None),
                }
                for b in butacas
            ]

            conn.execute(text("""
                INSERT INTO tmp_plantilla_v3 (complejo_slug, numero_sala, asiento_api_id, fila, columna, tipo_asiento, area_category_code)
                VALUES (:slug, :sala_num, :api_id, :fila, :col, :tipo, :area);
            """), batch)

            # 1. Borrar plantillas anteriores de las salas escaneadas
            res_del = conn.execute(text("""
                DELETE FROM ASIENTO_PLANTILLA ap
                USING SALA s
                JOIN COMPLEJO c ON s.complejo_id = c.complejo_id
                WHERE ap.sala_id = s.sala_id
                  AND EXISTS (
                      SELECT 1 FROM tmp_plantilla_v3 t
                      WHERE t.complejo_slug = c.slug AND t.numero_sala = s.numero_sala
                  );
            """))

            # 2. Insertar las nuevas plantillas
            res_ins = conn.execute(text("""
                INSERT INTO ASIENTO_PLANTILLA (asiento_api_id, sala_id, fila, columna, tipo_asiento, area_category_code)
                SELECT t.asiento_api_id, s.sala_id, t.fila, t.columna, t.tipo_asiento, t.area_category_code
                FROM tmp_plantilla_v3 t
                JOIN COMPLEJO c ON c.slug = t.complejo_slug
                JOIN SALA s ON s.complejo_id = c.complejo_id AND s.numero_sala = t.numero_sala;
            """))

            # 3. Actualizar capacidad_asientos en SALA
            conn.execute(text("""
                UPDATE SALA s
                SET capacidad_asientos = sub.cnt
                FROM (
                    SELECT ap.sala_id, COUNT(*) AS cnt
                    FROM ASIENTO_PLANTILLA ap
                    GROUP BY ap.sala_id
                ) sub
                WHERE s.sala_id = sub.sala_id
                  AND EXISTS (
                      SELECT 1 FROM tmp_plantilla_v3 t
                      JOIN COMPLEJO c ON c.slug = t.complejo_slug
                      WHERE s.complejo_id = c.complejo_id AND s.numero_sala = t.numero_sala
                  );
            """))

            # 4. Sincronizar ASIENTO en funciones activas desde hoy
            conn.execute(text("""
                DELETE FROM ASIENTO a
                USING FUNCION f
                JOIN SALA s ON f.sala_id = s.sala_id
                JOIN COMPLEJO c ON s.complejo_id = c.complejo_id
                WHERE a.funcion_id = f.funcion_id
                  AND f.fecha_funcion >= CURRENT_DATE
                  AND a.estado = 'disponible'
                  AND EXISTS (
                      SELECT 1 FROM tmp_plantilla_v3 t
                      WHERE t.complejo_slug = c.slug AND t.numero_sala = s.numero_sala
                  )
                  AND NOT EXISTS (
                      SELECT 1 FROM ASIENTO_PLANTILLA ap
                      WHERE ap.sala_id = s.sala_id AND ap.fila = a.fila AND ap.columna = a.columna
                  );
            """))

            res_upd_asientos = conn.execute(text("""
                UPDATE ASIENTO a
                SET tipo_asiento = ap.tipo_asiento,
                    asiento_api_id = ap.asiento_api_id,
                    area_category_code = COALESCE(ap.area_category_code, '0000000001')
                FROM FUNCION f
                JOIN SALA s ON f.sala_id = s.sala_id
                JOIN COMPLEJO c ON s.complejo_id = c.complejo_id
                JOIN ASIENTO_PLANTILLA ap ON ap.sala_id = s.sala_id
                WHERE a.funcion_id = f.funcion_id
                  AND a.fila = ap.fila AND a.columna = ap.columna
                  AND f.fecha_funcion >= CURRENT_DATE
                  AND EXISTS (
                      SELECT 1 FROM tmp_plantilla_v3 t
                      WHERE t.complejo_slug = c.slug AND t.numero_sala = s.numero_sala
                  );
            """))

            res_ins_asientos = conn.execute(text("""
                INSERT INTO ASIENTO (asiento_api_id, fila, columna, tipo_asiento, area_category_code, estado, funcion_id)
                SELECT ap.asiento_api_id, ap.fila, ap.columna, ap.tipo_asiento,
                       COALESCE(ap.area_category_code, '0000000001'), 'disponible', f.funcion_id
                FROM FUNCION f
                JOIN SALA s ON f.sala_id = s.sala_id
                JOIN COMPLEJO c ON s.complejo_id = c.complejo_id
                JOIN ASIENTO_PLANTILLA ap ON ap.sala_id = s.sala_id
                WHERE f.fecha_funcion >= CURRENT_DATE
                  AND EXISTS (
                      SELECT 1 FROM tmp_plantilla_v3 t
                      WHERE t.complejo_slug = c.slug AND t.numero_sala = s.numero_sala
                  )
                  AND NOT EXISTS (
                      SELECT 1 FROM ASIENTO a2
                      WHERE a2.funcion_id = f.funcion_id AND a2.fila = ap.fila AND a2.columna = ap.columna
                  );
            """))

            conn.execute(text("DROP TABLE IF EXISTS tmp_plantilla_v3;"))

        print(f"  [BD] Plantillas reemplazadas: {res_del.rowcount} borradas -> {res_ins.rowcount} insertadas.")
        print(f"  [BD] Funciones futuras sincronizadas: {res_upd_asientos.rowcount} asientos actualizados, {res_ins_asientos.rowcount} nuevos generados.")
    except Exception as e:
        print(f"  [WARN BD] No se pudo aplicar directo en PostgreSQL ({e}).")
        print(f"            Puedes ejecutar manualmente: {SQL_SALIDA}")


def guardar_csv(filas: list, ruta: str, etiqueta: str = "CSV"):
    if not filas:
        return
    with open(ruta, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=list(filas[0].keys()))
        writer.writeheader()
        writer.writerows(filas)
    print(f"  {etiqueta} guardado: {ruta}")


# ===========================================================================
# MAIN
# ===========================================================================

def main():
    print("\n" + "=" * 65)
    print("  EDITH V3: MAPEO ARQUITECTONICO DE BUTACAS"
          + (f" — filtro '{FILTRO_COMPLEJO}'" if FILTRO_COMPLEJO else " — TODOS los complejos"))
    print("  Fuente: cartelera_veracruz_completa.json (Matilde V7)")
    print("=" * 65 + "\n")

    if cffi_requests is None:
        print("Faltan dependencias. Ejecuta: pip install curl_cffi")
        sys.exit(1)

    if not os.path.exists(JSON_ENTRADA):
        print(f"[ERROR] No se encontro el JSON de entrada:\n  {JSON_ENTRADA}")
        print("  Corre primero Matilde V7 para generarlo.")
        return

    salas = cargar_salas_desde_json(JSON_ENTRADA)
    if not salas:
        print("[ERROR] No se encontraron salas validas en el JSON.")
        return

    print("\n" + "=" * 65)
    print(f"  Escaneando {len(salas)} salas unicas")
    print("=" * 65)

    api_key           = APIKEY_ESTATICA
    llave_renovada    = False
    todas_las_butacas = []
    salas_sin_datos   = []
    abortar           = False

    for i, sala in enumerate(salas, 1):
        if abortar:
            salas_sin_datos.append(f"{sala['complejo_nombre']} - Sala {sala['sala_numero']} (no escaneada)")
            continue

        nombre, sala_numero = sala["complejo_nombre"], sala["sala_numero"]
        print(f"  [{i:>3}/{len(salas)}] {nombre} - Sala {sala_numero}  ({len(sala['sesiones'])} sesiones candidatas)")

        butacas_sala = None
        for ses in sala["sesiones"]:
            estado, areas = consultar_asientos(ses["session_id"], ses["cinema_vista_id"],
                                               ses["experiencia"], api_key)

            if estado == LLAVE_INVALIDA:
                if llave_renovada:
                    print("  [ERROR FATAL] La llave sigue invalida tras renovarla. Se detiene el escaneo.")
                    abortar = True
                    break
                print("  Llave invalida. Renovando via Playwright (una sola vez)...")
                llave_renovada = True
                nueva = obtener_llave_dinamica()
                if not nueva:
                    print("  [ERROR FATAL] No se pudo obtener una llave nueva. Se detiene el escaneo.")
                    abortar = True
                    break
                api_key = nueva
                estado, areas = consultar_asientos(ses["session_id"], ses["cinema_vista_id"],
                                                   ses["experiencia"], api_key)
                if estado == LLAVE_INVALIDA:
                    print("  [ERROR FATAL] La llave nueva tambien fue rechazada.")
                    abortar = True
                    break

            if estado == OK:
                butacas_sala = parsear_areas(areas, sala["complejo_slug"], sala_numero, ses["session_id"])
                if butacas_sala:
                    break
            print(f"    [~] Sesion {ses['session_id']} sin datos ({estado}), probando otra...")
            time.sleep(random.uniform(PAUSA_MIN, PAUSA_MAX))

        if butacas_sala:
            todas_las_butacas.extend(butacas_sala)
            filas = len({(b["area_numero"], b["fila"]) for b in butacas_sala})
            tipos = Counter(b["tipo_asiento"] for b in butacas_sala)
            print(f"    [+] {len(butacas_sala)} butacas en {filas} filas  "
                  f"({', '.join(f'{t}: {n}' for t, n in tipos.most_common())})")
        elif not abortar:
            print("    [!] Sin datos para esta sala")
            salas_sin_datos.append(f"{nombre} - Sala {sala_numero}")

        time.sleep(random.uniform(PAUSA_MIN, PAUSA_MAX))

    # Exportar
    print("\n" + "=" * 65)

    if todas_las_butacas:
        unicas, duplicadas = separar_duplicados(todas_las_butacas)
        validas, rechazadas = validar_para_bd(unicas)

        # Mismas columnas y orden que el catalogo de EDITH V2
        guardar_csv([{c: b[c] for c in COLUMNAS_CSV_V2} for b in validas], CSV_SALIDA, "CSV")
        guardar_csv(todas_las_butacas, CSV_DETALLE, "CSV detalle")
        guardar_csv(resumir_filas(todas_las_butacas), CSV_FILAS, "CSV filas")
        guardar_sql(validas, SQL_SALIDA)
        aplicar_bd(validas)

        if duplicadas:
            guardar_csv(duplicadas, CSV_DUPLICADOS, "CSV duplicados")
            print(f"\n  [ATENCION] {len(duplicadas)} butacas comparten sala+fila+columna con otra.")
            print(f"             No se incluyeron en el SQL; revisa {os.path.basename(CSV_DUPLICADOS)}.")

        if rechazadas:
            guardar_csv(rechazadas, CSV_RECHAZADAS, "CSV rechazadas")
            print(f"\n  [ATENCION] {len(rechazadas)} butacas no cumplen el esquema de la BD.")
            for motivo, n in Counter(r["motivo_rechazo"] for r in rechazadas).most_common(5):
                print(f"             {n} x {motivo}")

        salas_ok = len({(b["complejo_slug"], b["sala_numero"]) for b in validas})
        print(f"\n  [EXITO] {len(validas)} butacas en el SQL, {salas_ok}/{len(salas)} salas.")
        print("  Tipos (BD): " + ", ".join(
            f"{t}={n}" for t, n in Counter(b["tipo_asiento"] for b in validas).most_common()))
        print("  Tipos (detalle CSV): " + ", ".join(
            f"{t}={n}" for t, n in Counter(b["tipo_detalle"] for b in validas).most_common()))
    else:
        print("  [ERROR] No se mapeo ninguna butaca.")

    if salas_sin_datos:
        print(f"\n  Salas sin datos ({len(salas_sin_datos)}):")
        for s in salas_sin_datos:
            print(f"    - {s}")

    print("=" * 65 + "\n")


if __name__ == "__main__":
    main()
