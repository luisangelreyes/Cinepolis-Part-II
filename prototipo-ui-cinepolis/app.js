// ==========================================================================
// PROTOTIPO CINÉPOLIS — UI LIMPIA TIPO CINEMEX × BRAND BOOK (#142B74 / #879FF1)
// Intenta cargar cartelera en vivo desde http://localhost:8000 si está activo;
// si no, muestra inmediatamente tus pósters reales de Veracruz.
// ==========================================================================

const FALLBACK_MOVIES = [
  {
    id: 1,
    titulo: "La Nueva Focker",
    clasificacion: "B",
    duracion: "106 min",
    genero: "COMEDIA",
    estreno: true,
    preventa: false,
    imax: false,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaNuevaFocker/Es/720x1022_copia_2__7.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaNuevaFocker/Es/6ad10b1a0b4c3-FOCKERINLAW_ITR-D_LAS_SUB_W8_1366x770.mp4",
    sinopsis: "Ben Stiller y Robert De Niro regresan junto a Ariana Grande en un nuevo capítulo de comedia familiar."
  },
  {
    id: 2,
    titulo: "Hechizo: Bienvenidos a Hexe",
    clasificacion: "A",
    duracion: "109 min",
    genero: "ANIMACIÓN, FANTASÍA",
    estreno: true,
    preventa: false,
    imax: false,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/HechizoBienvenidosaHexe/Es/720x1022_29.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/HechizoBienvenidosaHexe/Es/6ae38274d306b-hechizo-bienvenidos-a-hexe.mp4",
    sinopsis: "Billie Doe descubre habilidades mágicas secretas que la llevan a un reino mágico llamado Hexe junto a su madre."
  },
  {
    id: 3,
    titulo: "El Diablo Sabe Tu Nombre",
    clasificacion: "B15",
    duracion: "98 min",
    genero: "TERROR",
    estreno: true,
    preventa: false,
    imax: false,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElDiabloSabeTuNombre/Es/DSTN_DESKTOP_Po_ster_720x1022px_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElDiabloSabeTuNombre/Es/6af8cf02aa5c9-El_Diablo_Sabe_Tu_Nombre.mp4",
    sinopsis: "Un año después de un incendio en un hospicio, una pareja de documentalistas descubre una verdad aterradora."
  },
  {
    id: 4,
    titulo: "Puedes Verlo Todo",
    clasificacion: "B15",
    duracion: "175 min",
    genero: "DOCUMENTAL",
    estreno: true,
    preventa: false,
    imax: false,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/PuedesVerloTodo/Es/TSR_720x1022_4.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/PuedesVerloTodo/Es/6aee11986eb28-L1_YouCanSeeEverything_ITR-A_ComingSoon_16x9_LAS-MX_SUB_H264_1080p_1.mp4",
    sinopsis: "Treinta y cuatro días antes de ingresar en prisión, un equipo de rodaje documenta cada movimiento de Elizabeth Holmes."
  },
  {
    id: 5,
    titulo: "Me Encontraste",
    clasificacion: "B",
    duracion: "99 min",
    genero: "COMEDIA, ROMANCE",
    estreno: true,
    preventa: false,
    imax: false,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/MeEncontraste/Es/413_Me_encontraste_Poster_720x1022_2.jpg",
    sinopsis: "Elsa, doctora con el don de hablar con los muertos, conoce a Oscar y descubre que algunas historias nunca mueren."
  },
  {
    id: 6,
    titulo: "Doce Lunas",
    clasificacion: "C",
    duracion: "97 min",
    genero: "DRAMA",
    estreno: true,
    preventa: false,
    imax: false,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/DoceLunas/Es/Po_ster_720x1022px__6.jpg",
    sinopsis: "Sofía, una arquitecta en la Ciudad de México, emprende un viaje íntimo de autodescubrimiento y fortaleza."
  },
  {
    id: 7,
    titulo: "Los Juegos Del Hambre: Amanecer En La Cosecha",
    clasificacion: "B",
    duracion: "158 min",
    genero: "ACCIÓN, AVENTURA",
    estreno: false,
    preventa: true,
    imax: true,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LosJuegosDelHambreAmanecerEnLaCosecha/Es/720X1022_5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LosJuegosDelHambreAmanecerEnLaCosecha/Es/6a1f2ae3b8e0c-los-juegos-hambre.mp4",
    sinopsis: "24 años antes de Los Juegos del Hambre originales, inicia la mañana de la cosecha de los 50º Juegos."
  },
  {
    id: 8,
    titulo: "Ebenezer: Los Fantasmas De Navidad",
    clasificacion: "B",
    duracion: "116 min",
    genero: "DRAMA, FANTASÍA",
    estreno: false,
    preventa: false,
    imax: false,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/EbenezerElFantasmaDeNavidad/Es/720X1022_5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/EbenezerElFantasmaDeNavidad/Es/6acfddfd937f2-EBENEZER_ITR-E_LAS_SUB_W8_1366x770.mp4",
    sinopsis: "Johnny Depp interpreta a Ebenezer Scrooge bajo la dirección de Ti West."
  },
  {
    id: 9,
    titulo: "La Venganza Del Charro Negro",
    clasificacion: "A",
    duracion: "85 min",
    genero: "ANIMACIÓN",
    estreno: false,
    preventa: false,
    imax: false,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaVenganzaDelCharroNegro/Es/720x1022_copia_5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaVenganzaDelCharroNegro/Es/6aa88358db4b3-la-vengaza-del-charro-negro.mp4",
    sinopsis: "El temible Charro Negro regresa para cobrar una deuda pendiente con Leo San Juan."
  },
  {
    id: 10,
    titulo: "Yo Soy Rocky",
    clasificacion: "A",
    duracion: "128 min",
    genero: "DRAMA, BIOPIC",
    estreno: false,
    preventa: false,
    imax: false,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/YoSoyRocky/Es/Poster_720x1022_IPR_3.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/YoSoyRocky/Es/6ac57f8eadd42-yo-soy-rocky.mp4",
    sinopsis: "La historia detrás del icónico boxeador que conquistó el cine mundial."
  },
  {
    id: 11,
    titulo: "El Gato Con Sombrero",
    clasificacion: "A",
    duracion: "115 min",
    genero: "ANIMACIÓN, COMEDIA",
    estreno: false,
    preventa: false,
    imax: false,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElGatoConSombrero/Es/P_720X1022_5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElGatoConSombrero/Es/6adbac5a8e133-el-gato-con-sombrero.mp4",
    sinopsis: "El clásico de Dr. Seuss llega en una nueva aventura animada llena de caos y magia."
  },
  {
    id: 12,
    titulo: "El Bosque Salvaje: Wildwood",
    clasificacion: "B",
    duracion: "132 min",
    genero: "ANIMACIÓN",
    estreno: false,
    preventa: false,
    imax: false,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElBosqueSalvajeWildwood/Es/Wildwood_720x1022_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElBosqueSalvajeWildwood/Es/6ab4000547426-wildwood.mp4",
    sinopsis: "Prue inicia una misión de rescate hacia el bosque prohibido de Wildwood para salvar a su hermano."
  },
  {
    id: 13,
    titulo: "Godzilla Minus Zero",
    clasificacion: "B",
    duracion: "135 min",
    genero: "CIENCIA FICCIÓN",
    estreno: false,
    preventa: false,
    imax: true,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/GodzillaMinusZero/Es/Poster_720x1022_Godzilla_5ago1_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/GodzillaMinusZero/Es/6a7ccff3283f2-godzilla-minus-zero.mp4",
    sinopsis: "En 1949, dos años después de Godzilla Minus One, una nueva catástrofe amenaza a Japón. Filmada para IMAX."
  },
  {
    id: 14,
    titulo: "Duna: Parte Tres",
    clasificacion: "B",
    duracion: "168 min",
    genero: "CIENCIA FICCIÓN",
    estreno: false,
    preventa: true,
    imax: true,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/DunaParte3/Es/720X1022_1__2.jpg",
    sinopsis: "El cierre épico de la trilogía de Denis Villeneuve sobre el imperio de Paul Atreides."
  },
  {
    id: 15,
    titulo: "Avengers: Doomsday",
    clasificacion: "B",
    duracion: "165 min",
    genero: "ACCIÓN, CIENCIA FICCIÓN",
    estreno: false,
    preventa: true,
    imax: true,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/AvengersDoomsday/Es/19_Poster_720x1022px_2_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/AvengersDoomsday/Es/6afcbcc7d6711-apple-pie-AvengersDoomsd_TLRN_SUB_TD_LAS_1920x1080_video.mp4",
    sinopsis: "Los héroes más poderosos enfrentan una amenaza multiversal sin precedentes."
  }
];

const PREVENTA_MOVIES = [
  {
    id: 201,
    titulo: "Avengers: Doomsday",
    clasificacion: "B",
    duracion: "165 min",
    genero: "ACCIÓN, CIENCIA FICCIÓN",
    preventa: true,
    imax: true,
    badge: "PREVENTA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/AvengersDoomsday/Es/19_Poster_720x1022px_2_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/AvengersDoomsday/Es/6afcbcc7d6711-apple-pie-AvengersDoomsd_TLRN_SUB_TD_LAS_1920x1080_video.mp4",
    sinopsis: "Preventa activa: asegura tus lugares para el evento cinematográfico multiversal más esperado del año."
  },
  {
    id: 202,
    titulo: "Avengers: Doomsday Infinity Vision",
    clasificacion: "B",
    duracion: "165 min",
    genero: "EXPERIENCIA ESPECIAL",
    preventa: true,
    imax: true,
    badge: "INFINITY VISION",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/AvengersDoomsdayInfinityVision/Es/19_Poster_720x1022px__5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/MenuTematicoAvengersDoomsday/Es/6b047e499e601-apple-pie-AvengersDoomsd_TLRN_SUB_TD_LAS_1920x1080_video_1.mp4",
    sinopsis: "Formato exclusivo Infinity Vision con encuadre expandido y mezcla inmersiva en salas seleccionadas."
  },
  {
    id: 203,
    titulo: "Duna: Parte Tres",
    clasificacion: "B",
    duracion: "168 min",
    genero: "CIENCIA FICCIÓN, AVENTURA",
    preventa: true,
    imax: true,
    badge: "PREVENTA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/DunaParte3/Es/720X1022_1__2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ReDunaParteUno/Es/6b088018b5833-REDUNA_PARTE1_1.mp4",
    sinopsis: "El cierre épico de la trilogía de Denis Villeneuve sobre el destino de Paul Atreides y Arrakis."
  },
  {
    id: 204,
    titulo: "Spider-Man: Un Nuevo (Nuevo) Día",
    clasificacion: "B",
    duracion: "145 min",
    genero: "ACCIÓN, AVENTURA",
    preventa: true,
    imax: true,
    badge: "PREVENTA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/SpiderManUnNuevoNuevoDia/Es/SMBND_EXT_720x1022_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/SpiderManUnNuevoDia/Es/6a19e4cd4cc01-spider-man-brand-new-day.mp4",
    sinopsis: "Peter Parker inicia una nueva etapa en Nueva York enfrentando enemigos nunca antes vistos."
  },
  {
    id: 205,
    titulo: "BTS WORLD TOUR 'ARIRANG' IN JAKARTA: EN VIVO",
    clasificacion: "A",
    duracion: "180 min",
    genero: "CONCIERTO · LIVE VIEWING",
    preventa: true,
    imax: false,
    badge: "IDIOMA ORIGINAL",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/BTSWORLDTOURARIRANGINJAKARTAENVIVO/Es/720x1022px_Poster_WEB_Desktop_5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/BTSWORLDTOURARIRANGINJAKARTAENVIVO/Es/6b0de4cccc3b9-BTS_Kaohsiung__Jakarta_Trailer_1080_1350_24fps_SPANISH.mp4",
    sinopsis: "Transmisión exclusiva en cines del concierto mundial Arirang directo desde Yakarta en idioma original."
  },
  {
    id: 206,
    titulo: "BTS WORLD TOUR 'ARIRANG' IN KAOHSIUNG: LIVE",
    clasificacion: "A",
    duracion: "180 min",
    genero: "EN VIVO · CONCIERTO",
    preventa: true,
    imax: false,
    badge: "PREVENTA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/BTSWORLDTOURARIRANGKAOHSIUNG/Es/720x1022_27.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/BTSWORLDTOURARIRANGINJAKARTAENVIVO/Es/6b0de4cccc3b9-BTS_Kaohsiung__Jakarta_Trailer_1080_1350_24fps_SPANISH.mp4",
    sinopsis: "Vive en pantalla gigante la energía del tour mundial Arirang desde Kaohsiung."
  },
  {
    id: 207,
    titulo: "NMIXX 1ST WORLD TOUR: ZERO FRONTIER",
    clasificacion: "A",
    duracion: "160 min",
    genero: "CONCIERTO · K-POP",
    preventa: true,
    imax: false,
    badge: "IDIOMA ORIGINAL",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/NMIXX1STWORLDTOUREPISODE1ZEROFRONTIERFINALEININCHEONLIVEVIEWING/Es/Poster_WEB_Desktop_720x1022px_2.jpg",
    sinopsis: "Gran final en Incheon de la primera gira mundial de NMIXX proyectada en exclusiva en salas Cinépolis."
  },
  {
    id: 208,
    titulo: "Yorushika: Plagiarism en Concierto",
    clasificacion: "A",
    duracion: "135 min",
    genero: "CONCIERTO",
    preventa: true,
    imax: false,
    badge: "PREVENTA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/YorushikaPlagiarismenConciertoSPSub/Es/720X1022_2__1.jpg",
    sinopsis: "Proyección especial subtitulada del aclamado concierto conceptual Plagiarism de Yorushika."
  }
];

const PROXIMOS_MOVIES = [
  {
    id: 301,
    titulo: "Clayface",
    clasificacion: "C",
    duracion: "108 min",
    genero: "TERROR, THRILLER",
    fechaEstreno: "08 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/Clayface/Es/P_720X1022_5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/Clayface/Es/6abd9302c9bb2-clayface.mp4",
    sinopsis: "Una historia oscura de horror corporal dentro del universo de Gotham sobre la tragedia de Matt Hagen."
  },
  {
    id: 302,
    titulo: "Resident Evil: Noche Cero",
    clasificacion: "B15",
    duracion: "94 min",
    genero: "TERROR, ACCIÓN",
    fechaEstreno: "10 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ResidentEvilNocheCero/Es/RE_720x1022_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ResidentEvilNocheCero/Es/6a7cfa8bd1eab-RESIDENTEVIL.mp4",
    sinopsis: "Regreso al horror de supervivencia puro en las montañas Arklay durante el inicio del brote viral."
  },
  {
    id: 303,
    titulo: "Street Fighter",
    clasificacion: "B",
    duracion: "119 min",
    genero: "ACCIÓN, ARTES MARCIALES",
    fechaEstreno: "10 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/StreetFighter/Es/sf_desktop_poster_720x1022_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/StreetFighter/Es/6a870c70166c5-street-fighter.mp4",
    sinopsis: "Los guerreros más legendarios del mundo son convocados al torneo definitivo contra M. Bison."
  },
  {
    id: 304,
    titulo: "Noche Sin Paz 2",
    clasificacion: "C",
    duracion: "110 min",
    genero: "ACCIÓN, COMEDIA NEGRA",
    fechaEstreno: "10 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/NocheSinPaz/Es/20_Po_ster_720x1022px__2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/NocheSinPaz/Es/6adbae5733732-noche-sin-paz-2.mp4",
    sinopsis: "David Harbour regresa como un Santa Claus implacable en una nueva Nochebuena llena de adrenalina."
  },
  {
    id: 305,
    titulo: "Streaming Paranormal",
    clasificacion: "B",
    duracion: "92 min",
    genero: "TERROR",
    fechaEstreno: "10 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/StreamingParanormal/Es/19_Poster_720x1022px__8.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/StreamingParanormal/Es/6b00853489988-25_STREAMING_PARANORMAL_TRL_20_DUB_18112026.mp4",
    sinopsis: "Una transmisión en vivo nocturna se sale de control cuando una entidad real responde frente a miles de espectadores."
  },
  {
    id: 306,
    titulo: "Verity: La Sombra De Un Engaño",
    clasificacion: "B15",
    duracion: "117 min",
    genero: "SUSPENSO, THRILLER",
    fechaEstreno: "10 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/VerityLaSombraDeUnEngano/Es/VRTY_2026_Desktop_Cinepolis_Poster_720x1022_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/VerityLaSombraDeUnEngano/Es/6a91ece8785e6-verity.mp4",
    sinopsis: "Una escritora contratada para terminar las novelas de una autora famosa descubre un manuscrito escalofriante."
  },
  {
    id: 307,
    titulo: "Hechizo De Amor: La Magia Continúa",
    clasificacion: "B",
    duracion: "130 min",
    genero: "ROMANCE, FANTASÍA",
    fechaEstreno: "17 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/HechizoDeAmorLaMagiaContinua/Es/P_720X1022_5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/HechizoDeAmorLaMagiaContinua/Es/6a7cd7c92d1e8-Practical-magic.mp4",
    sinopsis: "Las hermanas Owens regresan para desatar un nuevo conjuro familiar que pondrá a prueba su linaje."
  },
  {
    id: 308,
    titulo: "Cómo Robar Un Banco",
    clasificacion: "B15",
    duracion: "121 min",
    genero: "THRILLER, ACCIÓN",
    fechaEstreno: "17 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ComoRobarUnBanco/Es/HTRB_720x1022_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ComoRobarUnBanco/Es/6adbace2c81ad-como-robar-un-banco.mp4",
    sinopsis: "Un golpe milimétrico se convierte en una carrera contrarreloj por toda la ciudad."
  }
];

const SNACKS = [
  { id: 1, nombre: "Combo Pareja", desc: "Palomitas grandes mantequilla + 2 refrescos grandes", precio: 265 },
  { id: 2, nombre: "Combo Nachos", desc: "Palomitas medianas + nachos con queso + 2 refrescos", precio: 295 },
  { id: 3, nombre: "Palomitas Grandes Mantequilla", desc: "Recién hechas", precio: 115 },
  { id: 4, nombre: "ICEE Grande", desc: "Cereza / Mora Azul", precio: 89 }
];

const DEFAULT_SHOWTIMES = [
  { id: 101, hora: "15:20", formato: "Tradicional 2D", idioma: "DOB", sala: "Sala 3", precio: 85 },
  { id: 102, hora: "18:10", formato: "Tradicional 2D", idioma: "SUB", sala: "Sala 3", precio: 85 },
  { id: 103, hora: "20:45", formato: "IMAX", idioma: "SUB", sala: "Sala 1 · IMAX", precio: 145 },
  { id: 104, hora: "22:00", formato: "VIP", idioma: "SUB", sala: "Sala VIP 2", precio: 195 }
];

const HERO_SLIDES = [
  {
    titulo: "La Nueva Focker",
    tag: "DESTACADA DE LA SEMANA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaNuevaFocker/Es/720x1022_copia_2__7.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaNuevaFocker/Es/LaNuevaFocker_1440x900_copia_2_.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaNuevaFocker/Es/6ad10b1a0b4c3-FOCKERINLAW_ITR-D_LAS_SUB_W8_1366x770.mp4"
  },
  {
    titulo: "Los Juegos Del Hambre: Amanecer En La Cosecha",
    tag: "PREVENTA DESTACADA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LosJuegosDelHambreAmanecerEnLaCosecha/Es/720X1022_5.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LosJuegosDelHambreAmanecerEnLaCosecha/Es/1440x900_57.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LosJuegosDelHambreAmanecerEnLaCosecha/Es/6a1f2ae3b8e0c-los-juegos-hambre.mp4"
  },
  {
    titulo: "Ebenezer: Los Fantasmas De Navidad",
    tag: "ESTRENO EN SALAS",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/EbenezerElFantasmaDeNavidad/Es/720X1022_5.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/EbenezerElFantasmaDeNavidad/Es/1440X900_13.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/EbenezerElFantasmaDeNavidad/Es/6acfddfd937f2-EBENEZER_ITR-E_LAS_SUB_W8_1366x770.mp4"
  },
  {
    titulo: "Hechizo: Bienvenidos a Hexe",
    tag: "FAMILIAR · ESTRENO",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/HechizoBienvenidosaHexe/Es/720x1022_29.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/HechizoBienvenidosaHexe/Es/1440x900_71.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/HechizoBienvenidosaHexe/Es/6ae38274d306b-hechizo-bienvenidos-a-hexe.mp4"
  },
  {
    titulo: "El Diablo Sabe Tu Nombre",
    tag: "TERROR · SOLO EN CINES",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElDiabloSabeTuNombre/Es/DSTN_DESKTOP_Po_ster_720x1022px_2.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElDiabloSabeTuNombre/Es/DSTN_DESKTOP_Header_flujo_de_compra_1440x900px_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElDiabloSabeTuNombre/Es/6af8cf02aa5c9-El_Diablo_Sabe_Tu_Nombre.mp4"
  },
  {
    titulo: "Puedes Verlo Todo",
    tag: "SELECCIÓN ESPECIAL",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/PuedesVerloTodo/Es/TSR_720x1022_4.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/PuedesVerloTodo/Es/YCSE_1440x900_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/PuedesVerloTodo/Es/6aee11986eb28-L1_YouCanSeeEverything_ITR-A_ComingSoon_16x9_LAS-MX_SUB_H264_1080p_1.mp4"
  },
  {
    titulo: "Yo Soy Rocky",
    tag: "DRAMA · BIOPIC",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/YoSoyRocky/Es/Poster_720x1022_IPR_3.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/YoSoyRocky/Es/Header_Movie_Details_1440x900_IPR_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/YoSoyRocky/Es/6ac57f8eadd42-yo-soy-rocky.mp4"
  }
];

const COMPLEXES = [
  // Veracruz — Boca del Río
  { slug: "cinepolis-las-americas-veracruz", nombre: "Las Américas Veracruz", ciudad: "Boca del Río", estado: "Veracruz", vip: false, imax: true, seed: 0 },
  { slug: "cinepolis-vip-las-americas-veracruz", nombre: "VIP Las Américas Veracruz", ciudad: "Boca del Río", estado: "Veracruz", vip: true, imax: false, seed: 1 },
  { slug: "cinepolis-el-dorado-veracruz", nombre: "El Dorado Veracruz", ciudad: "Boca del Río", estado: "Veracruz", vip: false, imax: false, seed: 2 },
  { slug: "cinepolis-vip-el-dorado-veracruz", nombre: "VIP El Dorado Veracruz", ciudad: "Boca del Río", estado: "Veracruz", vip: true, imax: false, seed: 3 },
  // Veracruz — Coatzacoalcos
  { slug: "cinepolis-acaya-coatzacoalcos", nombre: "Acaya Coatzacoalcos", ciudad: "Coatzacoalcos", estado: "Veracruz", vip: false, imax: false, seed: 6 },
  { slug: "cinepolis-el-dorado-coatzacoalcos", nombre: "El Dorado Coatzacoalcos", ciudad: "Coatzacoalcos", estado: "Veracruz", vip: false, imax: false, seed: 7 },
  // Veracruz — Veracruz Puerto
  { slug: "cinepolis-portal-veracruz", nombre: "Portal Veracruz", ciudad: "Veracruz", estado: "Veracruz", vip: false, imax: false, seed: 8 },
  { slug: "cinepolis-plaza-del-puerto-veracruz", nombre: "Plaza del Puerto Veracruz", ciudad: "Veracruz", estado: "Veracruz", vip: false, imax: false, seed: 9 },
  // Veracruz — Xalapa
  { slug: "cinepolis-plaza-las-americas-xalapa", nombre: "Plaza Las Américas Xalapa", ciudad: "Xalapa", estado: "Veracruz", vip: false, imax: true, seed: 4 },
  { slug: "cinepolis-vip-las-americas-xalapa", nombre: "VIP Las Américas Xalapa", ciudad: "Xalapa", estado: "Veracruz", vip: true, imax: false, seed: 5 },
  { slug: "cinepolis-plaza-museo-xalapa", nombre: "Plaza Museo Xalapa", ciudad: "Xalapa", estado: "Veracruz", vip: false, imax: false, seed: 10 },
  { slug: "cinepolis-plaza-crystal-xalapa", nombre: "Plaza Crystal Xalapa", ciudad: "Xalapa", estado: "Veracruz", vip: false, imax: false, seed: 11 },
  // Veracruz — Córdoba, Orizaba, Minatitlán, Acayucan, Tuxpan
  { slug: "cinepolis-plaza-shangri-la-cordoba", nombre: "Plaza Shangri-La Córdoba", ciudad: "Córdoba", estado: "Veracruz", vip: false, imax: false, seed: 12 },
  { slug: "cinepolis-plaza-valle-orizaba", nombre: "Plaza Valle Orizaba", ciudad: "Orizaba", estado: "Veracruz", vip: false, imax: false, seed: 13 },
  { slug: "cinepolis-rio-blanco-orizaba", nombre: "Río Blanco Orizaba", ciudad: "Orizaba", estado: "Veracruz", vip: false, imax: false, seed: 14 },
  { slug: "cinepolis-plaza-minatitlan", nombre: "Plaza Minatitlán", ciudad: "Minatitlán", estado: "Veracruz", vip: false, imax: false, seed: 15 },
  { slug: "cinepolis-la-florida-acayucan", nombre: "La Florida Acayucan", ciudad: "Acayucan", estado: "Veracruz", vip: false, imax: false, seed: 16 },
  { slug: "cinepolis-plaza-crystal-tuxpan", nombre: "Plaza Crystal Tuxpan", ciudad: "Tuxpan", estado: "Veracruz", vip: false, imax: false, seed: 17 },
  // Otros estados de referencia nacional
  { slug: "cinepolis-perisur-cdmx", nombre: "Perisur", ciudad: "CDMX Sur", estado: "Ciudad de México", vip: false, imax: true, seed: 18 },
  { slug: "cinepolis-vip-miyana-cdmx", nombre: "VIP Miyana Polanco", ciudad: "CDMX Poniente", estado: "Ciudad de México", vip: true, imax: false, seed: 19 },
  { slug: "cinepolis-andares-guadalajara", nombre: "VIP Andares", ciudad: "Zapopan", estado: "Jalisco", vip: true, imax: false, seed: 20 },
  { slug: "cinepolis-galerias-guadalajara", nombre: "Galerías Guadalajara", ciudad: "Zapopan", estado: "Jalisco", vip: false, imax: true, seed: 21 },
  { slug: "cinepolis-angelopolis-puebla", nombre: "Angelópolis Puebla", ciudad: "Puebla", estado: "Puebla", vip: false, imax: true, seed: 22 },
  { slug: "cinepolis-la-isla-merida", nombre: "VIP La Isla Mérida", ciudad: "Mérida", estado: "Yucatán", vip: true, imax: false, seed: 23 }
];

function buildCinemaDates() {
  const dias = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
  const meses = ["ENE.", "FEB.", "MAR.", "ABR.", "MAY.", "JUN.", "JUL.", "AGO.", "SEP.", "OCT.", "NOV.", "DIC."];
  const base = new Date();
  const out = [];
  for (let i = 0; i < 9; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const dd = String(d.getDate()).padStart(2, "0");
    const iso = d.toISOString().slice(0, 10);
    let label = `${dias[d.getDay()]} ${dd} ${meses[d.getMonth()]}`;
    if (i === 0) label = "HOY";
    else if (i === 1) label = "MAÑANA";
    out.push({ index: i, iso, label });
  }
  return out;
}

const CINEMA_DATES = buildCinemaDates();

const state = {
  movies: [...FALLBACK_MOVIES],
  currentView: "home",
  previousScheduleView: "detail",
  previousDetailOrigin: "home",
  heroIndex: 0,
  filterTab: "cartelera",
  search: "",
  complejo: "cinepolis-las-americas-veracruz",
  cityFilter: "Boca del Río",
  misCinesMode: false,
  zoneModalOpen: false,
  zoneSearch: "",
  expandedState: "Veracruz",
  expandedCity: "Boca del Río",
  favoriteComplexes: new Set(["cinepolis-las-americas-veracruz"]),
  startingSoonOnly: false,
  clubJoined: false,
  selectedDateIndex: 0,
  selectedMovie: FALLBACK_MOVIES[0],
  selectedShowtime: DEFAULT_SHOWTIMES[0],
  selectedSeats: [],
  occupied: new Set(["D5", "D6", "E7", "E8", "F4", "F5"]),
  snackQty: {},
  confirmed: false
};

function getCurrentComplex() {
  return COMPLEXES.find(c => c.slug === state.complejo) || COMPLEXES[0];
}

function syncNavZoneLabel() {
  const cx = getCurrentComplex();
  const lbl = document.getElementById("nav-zone-label");
  if (lbl) lbl.textContent = cx.ciudad;
}

// ==========================================================================
// HERO CAROUSEL CON VIDEO TRAILER DE FONDO + MODAL DE TRAILER
// ==========================================================================
let heroAutoTimer = null;

function renderHero() {
  const slide = HERO_SLIDES[state.heroIndex];
  const video = document.getElementById("hero-video");
  video.poster = slide.banner;
  if (video.getAttribute("src") !== slide.trailer) {
    video.src = slide.trailer;
    video.load();
    video.play().catch(() => {});
  }

  document.getElementById("hero-poster").src = slide.poster;
  document.getElementById("hero-poster").alt = slide.titulo;
  document.getElementById("hero-tag").textContent = slide.tag;
  document.getElementById("hero-title").textContent = slide.titulo;

  const dots = document.getElementById("hero-dots");
  dots.innerHTML = "";
  HERO_SLIDES.forEach((_, idx) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = `hero-dot${idx === state.heroIndex ? " active" : ""}`;
    dot.setAttribute("aria-label", `Ir a destacada ${idx + 1}`);
    dot.addEventListener("click", () => {
      state.heroIndex = idx;
      renderHero();
      restartHeroAuto();
    });
    dots.appendChild(dot);
  });
}

function stepHero(delta) {
  state.heroIndex = (state.heroIndex + delta + HERO_SLIDES.length) % HERO_SLIDES.length;
  renderHero();
  restartHeroAuto();
}

function restartHeroAuto() {
  if (heroAutoTimer) clearInterval(heroAutoTimer);
  heroAutoTimer = setInterval(() => {
    const modalOpen = document.getElementById("trailer-modal").classList.contains("open");
    if (state.currentView === "home" && !modalOpen) {
      state.heroIndex = (state.heroIndex + 1) % HERO_SLIDES.length;
      renderHero();
    }
  }, 9000);
}

document.getElementById("hero-prev").addEventListener("click", () => stepHero(-1));
document.getElementById("hero-next").addEventListener("click", () => stepHero(1));

document.getElementById("hero-buy-btn").addEventListener("click", () => {
  const slide = HERO_SLIDES[state.heroIndex];
  const match = state.movies.find(m => m.titulo.trim().toLowerCase() === slide.titulo.trim().toLowerCase());
  state.selectedMovie = match || {
    id: 900 + state.heroIndex,
    titulo: slide.titulo,
    clasificacion: "B",
    duracion: "120 min",
    genero: "Estreno",
    poster: slide.poster,
    sinopsis: "Selecciona tu horario y butacas disponibles."
  };
  state.previousDetailOrigin = "home";
  renderDetail();
  showView("detail");
});

// Modal de trailer con sonido
const trailerModal = document.getElementById("trailer-modal");
const trailerVideo = document.getElementById("trailer-modal-video");

function openTrailerModalByData(titulo, trailerUrl) {
  if (!trailerUrl) return false;
  document.getElementById("trailer-modal-title").textContent = titulo;
  trailerVideo.src = trailerUrl;
  trailerModal.classList.add("open");
  trailerModal.setAttribute("aria-hidden", "false");
  trailerVideo.play().catch(() => {});
  return true;
}

function openTrailerModal() {
  const slide = HERO_SLIDES[state.heroIndex];
  openTrailerModalByData(slide.titulo, slide.trailer);
}

function closeTrailerModal() {
  trailerVideo.pause();
  trailerVideo.removeAttribute("src");
  trailerModal.classList.remove("open");
  trailerModal.setAttribute("aria-hidden", "true");
}

document.getElementById("hero-trailer-btn").addEventListener("click", openTrailerModal);
document.getElementById("trailer-modal-close").addEventListener("click", closeTrailerModal);
document.getElementById("trailer-modal-close-bg").addEventListener("click", closeTrailerModal);
window.addEventListener("keydown", e => {
  if (e.key === "Escape" && trailerModal.classList.contains("open")) closeTrailerModal();
});

// Accesos rápidos del apartado principal debajo del Hero
document.getElementById("btn-ver-cartelera").addEventListener("click", () => {
  document.getElementById("cartelera-anchor").scrollIntoView({ behavior: "smooth" });
});

function openCinemaBillboard(options = {}) {
  state.filterTab = "";
  state.startingSoonOnly = Boolean(options.soonOnly);
  state.misCinesMode = Boolean(options.misCines);

  if (options.soonOnly) {
    state.selectedDateIndex = 0;
  }

  if (state.misCinesMode) {
    if (state.favoriteComplexes.size === 0) {
      openZoneModal();
      return;
    }
    if (!state.favoriteComplexes.has(state.complejo)) {
      const firstFav = Array.from(state.favoriteComplexes)[0];
      state.complejo = firstFav;
      tryLoadLiveCartelera(firstFav);
    }
  } else {
    state.cityFilter = getCurrentComplex().ciudad;
  }

  syncNavZoneLabel();
  updateNavActive();
  renderCinemaView();
  showView("cinema");
}

document.getElementById("btn-home-por-cine").addEventListener("click", () => openCinemaBillboard());
document.getElementById("btn-qa-mis-cines").addEventListener("click", () => openCinemaBillboard({ misCines: true }));
document.getElementById("btn-qa-por-comenzar").addEventListener("click", () => openCinemaBillboard({ soonOnly: true }));
document.getElementById("btn-qa-club").addEventListener("click", () => {
  const cineInput = document.getElementById("c-cine");
  if (cineInput) cineInput.value = `Cinépolis ${getCurrentComplex().nombre}`;
  showView("club");
});

// Navbar transparente sobre Hero → Blanca al hacer scroll o en subvistas
function updateNavbarStyle() {
  const nav = document.getElementById("navbar");
  const overHero = state.currentView === "home" && window.scrollY < 420;
  nav.classList.toggle("navbar-over-hero", overHero);
}

window.addEventListener("scroll", updateNavbarStyle, { passive: true });

// ==========================================================================
// CONEXIÓN OPCIONAL AL BACKEND REAL (http://localhost:8000)
// ==========================================================================
async function tryLoadLiveCartelera(slug) {
  const badge = document.getElementById("api-status-badge");
  try {
    const res = await fetch(`http://localhost:8000/api/cartelera/${slug}`, { signal: AbortSignal.timeout(2000) });
    if (!res.ok) throw new Error("API offline");
    const data = await res.json();
    if (data.peliculas && data.peliculas.length > 0) {
      state.movies = data.peliculas.map((p, idx) => ({
        id: p.pelicula_id,
        titulo: p.titulo,
        clasificacion: p.clasificacion || "B",
        duracion: `${p.duracion_min || 120} min`,
        genero: p.categoria || "Cartelera",
        estreno: idx < 6,
        preventa: (p.categoria || "").toLowerCase().includes("preventa"),
        imax: (p.funciones || []).some(f => (f.formato || "").toUpperCase().includes("IMAX")),
        poster: p.poster_url || FALLBACK_MOVIES[idx % FALLBACK_MOVIES.length].poster,
        trailer: p.trailer_url || FALLBACK_MOVIES[idx % FALLBACK_MOVIES.length].trailer || "",
        sinopsis: p.sinopsis || "Consulta los horarios disponibles para este complejo.",
        funciones: (p.funciones || []).map(f => ({
          id: f.funcion_id,
          hora: (f.hora_inicio || "").slice(0, 5),
          formato: f.formato || "2D",
          idioma: f.idioma || "ESP",
          sala: f.sala || "Sala",
          precio: (f.tipo_sala || "").toUpperCase().includes("VIP") ? 195 : 85
        }))
      }));
      badge.textContent = `En vivo desde API · ${state.movies.length} películas`;
      renderHome();
      if (state.currentView === "cinema") renderCinemaView();
      return;
    }
  } catch {
    state.movies = [...FALLBACK_MOVIES];
    badge.textContent = "Catálogo Veracruz";
    renderHome();
    if (state.currentView === "cinema") renderCinemaView();
  }
}

// ==========================================================================
// NAVEGACIÓN ENTRE VISTAS
// ==========================================================================
function showView(id) {
  state.currentView = id;
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(`view-${id}`).classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
  updateNavbarStyle();
}

document.getElementById("nav-logo").addEventListener("click", e => {
  e.preventDefault();
  state.filterTab = "cartelera";
  updateNavActive();
  showView("home");
  renderHome();
});

document.querySelectorAll(".nav-link").forEach(btn => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab;
    state.filterTab = tab;
    updateNavActive();
    if (tab === "dulceria") {
      renderDulceria();
      showView("dulceria");
    } else if (tab === "por-cine") {
      state.startingSoonOnly = false;
      renderCinemaView();
      showView("cinema");
    } else if (tab === "preventas") {
      showView("home");
      renderHome();
      setTimeout(() => {
        const sec = document.getElementById("section-preventa");
        if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    } else {
      showView("home");
      renderHome();
    }
  });
});

function updateNavActive() {
  document.querySelectorAll(".nav-link").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === state.filterTab);
  });
}

// Búsqueda expandible
const searchWrap = document.getElementById("search-wrap");
const searchInput = document.getElementById("search-input");
document.getElementById("btn-search-toggle").addEventListener("click", () => {
  searchWrap.classList.toggle("open");
  if (searchWrap.classList.contains("open")) searchInput.focus();
});
searchInput.addEventListener("input", () => {
  state.search = searchInput.value.trim().toLowerCase();
  if (state.currentView === "cinema") {
    renderCinemaView();
  } else {
    showView("home");
    renderHome();
  }
});

// ==========================================================================
// MODAL SELECCIONAR ZONA / CINE (ESTADOS → CIUDADES → CINES + MIS CINES)
// ==========================================================================
const zoneModal = document.getElementById("zone-modal");
const zoneSearchInput = document.getElementById("zone-search-input");
const zoneSearchClear = document.getElementById("zone-search-clear");

function getZoneHierarchy(filterText = "") {
  const q = filterText.trim().toLowerCase();
  const stateMap = new Map();

  COMPLEXES.forEach(cx => {
    const matches =
      !q ||
      cx.estado.toLowerCase().includes(q) ||
      cx.ciudad.toLowerCase().includes(q) ||
      cx.nombre.toLowerCase().includes(q);
    if (!matches) return;

    if (!stateMap.has(cx.estado)) {
      stateMap.set(cx.estado, new Map());
    }
    const cityMap = stateMap.get(cx.estado);
    if (!cityMap.has(cx.ciudad)) {
      cityMap.set(cx.ciudad, []);
    }
    cityMap.get(cx.ciudad).push(cx);
  });

  return Array.from(stateMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0], "es"))
    .map(([estado, cityMap]) => ({
      estado,
      ciudades: Array.from(cityMap.entries())
        .sort((a, b) => a[0].localeCompare(b[0], "es"))
        .map(([ciudad, cines]) => ({ ciudad, cines }))
    }));
}

function openZoneModal() {
  const cx = getCurrentComplex();
  state.expandedState = cx.estado;
  state.expandedCity = cx.ciudad;
  state.zoneSearch = "";
  zoneSearchInput.value = "";
  zoneSearchClear.hidden = true;
  renderZoneTree();
  zoneModal.classList.add("open");
  zoneModal.setAttribute("aria-hidden", "false");
  setTimeout(() => zoneSearchInput.focus(), 60);
}

function closeZoneModal() {
  zoneModal.classList.remove("open");
  zoneModal.setAttribute("aria-hidden", "true");
}

function renderZoneTree() {
  const treeEl = document.getElementById("zone-tree");
  treeEl.innerHTML = "";
  const q = state.zoneSearch.trim();
  const hierarchy = getZoneHierarchy(q);

  if (hierarchy.length === 0) {
    treeEl.innerHTML = `<div style="padding: 24px 6px; color: var(--cp-muted); font-size: 14px;">No se encontraron ciudades ni cines para "${q}".</div>`;
    return;
  }

  hierarchy.forEach(stGroup => {
    const isStateOpen = Boolean(q) || state.expandedState === stGroup.estado;
    const stateBlock = document.createElement("div");
    stateBlock.className = "zone-state-block";

    const stateBtn = document.createElement("button");
    stateBtn.type = "button";
    stateBtn.className = `zone-state-btn${isStateOpen ? " expanded" : ""}`;
    stateBtn.setAttribute("aria-expanded", String(isStateOpen));
    stateBtn.innerHTML = `
      <span>${stGroup.estado}</span>
      <svg class="zone-chevron" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <path d="M6 9l6 6 6-6"/>
      </svg>
    `;
    stateBtn.addEventListener("click", () => {
      state.expandedState = isStateOpen && !q ? "" : stGroup.estado;
      renderZoneTree();
    });
    stateBlock.appendChild(stateBtn);

    if (isStateOpen) {
      const citiesWrap = document.createElement("div");
      citiesWrap.className = "zone-cities-list";

      stGroup.ciudades.forEach(cityGroup => {
        const isCityOpen = Boolean(q) || state.expandedCity === cityGroup.ciudad;

        const cityBtn = document.createElement("button");
        cityBtn.type = "button";
        cityBtn.className = `zone-city-btn${isCityOpen ? " expanded" : ""}`;
        cityBtn.setAttribute("aria-expanded", String(isCityOpen));
        cityBtn.innerHTML = `
          <span>${cityGroup.ciudad}</span>
          <svg class="zone-chevron" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M6 9l6 6 6-6"/>
          </svg>
        `;
        cityBtn.addEventListener("click", () => {
          if (isCityOpen && !q) {
            state.expandedCity = "";
          } else {
            state.expandedCity = cityGroup.ciudad;
            // Al seleccionar una ciudad, actualizamos la ciudad activa a sus cines
            state.misCinesMode = false;
            state.cityFilter = cityGroup.ciudad;
            const firstCine = cityGroup.cines[0];
            if (firstCine && getCurrentComplex().ciudad !== cityGroup.ciudad) {
              state.complejo = firstCine.slug;
              syncNavZoneLabel();
              tryLoadLiveCartelera(firstCine.slug);
            }
          }
          renderZoneTree();
        });
        citiesWrap.appendChild(cityBtn);

        if (isCityOpen) {
          const cinemasWrap = document.createElement("div");
          cinemasWrap.className = "zone-cinemas-list";

          cityGroup.cines.forEach(cx => {
            const isFav = state.favoriteComplexes.has(cx.slug);
            const item = document.createElement("div");
            item.className = "zone-cinema-item";

            const favBtn = document.createElement("button");
            favBtn.type = "button";
            favBtn.className = `zone-fav-heart${isFav ? " active" : ""}`;
            favBtn.title = isFav ? "Quitar de Mis cines" : "Agregar a Mis cines";
            favBtn.setAttribute("aria-label", `${isFav ? "Quitar" : "Agregar"} ${cx.nombre} en Mis cines`);
            favBtn.setAttribute("aria-pressed", String(isFav));
            favBtn.innerHTML = `
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            `;
            favBtn.addEventListener("click", e => {
              e.stopPropagation();
              if (state.favoriteComplexes.has(cx.slug)) {
                state.favoriteComplexes.delete(cx.slug);
              } else {
                state.favoriteComplexes.add(cx.slug);
              }
              renderZoneTree();
              if (state.currentView === "cinema") renderCinemaView();
            });

            const selectCineBtn = document.createElement("button");
            selectCineBtn.type = "button";
            selectCineBtn.className = `zone-cinema-select-btn${cx.slug === state.complejo ? " current" : ""}`;
            selectCineBtn.textContent = cx.nombre;
            selectCineBtn.addEventListener("click", () => {
              state.complejo = cx.slug;
              state.cityFilter = cx.ciudad;
              state.misCinesMode = false;
              syncNavZoneLabel();
              tryLoadLiveCartelera(cx.slug);
              closeZoneModal();
              state.filterTab = "";
              updateNavActive();
              renderCinemaView();
              showView("cinema");
            });

            item.appendChild(favBtn);
            item.appendChild(selectCineBtn);
            cinemasWrap.appendChild(item);
          });

          citiesWrap.appendChild(cinemasWrap);
        }
      });

      stateBlock.appendChild(citiesWrap);
    }

    treeEl.appendChild(stateBlock);
  });
}

document.getElementById("btn-open-zone-modal").addEventListener("click", openZoneModal);
document.getElementById("zone-modal-close").addEventListener("click", closeZoneModal);
document.getElementById("zone-modal-close-bg").addEventListener("click", closeZoneModal);

zoneSearchInput.addEventListener("input", () => {
  state.zoneSearch = zoneSearchInput.value;
  zoneSearchClear.hidden = state.zoneSearch.length === 0;
  renderZoneTree();
});

zoneSearchClear.addEventListener("click", () => {
  state.zoneSearch = "";
  zoneSearchInput.value = "";
  zoneSearchClear.hidden = true;
  renderZoneTree();
  zoneSearchInput.focus();
});

window.addEventListener("keydown", e => {
  if (e.key === "Escape" && zoneModal.classList.contains("open")) {
    closeZoneModal();
  }
});

document.getElementById("btn-cart-shortcut").addEventListener("click", () => {
  renderCheckout();
  showView("checkout");
});

// Flechas de carruseles
document.querySelectorAll(".carousel-arrow").forEach(btn => {
  btn.addEventListener("click", () => {
    const rail = document.getElementById(btn.dataset.target);
    const dir = btn.classList.contains("next") ? 1 : -1;
    rail.scrollBy({ left: dir * 680, behavior: "smooth" });
  });
});

// Botones volver
document.getElementById("btn-cinema-back").addEventListener("click", () => {
  state.filterTab = "cartelera";
  updateNavActive();
  showView("home");
  renderHome();
});
document.getElementById("btn-detail-back").addEventListener("click", () => {
  if (state.previousDetailOrigin === "cinema") {
    state.filterTab = "por-cine";
    updateNavActive();
    showView("cinema");
  } else {
    showView("home");
  }
});
document.getElementById("btn-seats-back").addEventListener("click", () => {
  showView(state.previousScheduleView || "detail");
});
document.getElementById("btn-dulceria-back").addEventListener("click", () => {
  showView(state.selectedSeats.length ? "seats" : "home");
});
document.getElementById("btn-checkout-back").addEventListener("click", () => showView("dulceria"));
document.getElementById("btn-club-back").addEventListener("click", () => showView("home"));

document.getElementById("club-form").addEventListener("submit", e => {
  e.preventDefault();
  const nameVal = document.getElementById("c-name").value.trim() || "Socio Cinépolis";
  document.getElementById("club-summary").innerHTML = `
    <div class="summary-title">¡Bienvenido, ${nameVal}!</div>
    <div class="summary-sub">Tarjeta Club Cinépolis activa · Nivel Fan</div>
    <div class="summary-line"><span>Cine preferido</span><strong>${getCurrentComplex().nombre}</strong></div>
    <div class="summary-line"><span>Número de socio</span><strong>9904 2810 4412</strong></div>
    <div class="qr-confirmed">
      <div>
        <strong style="color: var(--cp-primary); font-size: 13px;">MEMBRESÍA ACTIVA</strong>
        <div style="font-size: 12px; color: var(--cp-muted);">Escanea en taquilla o dulcería</div>
      </div>
      <svg width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
        <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
        <path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 19h2v2h-2zM19 14h2v2h-2z"/>
      </svg>
    </div>
  `;
});

// ==========================================================================
// RENDER HOME (CARRUSELES DE PÓSTERS)
// ==========================================================================
function createPosterCard(movie, tagOptions = null) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `poster-card${tagOptions ? " has-bottom-tag" : ""}`;
  btn.innerHTML = `
    <div class="poster-card-frame">
      <img src="${movie.poster}" alt="${movie.titulo}" loading="lazy" />
      <div class="poster-hover-bar">
        <div class="poster-hover-title">${movie.titulo}</div>
        <div class="poster-hover-meta">${movie.clasificacion} · ${movie.duracion}</div>
      </div>
    </div>
    ${tagOptions ? `<span class="poster-bottom-tag ${tagOptions.variant}">${tagOptions.text}</span>` : ""}
  `;
  btn.addEventListener("click", () => {
    state.selectedMovie = movie;
    state.previousDetailOrigin = "home";
    renderDetail();
    showView("detail");
  });
  return btn;
}

function renderHome() {
  let pool = state.movies;
  if (state.search) {
    pool = pool.filter(m => m.titulo.toLowerCase().includes(state.search));
  }
  if (state.filterTab === "imax") {
    pool = pool.filter(m => m.imax);
  }

  const heading = document.getElementById("all-movies-heading");
  heading.textContent =
    state.filterTab === "imax" ? "EXPERIENCIA IMAX" :
    state.filterTab === "vip" ? "CARTELERA VIP" : "TODAS LAS PELÍCULAS";

  const estrenosRail = document.getElementById("rail-estrenos");
  const todasRail = document.getElementById("rail-todas");
  const preventaRail = document.getElementById("rail-preventa");
  const proximosRail = document.getElementById("rail-proximos");

  estrenosRail.innerHTML = "";
  todasRail.innerHTML = "";
  preventaRail.innerHTML = "";
  proximosRail.innerHTML = "";

  const estrenos = pool.filter(m => m.estreno);
  (estrenos.length ? estrenos : pool.slice(0, 7)).forEach(m => estrenosRail.appendChild(createPosterCard(m)));

  const todas = pool.filter(m => !m.estreno);
  (todas.length ? todas : pool).forEach(m => todasRail.appendChild(createPosterCard(m)));

  // Carrusel PREVENTA (etiqueta blanca inferior: PREVENTA / INFINITY VISION / IDIOMA ORIGINAL)
  const preventaPool = state.search
    ? PREVENTA_MOVIES.filter(m => m.titulo.toLowerCase().includes(state.search))
    : PREVENTA_MOVIES;
  preventaPool.forEach(m => {
    preventaRail.appendChild(createPosterCard(m, { text: m.badge || "PREVENTA", variant: "tag-light" }));
  });

  // Carrusel PRÓXIMOS ESTRENOS (etiqueta azul primaria inferior con fecha de estreno)
  const proximosPool = state.search
    ? PROXIMOS_MOVIES.filter(m => m.titulo.toLowerCase().includes(state.search))
    : PROXIMOS_MOVIES;
  proximosPool.forEach(m => {
    proximosRail.appendChild(createPosterCard(m, { text: m.fechaEstreno, variant: "tag-primary" }));
  });
}

// ==========================================================================
// DETALLE DE PELÍCULA + HORARIOS
// ==========================================================================
function renderDetail() {
  const m = state.selectedMovie;
  const showtimes = m.funciones && m.funciones.length ? m.funciones : DEFAULT_SHOWTIMES;

  document.getElementById("detail-content").innerHTML = `
    <div class="detail-layout">
      <img class="detail-poster" src="${m.poster}" alt="${m.titulo}" />
      <div>
        <h1 class="detail-title">${m.titulo}</h1>
        <div class="detail-badges">
          <span class="badge badge-primary">${m.clasificacion}</span>
          <span class="badge">${m.duracion}</span>
          <span class="badge">${m.genero}</span>
          ${m.badge ? `<span class="badge badge-primary">${m.badge}</span>` : ""}
          ${m.fechaEstreno ? `<span class="badge badge-primary">ESTRENO: ${m.fechaEstreno}</span>` : ""}
        </div>
        <p class="detail-synopsis">${m.sinopsis}</p>
        ${m.trailer ? `<div style="margin-bottom: 22px;"><button type="button" class="cinema-mode-clear" id="btn-detail-trailer">▶ Ver trailer oficial</button></div>` : ""}

        ${m.fechaEstreno ? `
          <div class="cinema-mode-banner" style="margin-top: 8px;">
            <span>Disponible en salas a partir del <strong>${m.fechaEstreno}</strong>.</span>
          </div>
        ` : `
          <div class="date-tabs">
            <button type="button" class="date-tab active">${m.preventa ? "Estreno · Jue 17 Dic" : "Hoy"}</button>
            <button type="button" class="date-tab">${m.preventa ? "Vie 18 Dic" : "Mañana"}</button>
            <button type="button" class="date-tab">${m.preventa ? "Sáb 19 Dic" : "Jueves"}</button>
          </div>

          <div class="showtime-grid" id="detail-showtimes"></div>
        `}
      </div>
    </div>
  `;

  const detailTrailerBtn = document.getElementById("btn-detail-trailer");
  if (detailTrailerBtn) {
    detailTrailerBtn.addEventListener("click", () => openTrailerModalByData(m.titulo, m.trailer));
  }

  if (m.fechaEstreno) return;

  document.querySelectorAll(".date-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".date-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
    });
  });

  const grid = document.getElementById("detail-showtimes");
  showtimes.forEach(st => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "showtime-pill";
    btn.innerHTML = `
      <strong>${st.hora}</strong>
      <span>${st.formato} · ${st.idioma}</span>
    `;
    btn.addEventListener("click", () => {
      state.selectedShowtime = st;
      state.previousScheduleView = "detail";
      state.selectedSeats = [];
      state.confirmed = false;
      renderSeats();
      showView("seats");
    });
    grid.appendChild(btn);
  });
}

// ==========================================================================
// VISTA CARTELERA POR CINE (TODOS LOS HORARIOS DE UN COMPLEJO ESPECÍFICO)
// ==========================================================================
function formatDurationHuman(durStr) {
  const num = parseInt(String(durStr || "").replace(/\D+/g, ""), 10);
  if (!num || Number.isNaN(num)) return durStr || "2h 00m";
  const h = Math.floor(num / 60);
  const m = num % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

function to12HourLabel(hhmm) {
  const parts = String(hhmm || "15:00").split(":");
  let h = parseInt(parts[0], 10);
  const m = parts[1] || "00";
  if (Number.isNaN(h)) return hhmm;
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}

function buildCinemaMovieLineup(complex) {
  let pool = [...state.movies];
  if (state.search) {
    pool = pool.filter(m => m.titulo.toLowerCase().includes(state.search));
  }
  // Si vienen funciones reales desde la API, mostramos esas películas directamente
  if (pool.some(m => m.funciones && m.funciones.length > 0)) {
    return pool;
  }
  // En modo catálogo offline, diferenciamos la oferta según el complejo seleccionado
  if (complex.vip) {
    return pool.filter((_, idx) => (idx + complex.seed) % 3 !== 2);
  }
  if (!complex.imax) {
    return pool.filter((_, idx) => (idx + complex.seed) % 5 !== 4);
  }
  return pool;
}

function getGroupedShowtimesForMovie(movie, complex, dateIdx) {
  // 1) Si el backend en vivo devolvió funciones para este complejo:
  if (movie.funciones && movie.funciones.length > 0) {
    const groups = new Map();
    movie.funciones.forEach(f => {
      const langRaw = (f.idioma || "").toUpperCase();
      const langLabel = langRaw.includes("SUB") ? "Subtitulada" : "Español";
      const fmtUpper = (f.formato || "2D").toUpperCase();
      const groupTitle = fmtUpper.includes("IMAX") ? `IMAX · ${langLabel}` : langLabel;
      if (!groups.has(groupTitle)) groups.set(groupTitle, []);
      groups.get(groupTitle).push({
        id: f.id,
        hora: f.hora,
        hora12: to12HourLabel(f.hora),
        formato: complex.vip ? "VIP" : (f.formato || "2D"),
        idioma: langRaw.includes("SUB") ? "SUB" : "ESP",
        sala: f.sala || (complex.vip ? "Sala VIP" : "Sala 2"),
        precio: complex.vip ? 195 : (fmtUpper.includes("IMAX") ? 145 : (f.precio || 85)),
        isVip: complex.vip || (f.sala || "").toUpperCase().includes("VIP"),
        isImax: fmtUpper.includes("IMAX")
      });
    });
    return Array.from(groups.entries()).map(([label, items]) => ({ label, items }));
  }

  // 2) Generación determinista realista por complejo, película y fecha seleccionada
  const shiftMin = ((complex.seed * 15) + (movie.id * 10) + (dateIdx * 5)) % 45;
  const addMinutes = (baseHHMM, add) => {
    const [hh, mm] = baseHHMM.split(":").map(Number);
    const total = hh * 60 + mm + add;
    const nh = Math.floor(total / 60) % 24;
    const nm = total % 60;
    const rounded = Math.round(nm / 5) * 5;
    const fh = rounded === 60 ? (nh + 1) % 24 : nh;
    const fm = rounded === 60 ? 0 : rounded;
    return `${String(fh).padStart(2, "0")}:${String(fm).padStart(2, "0")}`;
  };

  const groups = [];
  const isFamilyOrAnim = movie.clasificacion === "A" || movie.genero.includes("ANIMACIÓN");

  if (complex.vip) {
    const espTimes = isFamilyOrAnim ? ["12:35", "15:10", "17:50"] : ["13:20", "16:40"];
    const subTimes = isFamilyOrAnim ? ["20:20"] : ["15:05", "18:30", "21:35"];

    groups.push({
      label: "Español",
      items: espTimes.map((t, i) => {
        const hora = addMinutes(t, shiftMin);
        return {
          id: movie.id * 1000 + complex.seed * 100 + i,
          hora,
          hora12: to12HourLabel(hora),
          formato: "VIP 2D",
          idioma: "DOB",
          sala: `Sala VIP ${(movie.id + i) % 4 + 1}`,
          precio: 195,
          isVip: true,
          isImax: false
        };
      })
    });

    groups.push({
      label: "Subtitulada",
      items: subTimes.map((t, i) => {
        const hora = addMinutes(t, shiftMin);
        return {
          id: movie.id * 1000 + complex.seed * 100 + 20 + i,
          hora,
          hora12: to12HourLabel(hora),
          formato: "VIP 2D",
          idioma: "SUB",
          sala: `Sala VIP ${(movie.id + i + 1) % 4 + 1}`,
          precio: 195,
          isVip: true,
          isImax: false
        };
      })
    });
    return groups;
  }

  // Complejos Tradicionales / IMAX
  const baseEsp = isFamilyOrAnim
    ? ["12:15", "14:40", "17:05", "19:30"]
    : ["13:00", "15:45", "18:30"];
  const baseSub = isFamilyOrAnim
    ? ["21:40"]
    : ["16:50", "19:45", "22:15"];

  groups.push({
    label: "Español",
    items: baseEsp.map((t, i) => {
      const hora = addMinutes(t, shiftMin);
      return {
        id: movie.id * 1000 + complex.seed * 100 + i,
        hora,
        hora12: to12HourLabel(hora),
        formato: "Tradicional 2D",
        idioma: "DOB",
        sala: `Sala ${(movie.id + i + complex.seed) % 8 + 2}`,
        precio: 85,
        isVip: false,
        isImax: false
      };
    })
  });

  if (movie.clasificacion !== "A" || (movie.id + complex.seed) % 2 === 0) {
    groups.push({
      label: "Subtitulada",
      items: baseSub.map((t, i) => {
        const hora = addMinutes(t, shiftMin);
        return {
          id: movie.id * 1000 + complex.seed * 100 + 30 + i,
          hora,
          hora12: to12HourLabel(hora),
          formato: "Tradicional 2D",
          idioma: "SUB",
          sala: `Sala ${(movie.id + i + 3) % 8 + 2}`,
          precio: 85,
          isVip: false,
          isImax: false
        };
      })
    });
  }

  if (complex.imax && movie.imax) {
    const imaxTimes = ["16:10", "19:25", "22:30"];
    groups.push({
      label: "IMAX · Subtitulada",
      items: imaxTimes.map((t, i) => {
        const hora = addMinutes(t, shiftMin % 20);
        return {
          id: movie.id * 1000 + complex.seed * 100 + 60 + i,
          hora,
          hora12: to12HourLabel(hora),
          formato: "IMAX",
          idioma: "SUB",
          sala: "Sala 1 · IMAX",
          precio: 145,
          isVip: false,
          isImax: true
        };
      })
    });
  }

  return groups;
}

function getFormatIconMarkup(st) {
  if (st.isVip) {
    return `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <path d="M6 3h12l4 6-10 12L2 9l4-6z"/>
        <path d="M2 9h20M12 21L8 9l4-6 4 6-4 12z"/>
      </svg>
      <span>VIP</span>
    `;
  }
  if (st.isImax) {
    return `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="2"/>
        <path d="M6 9v6M10 9v6M14 9l4 6M18 9l-4 6"/>
      </svg>
      <span>IMAX</span>
    `;
  }
  return `
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2"/>
      <path d="M7 15h10"/>
    </svg>
    <span>2D</span>
  `;
}

function selectComplexSlug(slug) {
  state.complejo = slug;
  const cx = COMPLEXES.find(c => c.slug === slug);
  if (cx && !state.misCinesMode) {
    state.cityFilter = cx.ciudad;
  }
  syncNavZoneLabel();
  tryLoadLiveCartelera(slug);
  renderCinemaView();
}

function renderCinemaView() {
  const activeComplex = getCurrentComplex();
  const cityHeading = document.getElementById("cinema-city-heading");

  if (state.misCinesMode && state.favoriteComplexes.size > 0) {
    cityHeading.textContent = "MIS CINES FAVORITOS";
  } else {
    state.misCinesMode = false;
    cityHeading.textContent = `CARTELERA DE ${activeComplex.ciudad.toUpperCase()}`;
  }

  document.getElementById("cinema-active-title").textContent = `Cinépolis ${activeComplex.nombre}`;

  // Banner cuando se filtra por "A punto de comenzar"
  const modeBanner = document.getElementById("cinema-mode-banner");
  if (state.startingSoonOnly) {
    modeBanner.hidden = false;
    modeBanner.innerHTML = `
      <span>Mostrando únicamente funciones <strong>a punto de comenzar</strong> hoy en Cinépolis ${activeComplex.nombre}.</span>
      <button type="button" class="cinema-mode-clear" id="btn-clear-soon">Ver todos los horarios</button>
    `;
    document.getElementById("btn-clear-soon").addEventListener("click", () => {
      state.startingSoonOnly = false;
      renderCinemaView();
    });
  } else {
    modeBanner.hidden = true;
    modeBanner.innerHTML = "";
  }

  // Botones rectangulares: solo muestra los cines de la ciudad seleccionada (o los marcados en Mis cines)
  const visibleComplexes = state.misCinesMode
    ? COMPLEXES.filter(c => state.favoriteComplexes.has(c.slug))
    : COMPLEXES.filter(c => c.ciudad === activeComplex.ciudad);

  const complexTabs = document.getElementById("cinema-complex-tabs");
  complexTabs.innerHTML = "";
  visibleComplexes.forEach(cx => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.role = "tab";
    btn.setAttribute("aria-selected", String(cx.slug === state.complejo));
    btn.className = `cinema-complex-btn${cx.slug === state.complejo ? " active" : ""}`;
    btn.textContent = cx.nombre;
    btn.addEventListener("click", () => selectComplexSlug(cx.slug));
    complexTabs.appendChild(btn);
  });

  // 3) Franja horizontal de fechas
  const dateStrip = document.getElementById("cinema-date-strip");
  dateStrip.innerHTML = "";
  CINEMA_DATES.forEach(d => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.role = "tab";
    btn.setAttribute("aria-selected", String(d.index === state.selectedDateIndex));
    btn.className = `cinema-date-btn${d.index === state.selectedDateIndex ? " active" : ""}`;
    btn.textContent = d.label;
    btn.addEventListener("click", () => {
      state.selectedDateIndex = d.index;
      if (d.index !== 0) state.startingSoonOnly = false;
      renderCinemaView();
    });
    dateStrip.appendChild(btn);
  });

  // 4) Listado de todas las películas y horarios de ese cine en específico
  const listEl = document.getElementById("cinema-movies-list");
  listEl.innerHTML = "";
  const lineup = buildCinemaMovieLineup(activeComplex);

  if (lineup.length === 0) {
    listEl.innerHTML = `
      <div style="padding: 48px 0; color: var(--cp-muted);">
        No se encontraron películas con ese criterio en <strong>Cinépolis ${activeComplex.nombre}</strong>.
      </div>
    `;
    return;
  }

  lineup.forEach(movie => {
    const row = document.createElement("article");
    row.className = "cinema-movie-row";

    let groups = getGroupedShowtimesForMovie(movie, activeComplex, state.selectedDateIndex);
    if (state.startingSoonOnly) {
      groups = groups
        .map(g => ({ ...g, items: g.items.slice(0, 1) }))
        .filter(g => g.items.length > 0)
        .slice(0, 1);
      if (groups.length === 0) return;
    }
    const drawerId = `info-drawer-${movie.id}`;

    row.innerHTML = `
      <div class="cinema-poster-wrap">
        <img src="${movie.poster}" alt="${movie.titulo}" loading="lazy" />
        <button type="button" class="cinema-poster-play" aria-label="Ver trailer de ${movie.titulo}" title="Reproducir trailer">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M8 5v14l11-7z"/>
          </svg>
        </button>
      </div>

      <div class="cinema-movie-body">
        <button type="button" class="cinema-movie-title-btn">${movie.titulo}</button>

        <div class="cinema-meta-row">
          <button type="button" class="cinema-info-toggle" aria-expanded="false" aria-controls="${drawerId}">
            <span>Info película</span>
            <span class="cinema-chevron-circle" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 9l6 6 6-6"/>
              </svg>
            </span>
          </button>
          <span class="cinema-duration-pill">${formatDurationHuman(movie.duracion)}</span>
          <span class="cinema-rating-badge">${movie.clasificacion}</span>
        </div>

        <div class="cinema-info-drawer" id="${drawerId}">
          <div class="cinema-info-genre">${movie.genero}</div>
          <p class="cinema-info-synopsis">${movie.sinopsis}</p>
          <button type="button" class="cinema-info-detail-link">Ver ficha completa →</button>
        </div>

        <div class="cinema-groups-container"></div>
      </div>
    `;

    // Acción Play en el póster -> abre modal de trailer (o ficha si no tiene video)
    row.querySelector(".cinema-poster-play").addEventListener("click", () => {
      const opened = openTrailerModalByData(movie.titulo, movie.trailer);
      if (!opened) {
        state.selectedMovie = movie;
        state.previousDetailOrigin = "cinema";
        renderDetail();
        showView("detail");
      }
    });

    // Acción clic en título o "Ver ficha completa"
    const goMovieDetail = () => {
      state.selectedMovie = movie;
      state.previousDetailOrigin = "cinema";
      renderDetail();
      showView("detail");
    };
    row.querySelector(".cinema-movie-title-btn").addEventListener("click", goMovieDetail);
    row.querySelector(".cinema-info-detail-link").addEventListener("click", goMovieDetail);

    // Toggle acordeón "Info película"
    const toggleBtn = row.querySelector(".cinema-info-toggle");
    const drawerEl = row.querySelector(`#${drawerId}`);
    toggleBtn.addEventListener("click", () => {
      const isOpen = drawerEl.classList.toggle("open");
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    });

    // Render de bloques de idioma/formato y tarjetas de horario
    const groupsContainer = row.querySelector(".cinema-groups-container");
    groups.forEach(g => {
      const block = document.createElement("div");
      block.className = "cinema-lang-block";
      block.innerHTML = `
        <div class="cinema-lang-heading">${g.label}</div>
        <div class="cinema-times-row"></div>
      `;
      const timesRow = block.querySelector(".cinema-times-row");

      g.items.forEach(st => {
        const timeBtn = document.createElement("button");
        timeBtn.type = "button";
        timeBtn.className = "cinema-time-card";
        timeBtn.title = `${st.sala} · $${st.precio}.00 MXN`;
        timeBtn.innerHTML = `
          <span class="cinema-time-hour">${st.hora12}</span>
          <span class="cinema-time-meta">${getFormatIconMarkup(st)}</span>
        `;
        timeBtn.addEventListener("click", () => {
          state.selectedMovie = movie;
          state.selectedShowtime = {
            ...st,
            complejoNombre: `Cinépolis ${activeComplex.nombre}`,
            fechaLabel: CINEMA_DATES[state.selectedDateIndex].label
          };
          state.previousScheduleView = "cinema";
          state.selectedSeats = [];
          state.confirmed = false;
          renderSeats();
          showView("seats");
        });
        timesRow.appendChild(timeBtn);
      });

      groupsContainer.appendChild(block);
    });

    listEl.appendChild(row);
  });
}

// ==========================================================================
// SELECCIÓN DE ASIENTOS
// ==========================================================================
function renderSeats() {
  const grid = document.getElementById("seat-grid");
  grid.innerHTML = "";
  const filas = ["A", "B", "C", "D", "E", "F", "G"];

  filas.forEach(fila => {
    const row = document.createElement("div");
    row.className = "seat-row";
    row.innerHTML = `<span class="row-lbl">${fila}</span>`;

    for (let col = 1; col <= 12; col++) {
      if (col === 4 || col === 10) {
        const gap = document.createElement("span");
        gap.className = "aisle";
        row.appendChild(gap);
      }
      const code = `${fila}${col}`;
      const occ = state.occupied.has(code);
      const sel = state.selectedSeats.includes(code);
      const acc = fila === "A" && (col === 4 || col === 5);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `seat${occ ? " occupied" : ""}${sel ? " selected" : ""}${acc ? " accessible" : ""}`;
      btn.disabled = occ;
      btn.textContent = col;
      btn.addEventListener("click", () => {
        state.selectedSeats = sel
          ? state.selectedSeats.filter(s => s !== code)
          : [...state.selectedSeats, code];
        renderSeats();
      });
      row.appendChild(btn);
    }
    grid.appendChild(row);
  });

  const total = state.selectedSeats.length * state.selectedShowtime.precio;
  const cxTitle = state.selectedShowtime.complejoNombre || `Cinépolis ${getCurrentComplex().nombre}`;
  const datePart = state.selectedShowtime.fechaLabel ? ` · ${state.selectedShowtime.fechaLabel}` : "";
  document.getElementById("seats-summary").innerHTML = `
    <div class="summary-title">${state.selectedMovie.titulo}</div>
    <div class="summary-sub">${cxTitle}${datePart}<br/>${state.selectedShowtime.sala} · ${state.selectedShowtime.hora12 || state.selectedShowtime.hora} · ${state.selectedShowtime.formato}</div>
    <div class="summary-line"><span>Asientos</span><strong>${state.selectedSeats.join(", ") || "Ninguno"}</strong></div>
    <div class="summary-total"><span>Total</span><span>$${total.toFixed(2)}</span></div>
    <button class="btn-primary" id="go-dulceria" ${state.selectedSeats.length === 0 ? "disabled" : ""}>Continuar a Dulcería</button>
  `;

  document.getElementById("go-dulceria").addEventListener("click", () => {
    renderDulceria();
    showView("dulceria");
  });
}

// ==========================================================================
// DULCERÍA
// ==========================================================================
function renderDulceria() {
  const grid = document.getElementById("dulceria-grid");
  grid.innerHTML = "";

  SNACKS.forEach(s => {
    const qty = state.snackQty[s.id] || 0;
    const card = document.createElement("div");
    card.className = "snack-card";
    card.innerHTML = `
      <div>
        <h3>${s.nombre}</h3>
        <p>${s.desc}</p>
      </div>
      <div class="snack-footer">
        <strong>$${s.precio.toFixed(2)}</strong>
        <div class="qty-box">
          <button type="button" data-op="-">−</button>
          <span>${qty}</span>
          <button type="button" data-op="+">+</button>
        </div>
      </div>
    `;
    card.querySelector('[data-op="-"]').addEventListener("click", () => {
      state.snackQty[s.id] = Math.max(0, (state.snackQty[s.id] || 0) - 1);
      renderDulceria();
    });
    card.querySelector('[data-op="+"]').addEventListener("click", () => {
      state.snackQty[s.id] = (state.snackQty[s.id] || 0) + 1;
      renderDulceria();
    });
    grid.appendChild(card);
  });

  const total = calcTotal();
  const cxTitle = state.selectedShowtime.complejoNombre || `Cinépolis ${getCurrentComplex().nombre}`;
  document.getElementById("dulceria-summary").innerHTML = `
    <div class="summary-title">Tu orden</div>
    <div class="summary-sub">${cxTitle}<br/>${state.selectedMovie.titulo} · ${state.selectedShowtime.hora12 || state.selectedShowtime.hora}</div>
    <div class="summary-line"><span>Boletos (${state.selectedSeats.length})</span><span>$${(state.selectedSeats.length * state.selectedShowtime.precio).toFixed(2)}</span></div>
    ${SNACKS.filter(s => (state.snackQty[s.id] || 0) > 0).map(s => `
      <div class="summary-line"><span>${state.snackQty[s.id]}× ${s.nombre}</span><span>$${(state.snackQty[s.id] * s.precio).toFixed(2)}</span></div>
    `).join("")}
    <div class="summary-total"><span>Total</span><span>$${total.toFixed(2)}</span></div>
    <button class="btn-primary" id="go-checkout">Ir a pago</button>
  `;

  document.getElementById("go-checkout").addEventListener("click", () => {
    renderCheckout();
    showView("checkout");
  });
}

function calcTotal() {
  const b = state.selectedSeats.length * state.selectedShowtime.precio;
  const f = SNACKS.reduce((acc, s) => acc + (state.snackQty[s.id] || 0) * s.precio, 0);
  return b + f;
}

// ==========================================================================
// CHECKOUT & BOLETO DIGITAL
// ==========================================================================
function renderCheckout() {
  const total = calcTotal();
  const cxTitle = state.selectedShowtime.complejoNombre || `Cinépolis ${getCurrentComplex().nombre}`;
  document.getElementById("checkout-summary").innerHTML = `
    <div class="summary-title">${state.confirmed ? "Boleto confirmado" : "Resumen"}</div>
    <div class="summary-sub">${cxTitle}<br/>${state.selectedMovie.titulo} · ${state.selectedShowtime.sala} · ${state.selectedShowtime.hora12 || state.selectedShowtime.hora}</div>
    <div class="summary-line"><span>Butacas</span><strong>${state.selectedSeats.join(", ") || "—"}</strong></div>
    <div class="summary-total"><span>Total</span><span>$${total.toFixed(2)}</span></div>
    ${state.confirmed ? `
      <div class="qr-confirmed">
        <div>
          <strong style="color: var(--cp-primary); font-size: 13px;">FOLIO CP-2026-9041</strong>
          <div style="font-size: 12px; color: var(--cp-muted);">Presenta este QR al ingresar</div>
        </div>
        <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
          <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
          <path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 19h2v2h-2zM19 14h2v2h-2z"/>
        </svg>
      </div>
    ` : ""}
  `;
}

document.getElementById("checkout-form").addEventListener("submit", e => {
  e.preventDefault();
  state.confirmed = true;
  renderCheckout();
});

// Arrancar
syncNavZoneLabel();
renderHero();
restartHeroAuto();
renderHome();
updateNavbarStyle();
tryLoadLiveCartelera(state.complejo);
