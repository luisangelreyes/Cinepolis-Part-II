export interface HeroSlide {
  titulo: string;
  tag: string;
  poster: string;
  banner: string;
  trailer: string;
  clasificacion: string;
  duracion_min: number;
  genero: string;
  sinopsis: string;
}

export interface CatalogMovieItem {
  id: string;
  pelicula_id?: number;
  titulo: string;
  clasificacion: string;
  duracion_min: number;
  genero: string;
  poster: string;
  trailer?: string;
  sinopsis: string;
  estreno?: boolean;
  preventa?: boolean;
  imax?: boolean;
  badge?: string;
  fechaEstreno?: string;
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    titulo: "La Nueva Focker",
    tag: "DESTACADA DE LA SEMANA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaNuevaFocker/Es/720x1022_copia_2__7.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaNuevaFocker/Es/LaNuevaFocker_1440x900_copia_2_.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaNuevaFocker/Es/6ad10b1a0b4c3-FOCKERINLAW_ITR-D_LAS_SUB_W8_1366x770.mp4",
    clasificacion: "B",
    duracion_min: 106,
    genero: "COMEDIA",
    sinopsis: "Ben Stiller y Robert De Niro regresan junto a Ariana Grande en un nuevo capítulo de comedia familiar."
  },
  {
    titulo: "Los Juegos Del Hambre: Amanecer En La Cosecha",
    tag: "PREVENTA DESTACADA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LosJuegosDelHambreAmanecerEnLaCosecha/Es/720X1022_5.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LosJuegosDelHambreAmanecerEnLaCosecha/Es/1440x900_57.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LosJuegosDelHambreAmanecerEnLaCosecha/Es/6a1f2ae3b8e0c-los-juegos-hambre.mp4",
    clasificacion: "B",
    duracion_min: 158,
    genero: "ACCIÓN, AVENTURA",
    sinopsis: "24 años antes de Los Juegos del Hambre originales, inicia la mañana de la cosecha de los 50º Juegos."
  },
  {
    titulo: "Ebenezer: Los Fantasmas De Navidad",
    tag: "ESTRENO EN SALAS",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/EbenezerElFantasmaDeNavidad/Es/720X1022_5.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/EbenezerElFantasmaDeNavidad/Es/1440X900_13.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/EbenezerElFantasmaDeNavidad/Es/6acfddfd937f2-EBENEZER_ITR-E_LAS_SUB_W8_1366x770.mp4",
    clasificacion: "B",
    duracion_min: 116,
    genero: "DRAMA, FANTASÍA",
    sinopsis: "Johnny Depp interpreta a Ebenezer Scrooge bajo la dirección de Ti West."
  },
  {
    titulo: "Hechizo: Bienvenidos a Hexe",
    tag: "FAMILIAR · ESTRENO",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/HechizoBienvenidosaHexe/Es/720x1022_29.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/HechizoBienvenidosaHexe/Es/1440x900_71.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/HechizoBienvenidosaHexe/Es/6ae38274d306b-hechizo-bienvenidos-a-hexe.mp4",
    clasificacion: "A",
    duracion_min: 109,
    genero: "ANIMACIÓN, FANTASÍA",
    sinopsis: "Billie Doe descubre habilidades mágicas secretas que la llevan a un reino mágico llamado Hexe junto a su madre."
  },
  {
    titulo: "El Diablo Sabe Tu Nombre",
    tag: "TERROR · SOLO EN CINES",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElDiabloSabeTuNombre/Es/DSTN_DESKTOP_Po_ster_720x1022px_2.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElDiabloSabeTuNombre/Es/DSTN_DESKTOP_Header_flujo_de_compra_1440x900px_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElDiabloSabeTuNombre/Es/6af8cf02aa5c9-El_Diablo_Sabe_Tu_Nombre.mp4",
    clasificacion: "B15",
    duracion_min: 98,
    genero: "TERROR",
    sinopsis: "Un año después de un incendio en un hospicio, una pareja de documentalistas descubre una verdad aterradora."
  },
  {
    titulo: "Puedes Verlo Todo",
    tag: "SELECCIÓN ESPECIAL",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/PuedesVerloTodo/Es/TSR_720x1022_4.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/PuedesVerloTodo/Es/YCSE_1440x900_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/PuedesVerloTodo/Es/6aee11986eb28-L1_YouCanSeeEverything_ITR-A_ComingSoon_16x9_LAS-MX_SUB_H264_1080p_1.mp4",
    clasificacion: "B15",
    duracion_min: 175,
    genero: "DOCUMENTAL",
    sinopsis: "Treinta y cuatro días antes de ingresar en prisión, un equipo de rodaje documenta cada movimiento de Elizabeth Holmes."
  },
  {
    titulo: "Yo Soy Rocky",
    tag: "DRAMA · BIOPIC",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/YoSoyRocky/Es/Poster_720x1022_IPR_3.jpg",
    banner: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/YoSoyRocky/Es/Header_Movie_Details_1440x900_IPR_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/YoSoyRocky/Es/6ac57f8eadd42-yo-soy-rocky.mp4",
    clasificacion: "A",
    duracion_min: 128,
    genero: "DRAMA, BIOPIC",
    sinopsis: "La historia detrás del icónico boxeador que conquistó el cine mundial."
  }
];

export const FALLBACK_CARTELERA_MOVIES: CatalogMovieItem[] = [
  {
    id: "cat-1",
    titulo: "La Nueva Focker",
    clasificacion: "B",
    duracion_min: 106,
    genero: "COMEDIA",
    estreno: true,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaNuevaFocker/Es/720x1022_copia_2__7.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaNuevaFocker/Es/6ad10b1a0b4c3-FOCKERINLAW_ITR-D_LAS_SUB_W8_1366x770.mp4",
    sinopsis: "Ben Stiller y Robert De Niro regresan junto a Ariana Grande en un nuevo capítulo de comedia familiar."
  },
  {
    id: "cat-2",
    titulo: "Hechizo: Bienvenidos a Hexe",
    clasificacion: "A",
    duracion_min: 109,
    genero: "ANIMACIÓN, FANTASÍA",
    estreno: true,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/HechizoBienvenidosaHexe/Es/720x1022_29.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/HechizoBienvenidosaHexe/Es/6ae38274d306b-hechizo-bienvenidos-a-hexe.mp4",
    sinopsis: "Billie Doe descubre habilidades mágicas secretas que la llevan a un reino mágico llamado Hexe junto a su madre."
  },
  {
    id: "cat-3",
    titulo: "El Diablo Sabe Tu Nombre",
    clasificacion: "B15",
    duracion_min: 98,
    genero: "TERROR",
    estreno: true,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElDiabloSabeTuNombre/Es/DSTN_DESKTOP_Po_ster_720x1022px_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElDiabloSabeTuNombre/Es/6af8cf02aa5c9-El_Diablo_Sabe_Tu_Nombre.mp4",
    sinopsis: "Un año después de un incendio en un hospicio, una pareja de documentalistas descubre una verdad aterradora."
  },
  {
    id: "cat-4",
    titulo: "Puedes Verlo Todo",
    clasificacion: "B15",
    duracion_min: 175,
    genero: "DOCUMENTAL",
    estreno: true,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/PuedesVerloTodo/Es/TSR_720x1022_4.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/PuedesVerloTodo/Es/6aee11986eb28-L1_YouCanSeeEverything_ITR-A_ComingSoon_16x9_LAS-MX_SUB_H264_1080p_1.mp4",
    sinopsis: "Treinta y cuatro días antes de ingresar en prisión, un equipo de rodaje documenta cada movimiento de Elizabeth Holmes."
  },
  {
    id: "cat-5",
    titulo: "Me Encontraste",
    clasificacion: "B",
    duracion_min: 99,
    genero: "COMEDIA, ROMANCE",
    estreno: true,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/MeEncontraste/Es/413_Me_encontraste_Poster_720x1022_2.jpg",
    sinopsis: "Elsa, doctora con el don de hablar con los muertos, conoce a Oscar y descubre que algunas historias nunca mueren."
  },
  {
    id: "cat-6",
    titulo: "Doce Lunas",
    clasificacion: "C",
    duracion_min: 97,
    genero: "DRAMA",
    estreno: true,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/DoceLunas/Es/Po_ster_720x1022px__6.jpg",
    sinopsis: "Sofía, una arquitecta en la Ciudad de México, emprende un viaje íntimo de autodescubrimiento y fortaleza."
  },
  {
    id: "cat-7",
    titulo: "Los Juegos Del Hambre: Amanecer En La Cosecha",
    clasificacion: "B",
    duracion_min: 158,
    genero: "ACCIÓN, AVENTURA",
    imax: true,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LosJuegosDelHambreAmanecerEnLaCosecha/Es/720X1022_5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LosJuegosDelHambreAmanecerEnLaCosecha/Es/6a1f2ae3b8e0c-los-juegos-hambre.mp4",
    sinopsis: "24 años antes de Los Juegos del Hambre originales, inicia la mañana de la cosecha de los 50º Juegos."
  },
  {
    id: "cat-8",
    titulo: "Ebenezer: Los Fantasmas De Navidad",
    clasificacion: "B",
    duracion_min: 116,
    genero: "DRAMA, FANTASÍA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/EbenezerElFantasmaDeNavidad/Es/720X1022_5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/EbenezerElFantasmaDeNavidad/Es/6acfddfd937f2-EBENEZER_ITR-E_LAS_SUB_W8_1366x770.mp4",
    sinopsis: "Johnny Depp interpreta a Ebenezer Scrooge bajo la dirección de Ti West."
  },
  {
    id: "cat-9",
    titulo: "La Venganza Del Charro Negro",
    clasificacion: "A",
    duracion_min: 85,
    genero: "ANIMACIÓN",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaVenganzaDelCharroNegro/Es/720x1022_copia_5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LaVenganzaDelCharroNegro/Es/6aa88358db4b3-la-vengaza-del-charro-negro.mp4",
    sinopsis: "El temible Charro Negro regresa para cobrar una deuda pendiente con Leo San Juan."
  },
  {
    id: "cat-10",
    titulo: "Yo Soy Rocky",
    clasificacion: "A",
    duracion_min: 128,
    genero: "DRAMA, BIOPIC",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/YoSoyRocky/Es/Poster_720x1022_IPR_3.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/YoSoyRocky/Es/6ac57f8eadd42-yo-soy-rocky.mp4",
    sinopsis: "La historia detrás del icónico boxeador que conquistó el cine mundial."
  },
  {
    id: "cat-11",
    titulo: "El Gato Con Sombrero",
    clasificacion: "A",
    duracion_min: 115,
    genero: "ANIMACIÓN, COMEDIA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElGatoConSombrero/Es/P_720X1022_5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElGatoConSombrero/Es/6adbac5a8e133-el-gato-con-sombrero.mp4",
    sinopsis: "El clásico de Dr. Seuss llega en una nueva aventura animada llena de caos y magia."
  },
  {
    id: "cat-12",
    titulo: "El Bosque Salvaje: Wildwood",
    clasificacion: "B",
    duracion_min: 132,
    genero: "ANIMACIÓN",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElBosqueSalvajeWildwood/Es/Wildwood_720x1022_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElBosqueSalvajeWildwood/Es/6ab4000547426-wildwood.mp4",
    sinopsis: "Prue inicia una misión de rescate hacia el bosque prohibido de Wildwood para salvar a su hermano."
  },
  {
    id: "cat-13",
    titulo: "Godzilla Minus Zero",
    clasificacion: "B",
    duracion_min: 135,
    genero: "CIENCIA FICCIÓN",
    imax: true,
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/GodzillaMinusZero/Es/Poster_720x1022_Godzilla_5ago1_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/GodzillaMinusZero/Es/6a7ccff3283f2-godzilla-minus-zero.mp4",
    sinopsis: "En 1949, dos años después de Godzilla Minus One, una nueva catástrofe amenaza a Japón. Filmada para IMAX."
  }
];

export const PREVENTA_MOVIES: CatalogMovieItem[] = [
  {
    id: "prev-1",
    titulo: "Avengers: Doomsday",
    clasificacion: "B",
    duracion_min: 165,
    genero: "ACCIÓN, CIENCIA FICCIÓN",
    preventa: true,
    imax: true,
    badge: "PREVENTA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/AvengersDoomsday/Es/19_Poster_720x1022px_2_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/AvengersDoomsday/Es/6afcbcc7d6711-apple-pie-AvengersDoomsd_TLRN_SUB_TD_LAS_1920x1080_video.mp4",
    sinopsis: "Preventa activa: asegura tus lugares para el evento cinematográfico multiversal más esperado del año."
  },
  {
    id: "prev-2",
    titulo: "Avengers: Doomsday Infinity Vision",
    clasificacion: "B",
    duracion_min: 165,
    genero: "EXPERIENCIA ESPECIAL",
    preventa: true,
    imax: true,
    badge: "INFINITY VISION",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/AvengersDoomsdayInfinityVision/Es/19_Poster_720x1022px__5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/MenuTematicoAvengersDoomsday/Es/6b047e499e601-apple-pie-AvengersDoomsd_TLRN_SUB_TD_LAS_1920x1080_video_1.mp4",
    sinopsis: "Formato exclusivo Infinity Vision con encuadre expandido y mezcla inmersiva en salas seleccionadas."
  },
  {
    id: "prev-3",
    titulo: "Duna: Parte Tres",
    clasificacion: "B",
    duracion_min: 168,
    genero: "CIENCIA FICCIÓN, AVENTURA",
    preventa: true,
    imax: true,
    badge: "PREVENTA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/DunaParte3/Es/720X1022_1__2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ReDunaParteUno/Es/6b088018b5833-REDUNA_PARTE1_1.mp4",
    sinopsis: "El cierre épico de la trilogía de Denis Villeneuve sobre el destino de Paul Atreides y Arrakis."
  },
  {
    id: "prev-4",
    titulo: "Spider-Man: Un Nuevo (Nuevo) Día",
    clasificacion: "B",
    duracion_min: 145,
    genero: "ACCIÓN, AVENTURA",
    preventa: true,
    imax: true,
    badge: "PREVENTA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/SpiderManUnNuevoNuevoDia/Es/SMBND_EXT_720x1022_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/SpiderManUnNuevoDia/Es/6a19e4cd4cc01-spider-man-brand-new-day.mp4",
    sinopsis: "Peter Parker inicia una nueva etapa en Nueva York enfrentando enemigos nunca antes vistos."
  },
  {
    id: "prev-5",
    titulo: "BTS WORLD TOUR 'ARIRANG' IN JAKARTA: EN VIVO",
    clasificacion: "A",
    duracion_min: 180,
    genero: "CONCIERTO · LIVE VIEWING",
    preventa: true,
    badge: "IDIOMA ORIGINAL",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/BTSWORLDTOURARIRANGINJAKARTAENVIVO/Es/720x1022px_Poster_WEB_Desktop_5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/BTSWORLDTOURARIRANGINJAKARTAENVIVO/Es/6b0de4cccc3b9-BTS_Kaohsiung__Jakarta_Trailer_1080_1350_24fps_SPANISH.mp4",
    sinopsis: "Transmisión exclusiva en cines del concierto mundial Arirang directo desde Yakarta en idioma original."
  },
  {
    id: "prev-6",
    titulo: "BTS WORLD TOUR 'ARIRANG' IN KAOHSIUNG: LIVE",
    clasificacion: "A",
    duracion_min: 180,
    genero: "EN VIVO · CONCIERTO",
    preventa: true,
    badge: "PREVENTA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/BTSWORLDTOURARIRANGKAOHSIUNG/Es/720x1022_27.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/BTSWORLDTOURARIRANGINJAKARTAENVIVO/Es/6b0de4cccc3b9-BTS_Kaohsiung__Jakarta_Trailer_1080_1350_24fps_SPANISH.mp4",
    sinopsis: "Vive en pantalla gigante la energía del tour mundial Arirang desde Kaohsiung."
  },
  {
    id: "prev-7",
    titulo: "NMIXX 1ST WORLD TOUR: ZERO FRONTIER",
    clasificacion: "A",
    duracion_min: 160,
    genero: "CONCIERTO · K-POP",
    preventa: true,
    badge: "IDIOMA ORIGINAL",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/NMIXX1STWORLDTOUREPISODE1ZEROFRONTIERFINALEININCHEONLIVEVIEWING/Es/Poster_WEB_Desktop_720x1022px_2.jpg",
    sinopsis: "Gran final en Incheon de la primera gira mundial de NMIXX proyectada en exclusiva en salas Cinépolis."
  },
  {
    id: "prev-8",
    titulo: "Yorushika: Plagiarism en Concierto",
    clasificacion: "A",
    duracion_min: 135,
    genero: "CONCIERTO",
    preventa: true,
    badge: "PREVENTA",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/YorushikaPlagiarismenConciertoSPSub/Es/720X1022_2__1.jpg",
    sinopsis: "Proyección especial subtitulada del aclamado concierto conceptual Plagiarism de Yorushika."
  }
];

export const PROXIMOS_MOVIES: CatalogMovieItem[] = [
  {
    id: "prox-1",
    titulo: "Operación Regalo",
    clasificacion: "TBC",
    duracion_min: 97,
    genero: "COMEDIA, FAMILIAR",
    fechaEstreno: "09 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/OperacionRegalo/Es/720X1022_7.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/OperacionRegalo/Es/6b0ddfd21fa8f-MDCN_TLR_231126_1.mp4",
    sinopsis: "Una misión navideña contrarreloj para entregar el último regalo antes del amanecer."
  },
  {
    id: "prox-2",
    titulo: "Laberinto",
    clasificacion: "TBC",
    duracion_min: 116,
    genero: "ANIMACIÓN",
    fechaEstreno: "10 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LabyrinthMeikyunoShiori/Es/Poster_WEB_Desktop_720x1022px_2.jpg",
    sinopsis: "Una joven atrapada en un mundo paralelo dentro de su propio teléfono deberá encontrar la salida."
  },
  {
    id: "prox-3",
    titulo: "Duna: Parte Tres",
    clasificacion: "B",
    duracion_min: 168,
    genero: "CIENCIA FICCIÓN, AVENTURA",
    fechaEstreno: "15 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/DunaParte3/Es/720X1022_1__2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ReDunaParteUno/Es/6b088018b5833-REDUNA_PARTE1_1.mp4",
    sinopsis: "El cierre épico de la trilogía de Denis Villeneuve sobre el destino de Paul Atreides."
  },
  {
    id: "prox-4",
    titulo: "Avengers: Doomsday",
    clasificacion: "B",
    duracion_min: 165,
    genero: "ACCIÓN, CIENCIA FICCIÓN",
    fechaEstreno: "16 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/AvengersDoomsday/Es/19_Poster_720x1022px_2_2.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/AvengersDoomsday/Es/6afcbcc7d6711-apple-pie-AvengersDoomsd_TLRN_SUB_TD_LAS_1920x1080_video.mp4",
    sinopsis: "Los héroes más poderosos enfrentan una amenaza multiversal sin precedentes."
  },
  {
    id: "prox-5",
    titulo: "Realmente Amor",
    clasificacion: "TBC",
    duracion_min: 135,
    genero: "COMEDIA, ROMANCE",
    fechaEstreno: "16 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/RealmenteAmor/Es/720X1022_7.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/RealmenteAmor/Es/6b0ddff070bba-MDCN_TLR_231126_1.mp4",
    sinopsis: "Historias cruzadas en Londres durante las vísperas de Navidad regresan a la pantalla grande."
  },
  {
    id: "prox-6",
    titulo: "El Descanso",
    clasificacion: "TBC",
    duracion_min: 136,
    genero: "COMEDIA, ROMANCE",
    fechaEstreno: "23 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElDescanso/Es/720X1022_1__3.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElDescanso/Es/6b0de02009e81-MDCN_TLR_231126_1.mp4",
    sinopsis: "Dos mujeres intercambian sus casas en Inglaterra y California durante las fiestas decembrinas."
  },
  {
    id: "prox-7",
    titulo: "BTS WORLD TOUR 'ARIRANG' IN JAKARTA: EN VIVO",
    clasificacion: "TBC",
    duracion_min: 180,
    genero: "CONCIERTO",
    fechaEstreno: "29 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/BTSWORLDTOURARIRANGINJAKARTAENVIVO/Es/720x1022px_Poster_WEB_Desktop_5.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/BTSWORLDTOURARIRANGINJAKARTAENVIVO/Es/6b0de4cccc3b9-BTS_Kaohsiung__Jakarta_Trailer_1080_1350_24fps_SPANISH.mp4",
    sinopsis: "Transmisión exclusiva en cines del concierto mundial Arirang directo desde Yakarta."
  },
  {
    id: "prox-8",
    titulo: "Last Christmas: Otra Oportunidad Para Amar",
    clasificacion: "TBC",
    duracion_min: 103,
    genero: "ROMANCE",
    fechaEstreno: "30 DE DICIEMBRE",
    poster: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LastChristmasOtraOportunidadParaAmar/Es/720X1022_7.jpg",
    trailer: "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LastChristmasOtraOportunidadParaAmar/Es/6b0de03b9dab4-MDCN_TLR_231126_1.mp4",
    sinopsis: "Kate trabaja en una tienda navideña en Londres cuando conoce a Tom, quien cambiará su forma de ver la vida."
  }
];

/** Busca un trailer conocido por título en caso de que la BD no tenga trailer_url */
export function findFallbackTrailerByTitle(titulo: string): string | null {
  const norm = titulo.trim().toLowerCase();
  const all = [...HERO_SLIDES, ...FALLBACK_CARTELERA_MOVIES, ...PREVENTA_MOVIES, ...PROXIMOS_MOVIES];
  const found = all.find((m) => m.titulo.trim().toLowerCase() === norm);
  return found?.trailer || null;
}

export function formatDurationHuman(mins: number | string | undefined): string {
  const num = typeof mins === "number" ? mins : parseInt(String(mins || "").replace(/\D+/g, ""), 10);
  if (!num || Number.isNaN(num)) return "2h 00m";
  const h = Math.floor(num / 60);
  const m = num % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}
