import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAppStore } from "../store/useAppStore";
import { getCarrito } from "../api/endpoints";
import { getComplejoBySlug, getZoneHierarchy } from "../data/complejos";
import { ConfirmChangeComplexModal } from "./ConfirmChangeComplexModal";

export function ZoneSelectorModal() {
  const navigate = useNavigate();
  const isOpen = useAppStore((s) => s.isZoneModalOpen);
  const setIsOpen = useAppStore((s) => s.setIsZoneModalOpen);
  const complejoSlug = useAppStore((s) => s.complejoSlug);
  const setComplejoSlug = useAppStore((s) => s.setComplejoSlug);
  const favoriteComplexes = useAppStore((s) => s.favoriteComplexes);
  const toggleFavoriteComplex = useAppStore((s) => s.toggleFavoriteComplex);
  const carritoId = useAppStore((s) => s.carritoId);

  const activeComplex = getComplejoBySlug(complejoSlug);
  const [search, setSearch] = useState("");
  const [expandedState, setExpandedState] = useState(activeComplex.estado);
  const [expandedCity, setExpandedCity] = useState(activeComplex.ciudad);
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: carritoData } = useQuery({
    queryKey: ["carrito", carritoId],
    queryFn: () => getCarrito(carritoId!),
    enabled: !!carritoId,
  });

  useEffect(() => {
    if (isOpen) {
      const cx = getComplejoBySlug(complejoSlug);
      setExpandedState(cx.estado);
      setExpandedCity(cx.ciudad);
      setSearch("");
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen, complejoSlug]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pendingSlug) setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, pendingSlug, setIsOpen]);

  if (!isOpen) return null;

  const q = search.trim();
  const hierarchy = getZoneHierarchy(q);

  const applyComplexSelection = (slug: string, goCartelera: boolean) => {
    const hasItems = Boolean(carritoData?.items && carritoData.items.length > 0);
    if (carritoId && hasItems && slug !== complejoSlug) {
      setPendingSlug(slug);
      return;
    }
    setComplejoSlug(slug);
    if (goCartelera) {
      setIsOpen(false);
      navigate("/cartelera");
    }
  };

  const confirmPendingChange = () => {
    if (pendingSlug) {
      setComplejoSlug(pendingSlug);
      setPendingSlug(null);
      setIsOpen(false);
      navigate("/cartelera");
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[90] grid place-items-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="zone-modal-title"
      >
        <div
          className="absolute inset-0 bg-[#090D16]/72 backdrop-blur-[3px]"
          onClick={() => setIsOpen(false)}
        />

        <div
          className="relative z-10 w-full max-w-[560px] max-h-[82vh] bg-white rounded-2xl px-7 sm:px-9 pt-9 pb-6 flex flex-col shadow-2xl cp-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="absolute top-4 right-4 p-1.5 rounded-full text-[#111827] hover:bg-[#F8FAFC] hover:text-[#142B74] transition-colors cursor-pointer"
            aria-label="Cerrar selector de zona"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>

          <h2
            id="zone-modal-title"
            className="font-display text-[36px] font-extrabold tracking-tight uppercase text-center text-[#111827] mb-5 leading-none"
          >
            SELECCIONAR ZONA
          </h2>

          {/* Buscador limpio (sin sección Cercanos) */}
          <div className="relative flex items-center border border-[#374151] rounded-[2px] px-3 mb-5 bg-white focus-within:border-[#142B74] focus-within:ring-2 focus-within:ring-[#879FF1]/35 transition-all">
            <svg className="text-[#111827] shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.8-3.8" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Busca una zona, ciudad o cine"
              className="w-full border-0 outline-none py-2.5 px-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] bg-transparent"
            />
            {search.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  inputRef.current?.focus();
                }}
                className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                aria-label="Limpiar búsqueda"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Árbol jerárquico Estado → Ciudad → Cines (con corazón Mis Cines al lado) */}
          <div className="overflow-y-auto pr-2 flex-1 thin-scrollbar">
            {hierarchy.length === 0 ? (
              <p className="py-6 px-2 text-sm text-[#6B7280]">
                No se encontraron ciudades ni complejos para &ldquo;{q}&rdquo;.
              </p>
            ) : (
              hierarchy.map((stGroup) => {
                const isStateOpen = Boolean(q) || expandedState === stGroup.estado;
                return (
                  <div key={stGroup.estado} className="mb-0.5">
                    <button
                      type="button"
                      onClick={() => setExpandedState(isStateOpen && !q ? "" : stGroup.estado)}
                      aria-expanded={isStateOpen}
                      className={`w-full flex items-center justify-between py-3 px-1 text-[17px] text-[#111827] hover:text-[#142B74] transition-colors cursor-pointer text-left ${
                        isStateOpen ? "font-bold" : "font-normal"
                      }`}
                    >
                      <span>{stGroup.estado}</span>
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        className={`transition-transform duration-200 shrink-0 ${isStateOpen ? "rotate-180" : ""}`}
                      >
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </button>

                    {isStateOpen && (
                      <div className="pl-4 pb-1.5">
                        {stGroup.ciudades.map((cityGroup) => {
                          const isCityOpen = Boolean(q) || expandedCity === cityGroup.ciudad;
                          return (
                            <div key={cityGroup.ciudad}>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isCityOpen && !q) {
                                    setExpandedCity("");
                                  } else {
                                    setExpandedCity(cityGroup.ciudad);
                                    const firstCine = cityGroup.cines[0];
                                    if (firstCine && activeComplex.ciudad !== cityGroup.ciudad) {
                                      applyComplexSelection(firstCine.slug, false);
                                    }
                                  }
                                }}
                                aria-expanded={isCityOpen}
                                className={`w-full flex items-center justify-between py-2.5 px-1 text-[16px] text-[#111827] hover:text-[#142B74] transition-colors cursor-pointer text-left ${
                                  isCityOpen ? "font-bold" : "font-normal"
                                }`}
                              >
                                <span>{cityGroup.ciudad}</span>
                                <svg
                                  width="19"
                                  height="19"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  className={`transition-transform duration-200 shrink-0 ${isCityOpen ? "rotate-180" : ""}`}
                                >
                                  <path d="M6 9l6 6 6-6" />
                                </svg>
                              </button>

                              {isCityOpen && (
                                <div className="pt-1 pb-2.5 pl-1.5 flex flex-col gap-1">
                                  {cityGroup.cines.map((cx) => {
                                    const isFav = favoriteComplexes.includes(cx.slug);
                                    const isCurrent = cx.slug === complejoSlug;
                                    return (
                                      <div
                                        key={cx.slug}
                                        className="flex items-center gap-2.5 py-2 px-1.5 rounded hover:bg-[#F8FAFC] transition-colors"
                                      >
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            toggleFavoriteComplex(cx.slug);
                                          }}
                                          title={isFav ? "Quitar de Mis cines" : "Agregar a Mis cines"}
                                          aria-label={`${isFav ? "Quitar" : "Agregar"} ${cx.nombre} en Mis cines`}
                                          aria-pressed={isFav}
                                          className={`p-1 shrink-0 transition-transform hover:scale-110 cursor-pointer ${
                                            isFav ? "text-[#142B74]" : "text-[#111827] hover:text-[#142B74]"
                                          }`}
                                        >
                                          <svg
                                            width="20"
                                            height="20"
                                            viewBox="0 0 24 24"
                                            fill={isFav ? "currentColor" : "none"}
                                            stroke="currentColor"
                                            strokeWidth="1.9"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          >
                                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                                          </svg>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => applyComplexSelection(cx.slug, true)}
                                          className={`flex-1 text-left py-1 text-[16px] cursor-pointer transition-colors ${
                                            isCurrent
                                              ? "font-semibold text-[#142B74]"
                                              : "font-normal text-[#111827] hover:text-[#142B74]"
                                          }`}
                                        >
                                          {cx.nombre}
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <ConfirmChangeComplexModal
        isOpen={pendingSlug !== null}
        onConfirm={confirmPendingChange}
        onCancel={() => setPendingSlug(null)}
      />
    </>
  );
}
