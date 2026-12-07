import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { FuncionCartelera, PeliculaCartelera } from "../types/api";
import { SinopsisModal } from "./SinopsisModal";
import { TrailerModal } from "./TrailerModal";
import { usePelicula } from "../hooks/usePelicula";
import { useAppStore } from "../store/useAppStore";
import { findFallbackTrailerByTitle, formatDurationHuman } from "../data/catalogoHero";

interface Props {
  pelicula: PeliculaCartelera;
}

function agruparPorIdioma(pelicula: PeliculaCartelera) {
  const grupos = new Map<string, FuncionCartelera[]>();
  for (const f of pelicula.funciones) {
    const raw = (f.idioma || "Español").trim();
    const label =
      raw.toUpperCase() === "SUB" || raw.toUpperCase().includes("SUB")
        ? "Subtitulada"
        : raw.toUpperCase() === "ESP" || raw.toUpperCase().includes("ESP") || raw.toUpperCase() === "DOB"
        ? "Español"
        : raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
    if (!grupos.has(label)) grupos.set(label, []);
    grupos.get(label)!.push(f);
  }
  return grupos;
}

function formatTime(timeStr: string) {
  const [h, m] = timeStr.split(":");
  let hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  return `${hour}:${m} ${ampm}`;
}

function FormatBadge({ formato, tipoSala }: { formato: string; tipoSala: string }) {
  const sala = (tipoSala || "").toLowerCase();
  const fmt = (formato || "2D").toUpperCase();

  if (sala.includes("vip")) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.03em] text-[#111827]">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M6 3h12l4 6-10 12L2 9l4-6z" />
          <path d="M2 9h20M12 21L8 9l4-6 4 6-4 12z" />
        </svg>
        <span className="text-[#6B7280] font-medium">VIP</span>
      </span>
    );
  }

  if (sala.includes("imax") || fmt.includes("IMAX")) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.03em] text-[#142B74]">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M6 9v6M10 9v6M14 9l4 6M18 9l-4 6" />
        </svg>
        <span>{fmt.includes("3D") ? "IMAX 3D" : "IMAX"}</span>
      </span>
    );
  }

  let label = "2D";
  if (sala.includes("4dx")) label = fmt.includes("3D") ? "4DX 3D" : "4DX";
  else if (sala.includes("macro") && sala.includes("xe")) label = "MACRO XE";
  else if (sala.includes("junior")) label = "JUNIOR";
  else if (fmt.includes("3D")) label = "3D";

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.03em] text-[#111827]">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M7 15h10" />
      </svg>
      <span className="text-[#6B7280] font-medium">{label}</span>
    </span>
  );
}

export function PeliculaCard({ pelicula }: Props) {
  const navigate = useNavigate();
  const grupos = agruparPorIdioma(pelicula);

  const [infoAbierta, setInfoAbierta] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [trailerAbierto, setTrailerAbierto] = useState(false);
  const [needDetailFetch, setNeedDetailFetch] = useState(false);
  const [funcionPendiente, setFuncionPendiente] = useState<number | null>(null);

  const { data: detalle } = usePelicula(needDetailFetch ? pelicula.pelicula_id : null);

  const carritoId = useAppStore((s) => s.carritoId);
  const carritoFuncionId = useAppStore((s) => s.carritoFuncionId);
  const setCarritoId = useAppStore((s) => s.setCarritoId);

  const knownTrailer = detalle?.trailer_url || findFallbackTrailerByTitle(pelicula.titulo);

  const handlePlayPoster = () => {
    if (knownTrailer) {
      setTrailerAbierto(true);
    } else {
      setNeedDetailFetch(true);
      setModalAbierto(true);
    }
  };

  const handleToggleInfo = () => {
    if (!infoAbierta) setNeedDetailFetch(true);
    setInfoAbierta((prev) => !prev);
  };

  const handleFunctionClick = (funcionId: number) => {
    if (carritoId && carritoFuncionId !== funcionId) {
      setFuncionPendiente(funcionId);
    } else {
      navigate(`/funcion/${funcionId}/asientos`);
    }
  };

  const confirmarCambio = () => {
    setCarritoId(null);
    if (funcionPendiente) {
      navigate(`/funcion/${funcionPendiente}/asientos`);
    }
  };

  return (
    <>
      <article className="grid grid-cols-[120px_1fr] sm:grid-cols-[158px_1fr] gap-5 sm:gap-8 py-9 border-b border-[#9CA3AF] items-start">
        {/* Póster con botón circular Play superpuesto */}
        <div className="relative w-[120px] sm:w-[158px] aspect-[2/3] rounded-[2px] overflow-hidden bg-[#F8FAFC] shadow-[0_8px_22px_rgba(17,24,39,0.12)]">
          {pelicula.poster_url ? (
            <img
              src={pelicula.poster_url}
              alt={`Póster de ${pelicula.titulo}`}
              className="w-full h-full object-cover block"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#6B7280] text-xs px-2 text-center">
              Sin imagen
            </div>
          )}

          <button
            type="button"
            onClick={handlePlayPoster}
            aria-label={`Ver tráiler de ${pelicula.titulo}`}
            title="Ver tráiler"
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[52px] h-[52px] sm:w-[58px] sm:h-[58px] rounded-full border-2 border-white bg-[#111827]/55 hover:bg-[#142B74]/90 text-white grid place-items-center transition-all hover:scale-108 cursor-pointer"
          >
            <svg className="ml-0.5" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        </div>

        {/* Columna derecha: Título condensado, metadatos e idiomas/horarios */}
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => navigate(`/pelicula/${pelicula.pelicula_id}`)}
            className="font-display text-[clamp(26px,3.2vw,38px)] font-extrabold leading-[1.04] tracking-[0.01em] uppercase text-[#111827] hover:text-[#142B74] text-left max-w-[26ch] mb-3.5 block transition-colors cursor-pointer"
          >
            {pelicula.titulo}
          </button>

          {/* Fila Info película (⌄) + Duración + Clasificación */}
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <button
              id={`btn-sinopsis-${pelicula.pelicula_id}`}
              type="button"
              onClick={handleToggleInfo}
              aria-expanded={infoAbierta}
              className="inline-flex items-center gap-2 text-sm text-[#111827] hover:text-[#142B74] transition-colors cursor-pointer"
            >
              <span>Info película</span>
              <span
                className={`w-[25px] h-[25px] rounded-full border grid place-items-center transition-all ${
                  infoAbierta
                    ? "rotate-180 border-[#142B74] text-[#142B74]"
                    : "border-[#374151]"
                }`}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </span>
            </button>

            <span className="bg-[#E5E7EB] text-[#111827] text-sm font-medium py-1 px-3 rounded-[2px]">
              {formatDurationHuman(pelicula.duracion_min)}
            </span>

            <span className="bg-[#111827] text-white text-sm font-bold min-w-8 h-8 px-2.5 rounded-[2px] inline-grid place-items-center">
              {pelicula.clasificacion}
            </span>
          </div>

          {/* Acordeón desplegable "Info película" */}
          {infoAbierta && (
            <div className="bg-[#F8FAFC] border-l-[3px] border-[#879FF1] py-3.5 px-4 rounded-r mb-5 max-w-[68ch] cp-fade-in">
              {detalle?.genero && (
                <div className="text-[11px] font-bold tracking-[0.08em] uppercase text-[#142B74] mb-1">
                  {detalle.genero}
                </div>
              )}
              <p className="text-sm text-[#6B7280] leading-relaxed mb-2">
                {detalle?.sinopsis || "Cargando sinopsis de la película…"}
              </p>
              <button
                type="button"
                onClick={() => setModalAbierto(true)}
                className="text-[13px] font-semibold text-[#142B74] hover:underline cursor-pointer"
              >
                Ver ficha completa y reparto →
              </button>
            </div>
          )}

          {/* Grupos de funciones por idioma */}
          <div className="space-y-4">
            {Array.from(grupos.entries()).map(([idioma, funciones]) => (
              <div key={idioma} className="mt-3">
                <div className="text-[15px] font-bold text-[#111827] mb-3">
                  {idioma}
                </div>
                <div className="flex flex-wrap gap-3">
                  {funciones.map((f) => (
                    <button
                      key={f.funcion_id}
                      type="button"
                      onClick={() => handleFunctionClick(f.funcion_id)}
                      title={`${f.sala} · ${f.formato}`}
                      className="min-w-[136px] sm:min-w-[176px] py-2.5 px-4 sm:px-5 bg-white border-[1.5px] border-[#879FF1] hover:border-[#142B74] hover:bg-[#879FF1]/10 hover:ring-2 hover:ring-[#879FF1]/28 rounded-[2px] inline-flex flex-col items-center justify-center gap-1 transition-all hover:-translate-y-0.5 cursor-pointer"
                    >
                      <span className="text-base font-semibold text-[#111827] tabular-nums">
                        {formatTime(f.hora_inicio)}
                      </span>
                      <FormatBadge formato={f.formato} tipoSala={f.tipo_sala} />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </article>

      {modalAbierto && (
        <SinopsisModal
          peliculaId={pelicula.pelicula_id}
          onClose={() => setModalAbierto(false)}
        />
      )}

      <TrailerModal
        isOpen={trailerAbierto}
        titulo={pelicula.titulo}
        trailerUrl={knownTrailer}
        onClose={() => setTrailerAbierto(false)}
      />

      {funcionPendiente && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090D16]/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-lg p-8 shadow-2xl">
            <h2 className="text-[#142B74] text-2xl font-bold text-center mb-3">
              ¿Estás seguro que deseas cambiar tu película?
            </h2>
            <p className="text-[#6B7280] text-center mb-7 text-sm">
              Al cambiar tu película, todos los productos en tu carrito se perderán automáticamente.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={confirmarCambio}
                className="w-full bg-[#142B74] hover:bg-[#1d3c9c] text-white font-semibold py-3.5 rounded-[5px] transition-colors text-sm cursor-pointer"
              >
                Aceptar
              </button>
              <button
                type="button"
                onClick={() => setFuncionPendiente(null)}
                className="w-full bg-[#F8FAFC] hover:bg-[#E5E7EB] text-[#111827] font-semibold py-3.5 rounded-[5px] border border-[#E5E7EB] transition-colors text-sm cursor-pointer"
              >
                Continuar compra
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
