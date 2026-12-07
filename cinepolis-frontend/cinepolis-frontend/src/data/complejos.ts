export interface ComplejoItem {
  slug: string;
  nombre: string;
  ciudad: string;
  estado: string;
  vip?: boolean;
  imax?: boolean;
}

/**
 * Los 19 complejos confirmados en la base de datos Vision (complejo_id 1–19),
 * organizados por estado y ciudad para el modal jerárquico "SELECCIONAR ZONA".
 */
export const COMPLEJOS: ComplejoItem[] = [
  // Boca del Río
  {
    slug: "cinepolis-el-dorado-veracruz",
    nombre: "El Dorado Veracruz",
    ciudad: "Boca del Río",
    estado: "Veracruz",
  },
  {
    slug: "cinepolis-vip-el-dorado-veracruz",
    nombre: "VIP El Dorado Veracruz",
    ciudad: "Boca del Río",
    estado: "Veracruz",
    vip: true,
  },
  {
    slug: "cinepolis-las-americas-veracruz",
    nombre: "Las Américas Veracruz",
    ciudad: "Boca del Río",
    estado: "Veracruz",
    imax: true,
  },
  {
    slug: "cinepolis-vip-las-americas-veracruz",
    nombre: "VIP Las Américas Veracruz",
    ciudad: "Boca del Río",
    estado: "Veracruz",
    vip: true,
  },

  // Coatzacoalcos
  {
    slug: "cinepolis-acaya-coatzacoalcos",
    nombre: "Acaya Coatzacoalcos",
    ciudad: "Coatzacoalcos",
    estado: "Veracruz",
  },
  {
    slug: "cinepolis-el-dorado-coatzacoalcos",
    nombre: "El Dorado Coatzacoalcos",
    ciudad: "Coatzacoalcos",
    estado: "Veracruz",
  },

  // Veracruz Puerto
  {
    slug: "cinepolis-portal-veracruz",
    nombre: "Portal Veracruz",
    ciudad: "Veracruz",
    estado: "Veracruz",
  },
  {
    slug: "cinepolis-plaza-del-puerto-veracruz",
    nombre: "Plaza del Puerto Veracruz",
    ciudad: "Veracruz",
    estado: "Veracruz",
  },

  // Xalapa
  {
    slug: "cinepolis-plaza-las-americas-xalapa",
    nombre: "Plaza Las Américas Xalapa",
    ciudad: "Xalapa",
    estado: "Veracruz",
    imax: true,
  },
  {
    slug: "cinepolis-vip-las-americas-xalapa",
    nombre: "VIP Las Américas Xalapa",
    ciudad: "Xalapa",
    estado: "Veracruz",
    vip: true,
  },
  {
    slug: "cinepolis-plaza-museo-xalapa",
    nombre: "Plaza Museo Xalapa",
    ciudad: "Xalapa",
    estado: "Veracruz",
  },
  {
    slug: "cinepolis-plaza-crystal-xalapa",
    nombre: "Plaza Crystal Xalapa",
    ciudad: "Xalapa",
    estado: "Veracruz",
  },

  // Córdoba
  {
    slug: "cinepolis-plaza-shangri-la-cordoba",
    nombre: "Plaza Shangri-La Córdoba",
    ciudad: "Córdoba",
    estado: "Veracruz",
  },

  // Orizaba
  {
    slug: "cinepolis-plaza-valle-orizaba",
    nombre: "Plaza Valle Orizaba",
    ciudad: "Orizaba",
    estado: "Veracruz",
  },
  {
    slug: "cinepolis-rio-blanco-orizaba",
    nombre: "Río Blanco Orizaba",
    ciudad: "Orizaba",
    estado: "Veracruz",
  },

  // Minatitlán, Acayucan, Martínez de la Torre, Tuxpan
  {
    slug: "cinepolis-plaza-minatitlan",
    nombre: "Plaza Minatitlán",
    ciudad: "Minatitlán",
    estado: "Veracruz",
  },
  {
    slug: "cinepolis-la-florida-acayucan",
    nombre: "La Florida Acayucan",
    ciudad: "Acayucan",
    estado: "Veracruz",
  },
  {
    slug: "cinepolis-chedraui-martinez-de-la-torre",
    nombre: "Martínez de la Torre",
    ciudad: "Martínez de la Torre",
    estado: "Veracruz",
  },
  {
    slug: "cinepolis-plaza-crystal-tuxpan",
    nombre: "Plaza Crystal Tuxpan",
    ciudad: "Tuxpan",
    estado: "Veracruz",
  },
];

export function getComplejoBySlug(slug: string): ComplejoItem {
  return COMPLEJOS.find((c) => c.slug === slug) || COMPLEJOS[0];
}

export function getComplejosByCiudad(ciudad: string): ComplejoItem[] {
  return COMPLEJOS.filter((c) => c.ciudad === ciudad);
}

export interface ZoneCityGroup {
  ciudad: string;
  cines: ComplejoItem[];
}

export interface ZoneStateGroup {
  estado: string;
  ciudades: ZoneCityGroup[];
}

export function getZoneHierarchy(filterText = ""): ZoneStateGroup[] {
  const q = filterText.trim().toLowerCase();
  const stateMap = new Map<string, Map<string, ComplejoItem[]>>();

  COMPLEJOS.forEach((cx) => {
    const matches =
      !q ||
      cx.estado.toLowerCase().includes(q) ||
      cx.ciudad.toLowerCase().includes(q) ||
      cx.nombre.toLowerCase().includes(q);
    if (!matches) return;

    if (!stateMap.has(cx.estado)) {
      stateMap.set(cx.estado, new Map());
    }
    const cityMap = stateMap.get(cx.estado)!;
    if (!cityMap.has(cx.ciudad)) {
      cityMap.set(cx.ciudad, []);
    }
    cityMap.get(cx.ciudad)!.push(cx);
  });

  return Array.from(stateMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0], "es"))
    .map(([estado, cityMap]) => ({
      estado,
      ciudades: Array.from(cityMap.entries())
        .sort((a, b) => a[0].localeCompare(b[0], "es"))
        .map(([ciudad, cines]) => ({ ciudad, cines })),
    }));
}
