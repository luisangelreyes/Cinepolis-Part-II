import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useCartelera, useFechasCartelera, useProximosEstrenos } from "../hooks/useCartelera";
import { useAppStore } from "../store/useAppStore";
import { toISODate } from "../utils/dates";
import { TrailerModal } from "../components/TrailerModal";
import { getComplejoBySlug } from "../data/complejos";
import {
  FALLBACK_CARTELERA_MOVIES,
  HERO_SLIDES,
  PREVENTA_MOVIES,
  PROXIMOS_MOVIES,
  formatDurationHuman,
} from "../data/catalogoHero";

interface PosterCardItem {
  key: string;
  routeKey: string;
  titulo: string;
  clasificacion: string;
  duracionLabel: string;
  poster: string;
  imax?: boolean;
  vip?: boolean;
  estreno?: boolean;
  bottomTag?: {
    text: string;
    variant: "light" | "primary";
  };
}

function PosterRail({
  railId,
  items,
  tagged = false,
  onSelect,
}: {
  railId: string;
  items: PosterCardItem[];
  tagged?: boolean;
  onSelect: (routeKey: string) => void;
}) {
  const railRef = useRef<HTMLDivElement>(null);

  const scrollByDir = (dir: -1 | 1) => {
    railRef.current?.scrollBy({ left: dir * 680, behavior: "smooth" });
  };

  if (items.length === 0) {
    return (
      <div className="py-8 text-sm text-[#6B7280]">
        No se encontraron títulos con ese filtro.
      </div>
    );
  }

  return (
    <div className="relative group/rail">
      <button
        type="button"
        onClick={() => scrollByDir(-1)}
        aria-label="Anterior"
        className="absolute left-1.5 top-1/2 -translate-y-1/2 z-10 w-[38px] h-[54px] rounded-[3px] bg-[#111827]/55 hover:bg-[#142B74] text-white grid place-items-center transition-colors cursor-pointer"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>

      <div
        id={railId}
        ref={railRef}
        className={`flex gap-3.5 overflow-x-auto scroll-smooth hide-scrollbar ${
          tagged ? "pt-1 pb-6" : "pt-1 pb-2"
        }`}
      >
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(item.routeKey)}
            className={`flex-[0_0_172px] sm:flex-[0_0_212px] aspect-[2/3] relative border-0 p-0 text-left cursor-pointer transition-transform duration-250 hover:-translate-y-1 group/card ${
              item.bottomTag ? "overflow-visible bg-transparent" : "overflow-hidden rounded-[4px] bg-[#F8FAFC] hover:shadow-xl"
            }`}
          >
            <div
              className={`w-full h-full relative overflow-hidden bg-[#F8FAFC] ${
                item.bottomTag ? "rounded-[3px] group-hover/card:shadow-xl transition-shadow" : ""
              }`}
            >
              {item.poster ? (
                <img
                  src={item.poster}
                  alt={item.titulo}
                  loading="lazy"
                  className="w-full h-full object-cover block"
                />
              ) : (
                <div className="w-full h-full grid place-items-center text-xs text-[#6B7280] px-3 text-center">
                  {item.titulo}
                </div>
              )}
              <div
                className={`absolute inset-x-0 bottom-0 pt-8 px-3 bg-gradient-to-t from-[#111827]/92 via-[#111827]/55 to-transparent text-white opacity-0 group-hover/card:opacity-100 transition-opacity ${
                  item.bottomTag ? "pb-6" : "pb-3"
                }`}
              >
                <div className="text-[13px] font-semibold leading-snug line-clamp-2">
                  {item.titulo}
                </div>
                <div className="text-[11px] text-white/80 mt-0.5">
                  {item.clasificacion} · {item.duracionLabel}
                </div>
              </div>
            </div>

            {item.bottomTag && (
              <span
                className={`absolute left-1/2 -bottom-[11px] -translate-x-1/2 w-[78%] py-1.5 px-2 rounded-[3px] text-[11px] font-bold tracking-[0.04em] leading-tight uppercase text-center truncate z-10 ${
                  item.bottomTag.variant === "light"
                    ? "bg-white text-[#111827] border border-[#E5E7EB] shadow-[0_4px_12px_rgba(17,24,39,0.14)]"
                    : "bg-[#142B74] text-white border border-[#142B74] shadow-[0_4px_12px_rgba(20,43,116,0.28)]"
                }`}
              >
                {item.bottomTag.text}
              </span>
            )}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => scrollByDir(1)}
        aria-label="Siguiente"
        className="absolute right-1.5 top-1/2 -translate-y-1/2 z-10 w-[38px] h-[54px] rounded-[3px] bg-[#111827]/55 hover:bg-[#142B74] text-white grid place-items-center transition-colors cursor-pointer"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>
    </div>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const complejoSlug = useAppStore((s) => s.complejoSlug);
  const favoriteComplexes = useAppStore((s) => s.favoriteComplexes);
  const setIsZoneModalOpen = useAppStore((s) => s.setIsZoneModalOpen);
  const searchQuery = useAppStore((s) => s.searchQuery);

  const activeComplejo = getComplejoBySlug(complejoSlug);
  const { data: fechas } = useFechasCartelera(complejoSlug);
  const fechaConsulta = fechas && fechas.length > 0 ? fechas[0] : toISODate(new Date());
  const { data: carteleraData, isSuccess } = useCartelera(complejoSlug, fechaConsulta);
  const { data: futurosData } = useProximosEstrenos();

  const [heroIndex, setHeroIndex] = useState(0);
  const [trailerModal, setTrailerModal] = useState<{ open: boolean; titulo: string; url: string | null }>({
    open: false,
    titulo: "",
    url: null,
  });

  const slide = HERO_SLIDES[heroIndex];

  useEffect(() => {
    if (trailerModal.open) return;
    const timer = setInterval(() => {
      setHeroIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, 9000);
    return () => clearInterval(timer);
  }, [trailerModal.open]);

  const params = new URLSearchParams(location.search);
  const activeFiltro = params.get("filtro") || "";
  const q = searchQuery.trim().toLowerCase();

  // Mapa rápido por título normalizado de las películas en vivo de la API
  const liveByTitle = useMemo(() => {
    const map = new Map<string, number>();
    carteleraData?.peliculas?.forEach((p) => {
      map.set(p.titulo.trim().toLowerCase(), p.pelicula_id);
    });
    return map;
  }, [carteleraData]);

  // Construcción de tarjetas de ESTRENOS y TODAS LAS PELÍCULAS (priorizando API en vivo si tiene películas)
  const { estrenosItems, todasItems, usingLiveApi } = useMemo(() => {
    const hasLive = Boolean(carteleraData?.peliculas && carteleraData.peliculas.length > 0);

    let baseList: PosterCardItem[] = hasLive
      ? carteleraData!.peliculas.map((p, idx) => ({
          key: `live-${p.pelicula_id}`,
          routeKey: String(p.pelicula_id),
          titulo: p.titulo,
          clasificacion: p.clasificacion || "B",
          duracionLabel: formatDurationHuman(p.duracion_min),
          poster: p.poster_url || FALLBACK_CARTELERA_MOVIES[idx % FALLBACK_CARTELERA_MOVIES.length].poster,
          imax: p.funciones.some(
            (f) =>
              f.formato.toUpperCase().includes("IMAX") ||
              f.tipo_sala.toUpperCase().includes("IMAX")
          ),
          vip: p.funciones.some((f) => f.tipo_sala.toUpperCase().includes("VIP")),
          estreno: idx < 6,
        }))
      : FALLBACK_CARTELERA_MOVIES.map((m) => ({
          key: m.id,
          routeKey: m.id,
          titulo: m.titulo,
          clasificacion: m.clasificacion,
          duracionLabel: formatDurationHuman(m.duracion_min),
          poster: m.poster,
          imax: m.imax,
          vip: false,
          estreno: m.estreno,
        }));

    if (q) {
      baseList = baseList.filter((m) => m.titulo.toLowerCase().includes(q));
    }
    if (activeFiltro === "imax") {
      const filtered = baseList.filter((m) => m.imax);
      if (filtered.length > 0) baseList = filtered;
    } else if (activeFiltro === "vip") {
      const filtered = baseList.filter((m) => m.vip);
      if (filtered.length > 0) baseList = filtered;
    }

    const est = baseList.filter((m) => m.estreno);
    const rest = baseList.filter((m) => !m.estreno);

    return {
      estrenosItems: est.length > 0 ? est : baseList.slice(0, 7),
      todasItems: rest.length > 0 ? rest : baseList,
      usingLiveApi: hasLive && isSuccess,
    };
  }, [carteleraData, isSuccess, q, activeFiltro]);

  // Tarjetas de PREVENTA (desde PostgreSQL: funciones futuras con preventa activa, o catálogo fallback)
  const preventaItems: PosterCardItem[] = useMemo(() => {
    if (futurosData?.preventas && futurosData.preventas.length > 0) {
      const list = q
        ? futurosData.preventas.filter((m) => m.titulo.toLowerCase().includes(q))
        : futurosData.preventas;
      return list.map((m) => ({
        key: `fut-prev-${m.pelicula_id}`,
        routeKey: `${m.pelicula_id}?fecha=${m.fecha_estreno}`,
        titulo: m.titulo,
        clasificacion: m.clasificacion,
        duracionLabel: formatDurationHuman(m.duracion_min),
        poster: m.poster_url || "",
        bottomTag: {
          text: m.badge || "PREVENTA",
          variant: "light" as const,
        },
      }));
    }

    const list = q
      ? PREVENTA_MOVIES.filter((m) => m.titulo.toLowerCase().includes(q))
      : PREVENTA_MOVIES;
    return list.map((m) => {
      const liveId = liveByTitle.get(m.titulo.trim().toLowerCase());
      return {
        key: m.id,
        routeKey: liveId ? String(liveId) : m.id,
        titulo: m.titulo,
        clasificacion: m.clasificacion,
        duracionLabel: formatDurationHuman(m.duracion_min),
        poster: m.poster,
        bottomTag: {
          text: m.badge || "PREVENTA",
          variant: "light" as const,
        },
      };
    });
  }, [futurosData, q, liveByTitle]);

  // Tarjetas de PRÓXIMOS ESTRENOS (desde PostgreSQL: MIN(fecha_funcion) > CURRENT_DATE ordenadas por fecha real)
  const proximosItems: PosterCardItem[] = useMemo(() => {
    if (futurosData?.proximos_estrenos && futurosData.proximos_estrenos.length > 0) {
      const list = q
        ? futurosData.proximos_estrenos.filter((m) => m.titulo.toLowerCase().includes(q))
        : futurosData.proximos_estrenos;
      return list.map((m) => ({
        key: `fut-prox-${m.pelicula_id}`,
        routeKey: `${m.pelicula_id}?fecha=${m.fecha_estreno}`,
        titulo: m.titulo,
        clasificacion: m.clasificacion,
        duracionLabel: formatDurationHuman(m.duracion_min),
        poster: m.poster_url || "",
        bottomTag: {
          text: m.fecha_label,
          variant: "primary" as const,
        },
      }));
    }

    const list = q
      ? PROXIMOS_MOVIES.filter((m) => m.titulo.toLowerCase().includes(q))
      : PROXIMOS_MOVIES;
    return list.map((m) => {
      const liveId = liveByTitle.get(m.titulo.trim().toLowerCase());
      return {
        key: m.id,
        routeKey: liveId ? String(liveId) : m.id,
        titulo: m.titulo,
        clasificacion: m.clasificacion,
        duracionLabel: formatDurationHuman(m.duracion_min),
        poster: m.poster,
        bottomTag: {
          text: m.fechaEstreno || "PRÓXIMAMENTE",
          variant: "primary" as const,
        },
      };
    });
  }, [futurosData, q, liveByTitle]);

  const handleHeroBuy = () => {
    const liveId = liveByTitle.get(slide.titulo.trim().toLowerCase());
    if (liveId) {
      navigate(`/pelicula/${liveId}`);
    } else {
      navigate(`/pelicula/hero-${heroIndex}`);
    }
  };

  return (
    <div className="cp-fade-in">
      {/* =========================================================
          HERO CAROUSEL CON VIDEO TRAILER DE FONDO
         ========================================================= */}
      <div className="w-full bg-[#090D16]">
        <div className="relative w-full h-[clamp(500px,76vh,680px)] overflow-hidden flex items-center bg-[#090D16]">
          <video
            key={slide.trailer}
            src={slide.trailer}
            poster={slide.banner}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 w-full h-full object-cover brightness-[0.45] contrast-[1.06] saturate-90"
          />

          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(90deg, rgba(9,13,22,0.90) 0%, rgba(9,13,22,0.56) 45%, rgba(9,13,22,0.72) 100%), linear-gradient(180deg, rgba(9,13,22,0.55) 0%, transparent 28%, transparent 72%, rgba(9,13,22,0.92) 100%)",
            }}
          />

          <button
            type="button"
            onClick={() => setHeroIndex((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
            aria-label="Película anterior"
            className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-12 h-16 grid place-items-center text-white/75 hover:text-white hover:scale-110 transition-all cursor-pointer"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>

          <div className="relative z-10 max-w-[1360px] w-full mx-auto px-6 sm:px-20 pt-14 pb-6 flex flex-col sm:flex-row items-start sm:items-center gap-6 sm:gap-11">
            <img
              src={slide.poster}
              alt={slide.titulo}
              className="w-[118px] sm:w-[clamp(148px,16vw,205px)] aspect-[2/3] object-cover rounded-[4px] shadow-[0_20px_44px_rgba(0,0,0,0.55)] shrink-0"
            />
            <div className="max-w-[680px] text-white">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-white/90 mb-2.5">
                <span>{slide.tag}</span>
                <svg className="text-[#879FF1]" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
                </svg>
              </div>
              <h1 className="font-display text-[clamp(34px,4.8vw,56px)] font-extrabold leading-[1.02] tracking-[0.01em] uppercase text-[#879FF1] mb-6 drop-shadow-[0_4px_20px_rgba(0,0,0,0.45)]">
                {slide.titulo}
              </h1>
              <div className="flex flex-wrap gap-3.5">
                <button
                  type="button"
                  onClick={handleHeroBuy}
                  className="bg-[#142B74] hover:bg-[#1d3c9c] text-white border border-[#142B74] rounded-[3px] py-3.5 px-9 text-sm font-semibold transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                  Comprar boletos
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTrailerModal({
                      open: true,
                      titulo: slide.titulo,
                      url: slide.trailer,
                    })
                  }
                  className="bg-[#111827]/35 hover:bg-[#879FF1]/15 text-white border border-white/65 hover:border-[#879FF1] rounded-[3px] py-3.5 px-8 text-sm font-medium transition-colors cursor-pointer"
                >
                  Ver trailer
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setHeroIndex((i) => (i + 1) % HERO_SLIDES.length)}
            aria-label="Siguiente película"
            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-12 h-16 grid place-items-center text-white/75 hover:text-white hover:scale-110 transition-all cursor-pointer"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2.5">
            {HERO_SLIDES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setHeroIndex(idx)}
                aria-label={`Ir a destacada ${idx + 1}`}
                className={`w-2.5 h-2.5 rounded-full border-[1.5px] transition-all cursor-pointer ${
                  idx === heroIndex
                    ? "bg-white border-white scale-115"
                    : "bg-transparent border-white/70 hover:border-white"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Botón "Ver cartelera ↓" */}
        <button
          type="button"
          onClick={() => document.getElementById("cartelera-anchor")?.scrollIntoView({ behavior: "smooth" })}
          className="w-full bg-white pt-5 pb-2.5 px-5 flex items-center justify-center gap-2 text-base font-medium text-[#111827] hover:text-[#142B74] transition-colors cursor-pointer"
        >
          <span>Ver cartelera</span>
          <svg className="text-[#142B74]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12l7 7 7-7" />
          </svg>
        </button>

        {/* =========================================================
            APARTADO DE ACCESOS RÁPIDOS CON ÍCONOS Y TIPOGRAFÍA GRANDE
           ========================================================= */}
        <nav
          aria-label="Accesos rápidos de cartelera"
          className="w-full bg-white border-b border-[#E5E7EB] pt-8 pb-11 px-4 sm:px-8"
        >
          <div className="max-w-[1420px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center lg:justify-center lg:flex-wrap gap-3.5 lg:gap-0">
            <button
              type="button"
              onClick={() => {
                if (favoriteComplexes.length === 0) {
                  setIsZoneModalOpen(true);
                } else {
                  navigate("/cartelera?modo=mis-cines");
                }
              }}
              className="group relative inline-flex items-center gap-3.5 py-3 px-4 lg:px-9 border lg:border-0 border-[#E5E7EB] rounded lg:rounded-none text-[#111827] hover:text-[#142B74] transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <svg
                className="w-[34px] h-[34px] shrink-0 transition-transform group-hover:scale-105"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              <span className="font-display text-[22px] lg:text-[27px] font-extrabold tracking-[0.02em] leading-none uppercase">
                MIS CINES
              </span>
            </button>

            <span className="hidden lg:block w-px h-8 bg-[#9CA3AF] shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={() => navigate("/cartelera")}
              className="group relative inline-flex items-center gap-3.5 py-3 px-4 lg:px-9 border lg:border-0 border-[#E5E7EB] rounded lg:rounded-none text-[#111827] hover:text-[#142B74] transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <svg
                className="w-[34px] h-[34px] shrink-0 transition-transform group-hover:scale-105"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
                <line x1="8" y1="2" x2="8" y2="18" />
                <line x1="16" y1="6" x2="16" y2="22" />
              </svg>
              <span className="font-display text-[22px] lg:text-[27px] font-extrabold tracking-[0.02em] leading-none uppercase">
                VER CARTELERA POR CINE
              </span>
            </button>

            <span className="hidden lg:block w-px h-8 bg-[#9CA3AF] shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={() => navigate("/cartelera?modo=por-comenzar")}
              className="group relative inline-flex items-center gap-3.5 py-3 px-4 lg:px-9 border lg:border-0 border-[#E5E7EB] rounded lg:rounded-none text-[#111827] hover:text-[#142B74] transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <svg
                className="w-[34px] h-[34px] shrink-0 transition-transform group-hover:scale-105"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 2a10 10 0 1 1-7.07 2.93" />
                <polyline points="12 6 12 12 16 14" />
                <polyline points="4 2 4 6 8 6" />
              </svg>
              <span className="font-display text-[22px] lg:text-[27px] font-extrabold tracking-[0.02em] leading-none uppercase">
                A PUNTO DE COMENZAR
              </span>
            </button>

            <span className="hidden lg:block w-px h-8 bg-[#9CA3AF] shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={() => navigate("/club")}
              className="group relative inline-flex items-center gap-3.5 py-3 px-4 lg:px-9 border lg:border-0 border-[#E5E7EB] rounded lg:rounded-none text-[#111827] hover:text-[#142B74] transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <svg
                className="w-[34px] h-[34px] shrink-0 transition-transform group-hover:scale-105"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <polygon points="12 6.8 13.65 10.15 17.35 10.69 14.67 13.3 15.3 16.98 12 15.25 8.7 16.98 9.33 13.3 6.65 10.69 10.35 10.15 12 6.8" />
              </svg>
              <span className="font-display text-[22px] lg:text-[27px] font-extrabold tracking-[0.02em] leading-none uppercase">
                ÚNETE A CLUB CINÉPOLIS
              </span>
            </button>
          </div>
        </nav>
      </div>

      {/* =========================================================
          CARRUSELES DE PÓSTERS: ESTRENOS, TODAS, PREVENTA, PRÓXIMOS
         ========================================================= */}
      <div id="cartelera-anchor" className="max-w-[1480px] mx-auto px-4 sm:px-8 pt-8 pb-16">
        <section className="mb-11">
          <h2 className="font-display text-[28px] font-extrabold tracking-[0.02em] uppercase text-[#142B74] mb-3.5">
            ESTRENOS
          </h2>
          <PosterRail
            railId="rail-estrenos"
            items={estrenosItems}
            onSelect={(rk) => navigate(`/pelicula/${rk}`)}
          />
        </section>

        <section className="mb-11">
          <div className="flex items-baseline justify-between gap-4 mb-3.5">
            <h2 className="font-display text-[28px] font-extrabold tracking-[0.02em] uppercase text-[#111827]">
              {activeFiltro === "imax"
                ? "EXPERIENCIA IMAX"
                : activeFiltro === "vip"
                ? "CARTELERA VIP"
                : "TODAS LAS PELÍCULAS"}
            </h2>
            <span className="text-xs text-[#6B7280]">
              {usingLiveApi
                ? `En vivo · Cinépolis ${activeComplejo.nombre} (${carteleraData!.peliculas.length} películas)`
                : `Catálogo ${activeComplejo.ciudad}`}
            </span>
          </div>
          <PosterRail
            railId="rail-todas"
            items={todasItems}
            onSelect={(rk) => navigate(`/pelicula/${rk}`)}
          />
        </section>

        <section id="section-preventa" className="mb-12 scroll-mt-24">
          <h2 className="font-display text-[28px] font-extrabold tracking-[0.02em] uppercase text-[#142B74] mb-3.5">
            PREVENTA
          </h2>
          <PosterRail
            railId="rail-preventa"
            items={preventaItems}
            tagged
            onSelect={(rk) => navigate(`/pelicula/${rk}`)}
          />
        </section>

        <section id="section-proximos" className="mb-6 scroll-mt-24">
          <h2 className="font-display text-[28px] font-extrabold tracking-[0.02em] uppercase text-[#142B74] mb-3.5">
            PRÓXIMOS ESTRENOS
          </h2>
          <PosterRail
            railId="rail-proximos"
            items={proximosItems}
            tagged
            onSelect={(rk) => navigate(`/pelicula/${rk}`)}
          />
        </section>
      </div>

      <TrailerModal
        isOpen={trailerModal.open}
        titulo={trailerModal.titulo}
        trailerUrl={trailerModal.url}
        onClose={() => setTrailerModal({ open: false, titulo: "", url: null })}
      />
    </div>
  );
}
