import { useEffect, useCallback, useState } from "react";
import { usePelicula } from "../hooks/usePelicula";
import { TrailerModal } from "./TrailerModal";
import { findFallbackTrailerByTitle, formatDurationHuman } from "../data/catalogoHero";

interface Props {
  peliculaId: number | null;
  onClose: () => void;
}

export function SinopsisModal({ peliculaId, onClose }: Props) {
  const { data: pelicula, isLoading } = usePelicula(peliculaId);
  const [trailerAbierto, setTrailerAbierto] = useState(false);

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (trailerAbierto) setTrailerAbierto(false);
        else onClose();
      }
    },
    [onClose, trailerAbierto]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [handleKey]);

  const trailerUrl =
    pelicula?.trailer_url || (pelicula ? findFallbackTrailerByTitle(pelicula.titulo) : null);

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090D16]/75 backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          className="relative w-full max-w-4xl bg-white rounded-2xl overflow-hidden shadow-2xl border border-[#E5E7EB] max-h-[90vh] overflow-y-auto cp-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            id="btn-cerrar-sinopsis"
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 z-10 flex items-center gap-1.5 text-xs font-semibold text-white bg-[#111827]/75 hover:bg-[#142B74] rounded-full px-3.5 py-1.5 transition-colors cursor-pointer"
          >
            Cerrar ✕
          </button>

          {isLoading || !pelicula ? (
            <div className="flex items-center justify-center h-80">
              <div className="w-10 h-10 border-4 border-[#142B74] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              {/* Cabecera con banner oscuro */}
              <div className="relative h-56 sm:h-64 overflow-hidden bg-[#090D16]">
                {pelicula.banner_url ? (
                  <img
                    src={pelicula.banner_url}
                    alt=""
                    className="w-full h-full object-cover brightness-50"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#090D16] to-[#142B74]" />
                )}
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white to-transparent" />
              </div>

              {/* Cuerpo: póster + sinopsis */}
              <div className="flex flex-col sm:flex-row gap-7 px-6 sm:px-8 pb-8 -mt-24 relative z-10">
                <div className="shrink-0 w-32 sm:w-44 aspect-[2/3] rounded-[4px] overflow-hidden shadow-xl border border-[#E5E7EB] bg-[#F8FAFC] mx-auto sm:mx-0">
                  {pelicula.poster_url ? (
                    <img
                      src={pelicula.poster_url}
                      alt={pelicula.titulo}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#6B7280] text-xs">
                      Sin imagen
                    </div>
                  )}
                </div>

                <div className="flex-1 pt-4 sm:pt-20 min-w-0">
                  <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#111827] leading-tight">
                    {pelicula.titulo}
                  </h2>

                  <div className="flex flex-wrap items-center gap-2.5 mt-3">
                    <span className="bg-[#111827] text-white text-xs font-bold px-2.5 py-1 rounded-[2px]">
                      {pelicula.clasificacion}
                    </span>
                    <span className="bg-[#E5E7EB] text-[#111827] text-xs font-medium px-2.5 py-1 rounded-[2px]">
                      {formatDurationHuman(pelicula.duracion_min)}
                    </span>
                    {pelicula.genero && (
                      <span className="text-xs font-semibold text-[#142B74] uppercase tracking-wider">
                        {pelicula.genero}
                      </span>
                    )}
                  </div>

                  {trailerUrl && (
                    <div className="mt-5">
                      <button
                        id="btn-ver-trailer"
                        type="button"
                        onClick={() => setTrailerAbierto(true)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[3px] text-sm font-semibold text-white bg-[#142B74] hover:bg-[#1d3c9c] transition-colors cursor-pointer"
                      >
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                        Ver tráiler oficial
                      </button>
                    </div>
                  )}

                  <div className="mt-6">
                    <p className="text-xs font-bold text-[#142B74] uppercase tracking-wider mb-1.5">
                      Sinopsis
                    </p>
                    <p className="text-sm text-[#374151] leading-relaxed">
                      {pelicula.sinopsis || "Sinopsis no disponible."}
                    </p>
                  </div>
                </div>
              </div>

              {/* Dirección y reparto */}
              <div className="grid sm:grid-cols-2 gap-8 px-6 sm:px-8 pb-8 pt-5 border-t border-[#E5E7EB] bg-[#F8FAFC]">
                <div>
                  <p className="text-[11px] font-bold text-[#142B74] uppercase tracking-wider mb-3">
                    Dirección
                  </p>
                  {pelicula.director ? (
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#142B74] text-white flex items-center justify-center text-xs font-bold shrink-0">
                        {pelicula.director
                          .split(" ")
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")}
                      </div>
                      <span className="text-sm font-medium text-[#111827]">{pelicula.director}</span>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6B7280] italic">No disponible</p>
                  )}
                </div>

                <div>
                  <p className="text-[11px] font-bold text-[#142B74] uppercase tracking-wider mb-3">
                    Reparto principal
                  </p>
                  {pelicula.actores && pelicula.actores.length > 0 ? (
                    <div className="space-y-2">
                      {pelicula.actores.map((nombre) => (
                        <div key={nombre} className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-white border border-[#879FF1] text-[#142B74] flex items-center justify-center text-xs font-bold shrink-0">
                            {nombre
                              .split(" ")
                              .map((n) => n[0])
                              .slice(0, 2)
                              .join("")}
                          </div>
                          <span className="text-sm text-[#111827]">{nombre}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#6B7280] italic">No disponible</p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <TrailerModal
        isOpen={trailerAbierto}
        titulo={pelicula?.titulo || "Tráiler"}
        trailerUrl={trailerUrl}
        onClose={() => setTrailerAbierto(false)}
      />
    </>
  );
}
