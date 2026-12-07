import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { usePelicula } from "../hooks/usePelicula";
import { useCartelera, useFechasCartelera } from "../hooks/useCartelera";
import { useAppStore } from "../store/useAppStore";
import { SelectorFecha } from "../components/SelectorFecha";
import { toISODate } from "../utils/dates";
import { TrailerModal } from "../components/TrailerModal";
import { getComplejoBySlug } from "../data/complejos";
import {
  FALLBACK_CARTELERA_MOVIES,
  HERO_SLIDES,
  PREVENTA_MOVIES,
  PROXIMOS_MOVIES,
  findFallbackTrailerByTitle,
  formatDurationHuman,
} from "../data/catalogoHero";

function formatHora12(timeStr: string) {
  const [h, m] = timeStr.split(":");
  let hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  return `${hour}:${m} ${ampm}`;
}

export function PeliculaDetailPage() {
  const { peliculaKey = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryFecha = new URLSearchParams(location.search).get("fecha");
  const complejoSlug = useAppStore((s) => s.complejoSlug);
  const setIsZoneModalOpen = useAppStore((s) => s.setIsZoneModalOpen);
  const carritoId = useAppStore((s) => s.carritoId);
  const carritoFuncionId = useAppStore((s) => s.carritoFuncionId);
  const setCarritoId = useAppStore((s) => s.setCarritoId);

  const numericId = /^\d+$/.test(peliculaKey) ? Number(peliculaKey) : null;
  const { data: liveMovie, isLoading: isLoadingMovie } = usePelicula(numericId);

  const [fecha, setFecha] = useState(queryFecha || toISODate(new Date()));
  const { data: fechas } = useFechasCartelera(complejoSlug);

  useEffect(() => {
    if (queryFecha && fechas && fechas.includes(queryFecha)) {
      setFecha(queryFecha);
      return;
    }
    if (!queryFecha && fechas && fechas.length > 0 && !fechas.includes(fecha)) {
      setFecha(fechas[0]);
    }
  }, [fechas, fecha, queryFecha]);

  const { data: carteleraData } = useCartelera(complejoSlug, fecha);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [funcionPendiente, setFuncionPendiente] = useState<number | null>(null);

  const catalogFallback = useMemo(() => {
    if (peliculaKey.startsWith("hero-")) {
      const idx = Number(peliculaKey.replace("hero-", "")) || 0;
      const h = HERO_SLIDES[idx] || HERO_SLIDES[0];
      return {
        titulo: h.titulo,
        clasificacion: h.clasificacion,
        duracion_min: h.duracion_min,
        genero: h.genero,
        poster_url: h.poster,
        trailer_url: h.trailer,
        sinopsis: h.sinopsis,
        badge: undefined as string | undefined,
        fechaEstreno: undefined as string | undefined,
      };
    }
    const all = [...FALLBACK_CARTELERA_MOVIES, ...PREVENTA_MOVIES, ...PROXIMOS_MOVIES];
    const item = all.find((m) => m.id === peliculaKey);
    if (!item) return null;
    return {
      titulo: item.titulo,
      clasificacion: item.clasificacion,
      duracion_min: item.duracion_min,
      genero: item.genero,
      poster_url: item.poster,
      trailer_url: item.trailer || null,
      sinopsis: item.sinopsis,
      badge: item.badge,
      fechaEstreno: item.fechaEstreno,
    };
  }, [peliculaKey]);

  const movie = useMemo(() => {
    if (liveMovie) {
      return {
        titulo: liveMovie.titulo,
        clasificacion: liveMovie.clasificacion || "B",
        duracion_min: liveMovie.duracion_min || 120,
        genero: liveMovie.genero || liveMovie.categoria || "CARTELERA",
        poster_url: liveMovie.poster_url || "",
        trailer_url: liveMovie.trailer_url || findFallbackTrailerByTitle(liveMovie.titulo),
        sinopsis: liveMovie.sinopsis || "Selecciona un horario disponible para elegir tus asientos.",
        director: liveMovie.director,
        actores: liveMovie.actores,
        badge: undefined as string | undefined,
        fechaEstreno: undefined as string | undefined,
      };
    }
    if (catalogFallback) {
      return {
        ...catalogFallback,
        director: null,
        actores: [] as string[],
      };
    }
    return null;
  }, [liveMovie, catalogFallback]);

  // Buscar funciones reales de esta película en el complejo seleccionado
  const liveFunciones = useMemo(() => {
    if (!carteleraData?.peliculas || !movie) return [];
    const match = carteleraData.peliculas.find(
      (p) =>
        (numericId !== null && p.pelicula_id === numericId) ||
        p.titulo.trim().toLowerCase() === movie.titulo.trim().toLowerCase()
    );
    return match?.funciones || [];
  }, [carteleraData, numericId, movie]);

  const activeComplejo = getComplejoBySlug(complejoSlug);

  const handleFuncionClick = (funcionId: number) => {
    if (carritoId && carritoFuncionId !== funcionId) {
      setFuncionPendiente(funcionId);
    } else {
      navigate(`/funcion/${funcionId}/asientos`);
    }
  };

  if (numericId && isLoadingMovie) {
    return (
      <div className="max-w-[1480px] mx-auto px-4 sm:px-8 py-16">
        <div className="h-8 w-48 bg-[#F8FAFC] animate-pulse rounded mb-6" />
        <div className="grid md:grid-cols-[260px_1fr] gap-9">
          <div className="aspect-[2/3] bg-[#F8FAFC] animate-pulse rounded-md" />
          <div className="space-y-4">
            <div className="h-12 w-3/4 bg-[#F8FAFC] animate-pulse rounded" />
            <div className="h-24 w-full bg-[#F8FAFC] animate-pulse rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="max-w-[1480px] mx-auto px-4 sm:px-8 py-16">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-sm font-medium text-[#6B7280] hover:text-[#142B74] mb-6 cursor-pointer"
        >
          ← Volver a Cartelera
        </button>
        <p className="text-[#111827]">No se encontró la película solicitada.</p>
      </div>
    );
  }

  return (
    <div className="max-w-[1480px] mx-auto px-4 sm:px-8 pt-6 pb-16 cp-fade-in">
      <div className="mb-5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-sm font-medium text-[#6B7280] hover:text-[#142B74] transition-colors cursor-pointer"
        >
          ← Volver a Cartelera
        </button>
      </div>

      <div className="grid md:grid-cols-[260px_1fr] gap-9 items-start">
        <div className="relative w-full max-w-[260px] aspect-[2/3] rounded-[6px] overflow-hidden bg-[#F8FAFC] shadow-[0_12px_28px_rgba(17,24,39,0.12)]">
          {movie.poster_url && (
            <img
              src={movie.poster_url}
              alt={movie.titulo}
              className="w-full h-full object-cover block"
            />
          )}
          {movie.trailer_url && (
            <button
              type="button"
              onClick={() => setTrailerOpen(true)}
              aria-label={`Reproducir tráiler de ${movie.titulo}`}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full border-2 border-white bg-[#111827]/55 hover:bg-[#142B74]/90 text-white grid place-items-center transition-all hover:scale-105 cursor-pointer"
            >
              <svg className="ml-0.5" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </button>
          )}
        </div>

        <div>
          <h1 className="font-display text-[clamp(32px,4vw,46px)] font-extrabold uppercase text-[#111827] leading-[1.04] mb-3">
            {movie.titulo}
          </h1>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="text-xs font-bold px-2.5 py-1 rounded-[2px] bg-[#111827] text-white">
              {movie.clasificacion}
            </span>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-[2px] bg-[#E5E7EB] text-[#111827]">
              {formatDurationHuman(movie.duracion_min)}
            </span>
            {movie.genero && (
              <span className="text-xs font-semibold px-3 py-1 rounded-full border border-[#E5E7EB] text-[#111827] uppercase">
                {movie.genero}
              </span>
            )}
            {movie.badge && (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#142B74] text-white uppercase">
                {movie.badge}
              </span>
            )}
            {movie.fechaEstreno && (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#142B74] text-white uppercase">
                ESTRENO: {movie.fechaEstreno}
              </span>
            )}
          </div>

          <p className="text-[#6B7280] max-w-[68ch] leading-relaxed mb-5">
            {movie.sinopsis}
          </p>

          {(movie.director || (movie.actores && movie.actores.length > 0)) && (
            <div className="flex flex-wrap gap-6 text-xs text-[#6B7280] mb-5 pb-4 border-b border-[#E5E7EB]">
              {movie.director && (
                <div>
                  <span className="font-bold text-[#111827] uppercase tracking-wider block mb-0.5">
                    Dirección
                  </span>
                  <span>{movie.director}</span>
                </div>
              )}
              {movie.actores && movie.actores.length > 0 && (
                <div>
                  <span className="font-bold text-[#111827] uppercase tracking-wider block mb-0.5">
                    Reparto
                  </span>
                  <span>{movie.actores.slice(0, 5).join(", ")}</span>
                </div>
              )}
            </div>
          )}

          {movie.trailer_url && (
            <div className="mb-6">
              <button
                type="button"
                onClick={() => setTrailerOpen(true)}
                className="inline-flex items-center gap-2 border border-[#E5E7EB] hover:border-[#142B74] text-[#142B74] font-semibold text-xs px-4 py-2 rounded-[3px] transition-colors cursor-pointer"
              >
                <span>▶ Ver tráiler oficial</span>
              </button>
            </div>
          )}

          {movie.fechaEstreno && liveFunciones.length === 0 ? (
            <div className="bg-[#F8FAFC] border-l-[3px] border-[#142B74] px-4 py-3.5 rounded-r text-sm text-[#111827]">
              Disponible en salas Cinépolis a partir del <strong>{movie.fechaEstreno}</strong>.
            </div>
          ) : (
            <div className="pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <p className="text-sm text-[#111827]">
                  Funciones en <strong>Cinépolis {activeComplejo.nombre}</strong>
                </p>
                <button
                  type="button"
                  onClick={() => setIsZoneModalOpen(true)}
                  className="text-xs font-semibold text-[#142B74] hover:underline cursor-pointer"
                >
                  Cambiar cine →
                </button>
              </div>

              {fechas && fechas.length > 0 && (
                <div className="mb-5">
                  <SelectorFecha
                    fechaSeleccionada={fecha}
                    fechasDisponibles={fechas}
                    onSelect={setFecha}
                  />
                </div>
              )}

              {liveFunciones.length > 0 ? (
                <div className="flex flex-wrap gap-3">
                  {liveFunciones.map((f) => (
                    <button
                      key={f.funcion_id}
                      type="button"
                      onClick={() => handleFuncionClick(f.funcion_id)}
                      className="min-w-[148px] py-2.5 px-4 bg-white border-[1.5px] border-[#879FF1] hover:border-[#142B74] hover:bg-[#879FF1]/10 rounded-[3px] text-left transition-all cursor-pointer"
                    >
                      <strong className="block text-base font-semibold text-[#111827] tabular-nums">
                        {formatHora12(f.hora_inicio)}
                      </strong>
                      <span className="text-[11px] text-[#6B7280]">
                        {f.formato} · {f.idioma}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="bg-[#F8FAFC] border border-[#E5E7EB] rounded-[4px] p-5 text-sm text-[#6B7280] flex flex-wrap items-center justify-between gap-3">
                  <span>
                    No hay horarios activos de este título en <strong>Cinépolis {activeComplejo.nombre}</strong> para esta fecha.
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate("/cartelera")}
                    className="bg-[#142B74] text-white text-xs font-semibold px-4 py-2 rounded-[3px] hover:bg-[#1d3c9c] transition-colors cursor-pointer"
                  >
                    Ver toda la cartelera del cine
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <TrailerModal
        isOpen={trailerOpen}
        titulo={movie.titulo}
        trailerUrl={movie.trailer_url}
        onClose={() => setTrailerOpen(false)}
      />

      {funcionPendiente && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090D16]/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-lg p-8 shadow-2xl">
            <h2 className="text-[#142B74] text-2xl font-bold text-center mb-3">
              ¿Estás seguro que deseas cambiar tu película?
            </h2>
            <p className="text-[#6B7280] text-center mb-7 text-sm">
              Al cambiar tu función, los artículos actuales de tu carrito se reiniciarán.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCarritoId(null);
                  navigate(`/funcion/${funcionPendiente}/asientos`);
                }}
                className="w-full bg-[#142B74] hover:bg-[#1d3c9c] text-white font-semibold py-3.5 rounded-[5px] transition-colors text-sm cursor-pointer"
              >
                Aceptar
              </button>
              <button
                type="button"
                onClick={() => setFuncionPendiente(null)}
                className="w-full bg-[#F8FAFC] hover:bg-[#E5E7EB] text-[#111827] font-semibold py-3.5 rounded-[5px] border border-[#E5E7EB] transition-colors text-sm cursor-pointer"
              >
                Continuar compra actual
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
