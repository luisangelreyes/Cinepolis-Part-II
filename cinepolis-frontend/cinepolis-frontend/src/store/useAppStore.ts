import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AppState {
  complejoSlug: string;
  favoriteComplexes: string[];
  isZoneModalOpen: boolean;
  searchQuery: string;
  carritoId: number | null;
  carritoFuncionId: number | null;
  carritoModoAlimentos: boolean;
  isCartOpen: boolean;
  socioId: number | null;
  setComplejoSlug: (slug: string) => void;
  toggleFavoriteComplex: (slug: string) => void;
  setIsZoneModalOpen: (open: boolean) => void;
  setSearchQuery: (q: string) => void;
  setCarritoId: (id: number | null, funcionId?: number | null) => void;
  setCarritoModoAlimentos: (modo: boolean) => void;
  setIsCartOpen: (open: boolean) => void;
  setSocioId: (id: number | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // El Dorado Veracruz por default (complejo_id 19 en BD Vision)
      complejoSlug: "cinepolis-el-dorado-veracruz",
      favoriteComplexes: ["cinepolis-el-dorado-veracruz", "cinepolis-las-americas-veracruz"],
      isZoneModalOpen: false,
      searchQuery: "",
      carritoId: null,
      carritoFuncionId: null,
      carritoModoAlimentos: false,
      isCartOpen: false,
      socioId: null,
      setComplejoSlug: (slug) =>
        set((state) => {
          if (state.complejoSlug !== slug) {
            return {
              complejoSlug: slug,
              carritoId: null,
              carritoFuncionId: null,
              carritoModoAlimentos: false,
            };
          }
          return { complejoSlug: slug };
        }),
      toggleFavoriteComplex: (slug) =>
        set((state) => {
          const exists = state.favoriteComplexes.includes(slug);
          return {
            favoriteComplexes: exists
              ? state.favoriteComplexes.filter((s) => s !== slug)
              : [...state.favoriteComplexes, slug],
          };
        }),
      setIsZoneModalOpen: (open) => set({ isZoneModalOpen: open }),
      setSearchQuery: (q) => set({ searchQuery: q }),
      setCarritoId: (id, funcionId) =>
        set({ carritoId: id, carritoFuncionId: funcionId ?? null }),
      setCarritoModoAlimentos: (modo) => set({ carritoModoAlimentos: modo }),
      setIsCartOpen: (open) => set({ isCartOpen: open }),
      setSocioId: (id) => set({ socioId: id }),
    }),
    {
      name: "cinepolis-app-store",
      partialize: (state) => ({
        complejoSlug: state.complejoSlug,
        favoriteComplexes: state.favoriteComplexes,
        carritoId: state.carritoId,
        carritoFuncionId: state.carritoFuncionId,
        carritoModoAlimentos: state.carritoModoAlimentos,
        socioId: state.socioId,
      }),
    }
  )
);
