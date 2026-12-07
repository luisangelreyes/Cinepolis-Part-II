import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { SelectorFecha } from "../components/SelectorFecha";
import { buildFallbackDates, toISODate } from "../utils/dates";
import { PeliculaCard } from "../components/PeliculaCard";
import { ConfirmChangeComplexModal } from "../components/ConfirmChangeComplexModal";
import { useCartelera, useFechasCartelera } from "../hooks/useCartelera";
import { useAppStore } from "../store/useAppStore";
import { getCarrito } from "../api/endpoints";
import { COMPLEJOS, getComplejoBySlug, getComplejosByCiudad } from "../data/complejos";

export function CarteleraPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const modo = params.get("modo") || "";
  const isMisCines = modo === "mis-cines";
  const isPorComenzar = modo === "por-comenzar";

  const [fecha, setFecha] = useState(toISODate(new Date()));
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);

  const complejoSlug = useAppStore((s) => s.complejoSlug);
  const setComplejoSlug = useAppStore((s) => s.setComplejoSlug);
  const favoriteComplexes = useAppStore((s) => s.favoriteComplexes);
  const setIsZoneModalOpen = useAppStore((s) => s.setIsZoneModalOpen);
  const searchQuery = useAppStore((s) => s.searchQuery);
  const carritoId = useAppStore((s) => s.carritoId);

  const activeComplejo = getComplejoBySlug(complejoSlug);

  // Si estamos en modo "mis-cines" y el cine activo no está entre favoritos, ajustamos al primer favorito
  useEffect(() => {
    if (isMisCines && favoriteComplexes.length > 0 && !favoriteComplexes.includes(complejoSlug)) {
      setComplejoSlug(favoriteComplexes[0]);
    }
  }, [isMisCines, favoriteComplexes, complejoSlug, setComplejoSlug]);

  const { data: fechas, isLoading: isFechasLoading } = useFechasCartelera(complejoSlug);

  const { data: carritoData } = useQuery({
    queryKey: ["carrito", carritoId],
    queryFn: () => getCarrito(carritoId!),
    enabled: !!carritoId,
  });

  useEffect(() => {
    if (isPorComenzar) {
      setFecha(toISODate(new Date()));
      return;
    }
    if (fechas && fechas.length > 0 && !fechas.includes(fecha)) {
      setFecha(fechas[0]);
    }
  }, [fechas, fecha, isPorComenzar]);

  const { data, isLoading, isError, error } = useCartelera(complejoSlug, fecha);

  const handleSelectComplex = (slug: string) => {
    if (slug === complejoSlug) return;
    const hasItems = Boolean(carritoData?.items && carritoData.items.length > 0);
    if (carritoId && hasItems) {
      setPendingSlug(slug);
    } else {
      setComplejoSlug(slug);
    }
  };

  const confirmComplexChange = () => {
    if (pendingSlug) {
      setComplejoSlug(pendingSlug);
      setPendingSlug(null);
    }
  };

  // Complejos visibles: solo los de la ciudad seleccionada (o solo Mis Cines cuando modo=mis-cines)
  const visibleComplexes = useMemo(() => {
    if (isMisCines && favoriteComplexes.length > 0) {
      return COMPLEJOS.filter((c) => favoriteComplexes.includes(c.slug));
    }
    return getComplejosByCiudad(activeComplejo.ciudad);
  }, [isMisCines, favoriteComplexes, activeComplejo.ciudad]);

  const fechasParaMostrar = fechas && fechas.length > 0 ? fechas : buildFallbackDates(8);

  // Filtrado por hora actual, modo "A punto de comenzar" y búsqueda por título
  const peliculasActivas = useMemo(() => {
    if (!data?.peliculas) return [];
    const now = new Date();
    const [y, m, d] = fecha.split("-").map(Number);
    const q = searchQuery.trim().toLowerCase();

    return data.peliculas
      .filter((p) => !q || p.titulo.toLowerCase().includes(q))
      .map((p) => {
        let funcionesActivas = p.funciones.filter((f) => {
          const [h, min] = f.hora_inicio.split(":").map(Number);
          const functionTime = new Date(y, m - 1, d, h, min);
          const hideTime = new Date(functionTime.getTime() + 15 * 60000);
          return hideTime >= now;
        });

        if (isPorComenzar && funcionesActivas.length > 0) {
          const limitSoon = new Date(now.getTime() + 150 * 60000);
          const soon = funcionesActivas.filter((f) => {
            const [h, min] = f.hora_inicio.split(":").map(Number);
            const functionTime = new Date(y, m - 1, d, h, min);
            return functionTime <= limitSoon;
          });
          funcionesActivas = soon.length > 0 ? soon : funcionesActivas.slice(0, 1);
        }

        return { ...p, funciones: funcionesActivas };
      })
      .filter((p) => p.funciones.length > 0);
  }, [data, fecha, searchQuery, isPorComenzar]);

  return (
    <div className="pt-4 pb-16 cp-fade-in">
      {/* Encabezado limpio sin saturación de texto */}
      <div className="max-w-[1480px] mx-auto px-4 sm:px-8 pt-2 pb-6">
        <div className="mb-3.5">
          <button
            type="button"
            onClick={() => navigate("/")}
            aria-label="Volver al inicio"
            className="py-1 text-[#111827] hover:text-[#142B74] transition-all hover:-translate-x-1 inline-flex items-center cursor-pointer"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
          </button>
        </div>

        <h1 className="font-display text-[clamp(32px,3.8vw,44px)] font-extrabold leading-[1.04] tracking-[0.01em] uppercase text-[#111827] mb-6">
          {isMisCines && favoriteComplexes.length > 0
            ? "MIS CINES FAVORITOS"
            : `CARTELERA DE ${activeComplejo.ciudad.toUpperCase()}`}
        </h1>

        <p className="text-base text-[#111827] mb-4">
          Mostrando cartelera de <strong className="font-bold">Cinépolis {activeComplejo.nombre}</strong>
        </p>

        {/* Pestañas rectangulares: únicamente los cines de esa ciudad */}
        <div className="flex flex-wrap gap-2.5" role="tablist" aria-label="Seleccionar complejo">
          {visibleComplexes.map((cx) => {
            const active = cx.slug === complejoSlug;
            return (
              <button
                key={cx.slug}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectComplex(cx.slug)}
                className={`py-3.5 px-6 rounded-[2px] border text-sm tracking-[0.03em] uppercase transition-all cursor-pointer ${
                  active
                    ? "bg-[#142B74] border-[#142B74] text-white font-semibold"
                    : "bg-white border-[#374151] text-[#111827] font-medium hover:border-[#142B74] hover:ring-2 hover:ring-[#879FF1]/30"
                }`}
              >
                {cx.nombre}
              </button>
            );
          })}
        </div>
      </div>

      {/* Franja gris de fechas a ancho completo */}
      <div className="w-full bg-[#EFEFEF] pt-4 pb-3.5">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-8">
          {isFechasLoading && !fechas ? (
            <div className="h-12 bg-white/60 animate-pulse rounded-[2px]" />
          ) : (
            <SelectorFecha
              fechaSeleccionada={fecha}
              fechasDisponibles={fechasParaMostrar}
              onSelect={(nuevaFecha) => {
                setFecha(nuevaFecha);
                if (isPorComenzar && nuevaFecha !== toISODate(new Date())) {
                  navigate("/cartelera");
                }
              }}
            />
          )}
        </div>
      </div>

      <div className="w-full mt-3 border-t border-[#9CA3AF]" />

      {/* Listado de todas las películas y horarios del cine */}
      <div className="max-w-[1480px] mx-auto px-4 sm:px-8 pt-2">
        {isPorComenzar && (
          <div className="mt-5 mb-1 px-4 py-3 bg-[#F8FAFC] border-l-[3px] border-[#142B74] rounded-r flex flex-wrap items-center justify-between gap-3 text-sm text-[#111827]">
            <span>
              Mostrando funciones <strong>a punto de comenzar</strong> hoy en Cinépolis {activeComplejo.nombre}.
            </span>
            <button
              type="button"
              onClick={() => navigate("/cartelera")}
              className="border border-[#E5E7EB] hover:border-[#142B74] text-[#142B74] font-semibold text-xs px-3 py-1.5 rounded-[3px] cursor-pointer"
            >
              Ver todos los horarios
            </button>
          </div>
        )}

        {isLoading && (
          <div className="py-12 space-y-8">
            {[1, 2, 3].map((n) => (
              <div key={n} className="grid grid-cols-[120px_1fr] sm:grid-cols-[158px_1fr] gap-8 py-6 border-b border-[#E5E7EB]">
                <div className="aspect-[2/3] bg-[#F8FAFC] animate-pulse rounded-[2px]" />
                <div className="space-y-4">
                  <div className="h-10 w-72 bg-[#F8FAFC] animate-pulse rounded" />
                  <div className="h-6 w-48 bg-[#F8FAFC] animate-pulse rounded" />
                  <div className="flex gap-3 pt-2">
                    <div className="h-14 w-40 bg-[#F8FAFC] animate-pulse rounded" />
                    <div className="h-14 w-40 bg-[#F8FAFC] animate-pulse rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {isError && (
          <div className="my-8 border border-[#E5E7EB] border-l-[3px] border-l-[#DC2626] bg-[#F8FAFC] rounded-r p-5 text-sm">
            <p className="text-[#111827] font-semibold mb-1">
              No se pudo conectar con la cartelera en vivo del servidor.
            </p>
            <p className="text-[#6B7280]">{(error as Error).message}</p>
          </div>
        )}

        {data && !isLoading && peliculasActivas.length === 0 && (
          <div className="my-10 border border-dashed border-[#D1D5DB] rounded-[4px] p-10 text-center bg-[#F8FAFC]">
            <p className="text-[#111827] font-medium mb-2">
              No hay funciones programadas disponibles para esta fecha en <strong>Cinépolis {activeComplejo.nombre}</strong>.
            </p>
            <p className="text-sm text-[#6B7280] mb-5">
              Prueba seleccionando otra fecha arriba o elige otro cine desde el selector de zona.
            </p>
            <button
              type="button"
              onClick={() => setIsZoneModalOpen(true)}
              className="bg-[#142B74] hover:bg-[#1d3c9c] text-white text-sm font-semibold px-5 py-2.5 rounded-[3px] transition-colors cursor-pointer"
            >
              Seleccionar otro cine
            </button>
          </div>
        )}

        <div className="flex flex-col">
          {peliculasActivas.map((p) => (
            <PeliculaCard key={p.pelicula_id} pelicula={p} />
          ))}
        </div>
      </div>

      <ConfirmChangeComplexModal
        isOpen={pendingSlug !== null}
        onConfirm={confirmComplexChange}
        onCancel={() => setPendingSlug(null)}
      />
    </div>
  );
}
