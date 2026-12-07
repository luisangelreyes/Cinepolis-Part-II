import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, Link, useLocation, useNavigate } from "react-router-dom";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { HomePage } from "./pages/HomePage";
import { CarteleraPage } from "./pages/CarteleraPage";
import { PeliculaDetailPage } from "./pages/PeliculaDetailPage";
import { ClubPage } from "./pages/ClubPage";
import { SeatSelectionPage } from "./pages/SeatSelectionPage";
import { DulceriaPage } from "./pages/DulceriaPage";
import { AlimentosPage } from "./pages/AlimentosPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { TicketPage } from "./pages/TicketPage";
import { ExpiredPage } from "./pages/ExpiredPage";
import { CartTimer } from "./components/CartTimer";
import { CartSummary } from "./components/CartSummary";
import { CinepolisLogo } from "./components/CinepolisLogo";
import { ZoneSelectorModal } from "./components/ZoneSelectorModal";
import { useAppStore } from "./store/useAppStore";
import { getCarrito } from "./api/endpoints";
import { getComplejoBySlug } from "./data/complejos";

const queryClient = new QueryClient();

function CartButton({ overHero }: { overHero: boolean }) {
  const carritoId = useAppStore((s) => s.carritoId);
  const setIsCartOpen = useAppStore((s) => s.setIsCartOpen);

  const { data: carritoData } = useQuery({
    queryKey: ["carrito", carritoId],
    queryFn: () => getCarrito(carritoId!),
    enabled: !!carritoId,
  });

  if (!carritoId) return null;

  const totalItems =
    carritoData?.items?.reduce((acc: number, item: any) => acc + item.cantidad, 0) || 0;

  return (
    <button
      type="button"
      onClick={() => setIsCartOpen(true)}
      className={`relative p-1.5 rounded-full transition-colors cursor-pointer ${
        overHero
          ? "text-white hover:bg-white/15"
          : "text-[#142B74] hover:bg-[#F8FAFC]"
      }`}
      aria-label="Abrir carrito"
      title="Tu carrito"
    >
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
      {totalItems > 0 && (
        <span className="absolute -top-0.5 -right-0.5 bg-[#142B74] border border-white text-white text-[10px] font-bold h-4 min-w-4 px-1 rounded-full flex items-center justify-center">
          {totalItems}
        </span>
      )}
    </button>
  );
}

function CartDrawer() {
  const isCartOpen = useAppStore((s) => s.isCartOpen);
  const setIsCartOpen = useAppStore((s) => s.setIsCartOpen);
  const carritoId = useAppStore((s) => s.carritoId);

  if (!carritoId) return null;

  return (
    <>
      {isCartOpen && (
        <div
          className="fixed inset-0 bg-[#090D16]/60 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setIsCartOpen(false)}
        />
      )}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-[400px] z-50 transform transition-transform duration-300 ease-in-out ${
          isCartOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="h-full bg-white shadow-2xl overflow-hidden flex flex-col p-4 pt-6 sm:p-6 border-l border-[#E5E7EB]">
          <CartSummary onClose={() => setIsCartOpen(false)} />
        </div>
      </div>
    </>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const complejoSlug = useAppStore((s) => s.complejoSlug);
  const setIsZoneModalOpen = useAppStore((s) => s.setIsZoneModalOpen);
  const searchQuery = useAppStore((s) => s.searchQuery);
  const setSearchQuery = useAppStore((s) => s.setSearchQuery);

  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isHome = location.pathname === "/";
  const isTicketPage = location.pathname === "/ticket";
  const overHero = isHome && !scrolled;
  const activeComplejo = getComplejoBySlug(complejoSlug);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY >= 420);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [location.pathname]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const params = new URLSearchParams(location.search);
  const activeFiltro = params.get("filtro") || "";

  const goNavFilter = (tab: string) => {
    if (tab === "cartelera") {
      navigate("/");
    } else if (tab === "dulceria") {
      navigate("/alimentos");
    } else if (tab === "preventas") {
      if (location.pathname !== "/") {
        navigate("/#section-preventa");
        setTimeout(() => {
          document.getElementById("section-preventa")?.scrollIntoView({ behavior: "smooth" });
        }, 120);
      } else {
        document.getElementById("section-preventa")?.scrollIntoView({ behavior: "smooth" });
      }
    } else if (tab === "imax") {
      navigate("/?filtro=imax");
      setTimeout(() => {
        document.getElementById("cartelera-anchor")?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    } else if (tab === "vip") {
      navigate("/?filtro=vip");
      setTimeout(() => {
        document.getElementById("cartelera-anchor")?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#111827]">
      <CartTimer />
      <CartDrawer />
      <ZoneSelectorModal />

      {!isTicketPage && (
        <header
          className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
            overHero
              ? "border-b border-transparent bg-gradient-to-b from-[#090D16]/85 via-[#090D16]/35 to-transparent text-white"
              : "bg-white border-b border-[#E5E7EB] text-[#111827]"
          }`}
        >
          <div className="max-w-[1480px] mx-auto h-[68px] px-4 sm:px-8 flex items-center justify-between gap-4">
            {/* Izquierda: Logo oficial + Navegación limpia + Buscador */}
            <div className="flex items-center gap-6">
              <Link
                to="/"
                onClick={() => setSearchQuery("")}
                className={`inline-flex items-center transition-colors ${
                  overHero ? "text-white" : "text-[#142B74]"
                }`}
                aria-label="Cinépolis Inicio"
              >
                <CinepolisLogo className="h-7 w-auto block" />
              </Link>

              <nav className="hidden lg:flex items-center gap-5" aria-label="Navegación principal">
                {[
                  { key: "cartelera", label: "Cartelera", active: isHome && !activeFiltro },
                  { key: "dulceria", label: "Dulcería", active: location.pathname === "/alimentos" || location.pathname === "/carrito" },
                  { key: "preventas", label: "Preventas", active: false },
                  { key: "imax", label: "IMAX", active: isHome && activeFiltro === "imax" },
                  { key: "vip", label: "VIP", active: isHome && activeFiltro === "vip" },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => goNavFilter(item.key)}
                    className={`relative py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                      overHero
                        ? "text-white hover:text-[#879FF1]"
                        : item.active
                        ? "text-[#142B74]"
                        : "text-[#111827] hover:text-[#142B74]"
                    }`}
                  >
                    {item.label}
                    {item.active && (
                      <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#879FF1]" />
                    )}
                  </button>
                ))}
              </nav>

              {/* Buscador expandible */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = !searchOpen;
                    setSearchOpen(next);
                    if (next) setTimeout(() => searchInputRef.current?.focus(), 40);
                  }}
                  className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                    overHero
                      ? "text-white hover:bg-white/15"
                      : "text-[#111827] hover:bg-[#F8FAFC] hover:text-[#142B74]"
                  }`}
                  aria-label="Buscar película"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-3.5-3.5" />
                  </svg>
                </button>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    if (location.pathname !== "/" && location.pathname !== "/cartelera") {
                      navigate("/");
                    }
                  }}
                  placeholder="Buscar película..."
                  aria-label="Buscar película"
                  className={`border-0 border-b-[1.5px] border-[#879FF1] bg-transparent text-sm outline-none transition-all duration-300 ${
                    overHero
                      ? "text-white placeholder:text-white/65"
                      : "text-[#111827] placeholder:text-[#9CA3AF]"
                  } ${
                    searchOpen || searchQuery
                      ? "w-40 sm:w-48 opacity-100 py-1 px-1.5"
                      : "w-0 opacity-0 p-0 pointer-events-none"
                  }`}
                />
              </div>
            </div>

            {/* Derecha: Botón limpio de ciudad (abre ventana SELECCIONAR ZONA) + Carrito + Perfil/Club */}
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setIsZoneModalOpen(true)}
                className={`inline-flex items-center gap-2 py-1.5 px-1 text-sm font-medium transition-colors cursor-pointer group ${
                  overHero
                    ? "text-white hover:text-[#879FF1]"
                    : "text-[#111827] hover:text-[#142B74]"
                }`}
                aria-haspopup="dialog"
              >
                <span>{activeComplejo.ciudad}</span>
                <span
                  className={`w-6 h-6 rounded-full border grid place-items-center transition-all group-hover:border-[#879FF1] ${
                    overHero ? "border-white/55" : "border-[#374151]"
                  }`}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </span>
              </button>

              <CartButton overHero={overHero} />

              <button
                type="button"
                onClick={() => navigate("/club")}
                className={`p-1 transition-opacity hover:opacity-80 cursor-pointer ${
                  overHero ? "text-white" : "text-[#142B74]"
                }`}
                aria-label="Club Cinépolis / Mi cuenta"
                title="Club Cinépolis"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="12" cy="12" r="9.5" />
                  <circle cx="12" cy="9.5" r="3" />
                  <path d="M6.8 18.8a6 6 0 0 1 10.4 0" />
                </svg>
              </button>
            </div>
          </div>
        </header>
      )}

      <main className={!isHome && !isTicketPage ? "pt-[68px]" : ""}>{children}</main>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/cartelera" element={<CarteleraPage />} />
            <Route path="/pelicula/:peliculaKey" element={<PeliculaDetailPage />} />
            <Route path="/club" element={<ClubPage />} />
            <Route path="/funcion/:funcionId/asientos" element={<SeatSelectionPage />} />
            <Route path="/carrito" element={<DulceriaPage />} />
            <Route path="/alimentos" element={<AlimentosPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/ticket" element={<TicketPage />} />
            <Route path="/expired" element={<ExpiredPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
