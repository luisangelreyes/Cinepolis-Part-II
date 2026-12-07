import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { useAppStore } from "../store/useAppStore";
import { getComplejoBySlug } from "../data/complejos";

export function ClubPage() {
  const navigate = useNavigate();
  const complejoSlug = useAppStore((s) => s.complejoSlug);
  const activeComplejo = getComplejoBySlug(complejoSlug);

  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [registrado, setRegistrado] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !correo.trim()) return;
    setRegistrado(true);
  };

  return (
    <div className="max-w-[1480px] mx-auto px-4 sm:px-8 pt-6 pb-16 cp-fade-in">
      <div className="mb-5">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="text-sm font-medium text-[#6B7280] hover:text-[#142B74] transition-colors cursor-pointer"
        >
          ← Volver al inicio
        </button>
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-9 items-start max-w-5xl">
        <div className="border border-[#E5E7EB] rounded-[6px] p-7 bg-white">
          <h1 className="font-display text-[32px] font-extrabold uppercase text-[#142B74] leading-none mb-2">
            ÚNETE A CLUB CINÉPOLIS
          </h1>
          <p className="text-sm text-[#6B7280] mb-6">
            Acumula puntos en cada compra de taquilla y dulcería, disfruta Martes 2×1 y beneficios exclusivos en tus complejos favoritos.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label htmlFor="club-name" className="block text-xs font-semibold text-[#6B7280] mb-1.5">
                Nombre completo
              </label>
              <input
                id="club-name"
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Luis Mendoza"
                className="w-full border-[1.5px] border-[#E5E7EB] focus:border-[#142B74] focus:ring-2 focus:ring-[#879FF1]/35 rounded-[4px] px-3 py-2.5 text-sm outline-none"
              />
            </div>

            <div>
              <label htmlFor="club-email" className="block text-xs font-semibold text-[#6B7280] mb-1.5">
                Correo electrónico
              </label>
              <input
                id="club-email"
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="correo@ejemplo.com"
                className="w-full border-[1.5px] border-[#E5E7EB] focus:border-[#142B74] focus:ring-2 focus:ring-[#879FF1]/35 rounded-[4px] px-3 py-2.5 text-sm outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1.5">
                Tu cine preferido
              </label>
              <input
                type="text"
                readOnly
                value={`Cinépolis ${activeComplejo.nombre} (${activeComplejo.ciudad})`}
                className="w-full border border-[#E5E7EB] bg-[#F8FAFC] rounded-[4px] px-3 py-2.5 text-sm text-[#374151] outline-none"
              />
            </div>

            <button
              type="submit"
              className="mt-2 w-full bg-[#142B74] hover:bg-[#1d3c9c] text-white font-semibold py-3.5 px-5 rounded-[5px] text-sm transition-colors cursor-pointer"
            >
              Crear tarjeta digital gratis
            </button>
          </form>
        </div>

        <aside className="border border-[#E5E7EB] rounded-[6px] p-6 bg-[#F8FAFC] lg:sticky lg:top-24">
          {!registrado ? (
            <>
              <div className="font-display text-2xl font-extrabold uppercase text-[#111827] mb-1">
                NIVEL FAN
              </div>
              <div className="text-[13px] text-[#6B7280] mb-4">
                Membresía digital sin costo
              </div>
              <div className="flex justify-between text-sm py-2 border-b border-[#E5E7EB]">
                <span>Puntos por compra</span>
                <strong>5%</strong>
              </div>
              <div className="flex justify-between text-sm py-2 border-b border-[#E5E7EB]">
                <span>Martes 2×1</span>
                <strong>Incluido</strong>
              </div>
              <div className="flex justify-between text-sm py-2 border-b border-[#E5E7EB]">
                <span>Combo cumpleaños</span>
                <strong>Incluido</strong>
              </div>
            </>
          ) : (
            <>
              <div className="font-display text-2xl font-extrabold uppercase text-[#142B74] mb-1">
                ¡BIENVENIDO, {nombre.trim()}!
              </div>
              <div className="text-[13px] text-[#6B7280] mb-4">
                Tarjeta Club Cinépolis activa · Nivel Fan
              </div>
              <div className="flex justify-between text-sm py-2 border-b border-[#E5E7EB]">
                <span>Cine preferido</span>
                <strong className="text-right">{activeComplejo.nombre}</strong>
              </div>
              <div className="flex justify-between text-sm py-2 border-b border-[#E5E7EB]">
                <span>Número de socio</span>
                <strong className="font-mono">9904 2810 4412</strong>
              </div>
              <div className="mt-4 pt-4 border-t border-dashed border-[#879FF1] flex items-center justify-between gap-3">
                <div>
                  <strong className="text-[#142B74] text-xs block">MEMBRESÍA ACTIVA</strong>
                  <span className="text-xs text-[#6B7280]">Escanea en taquilla o dulcería</span>
                </div>
                <div className="bg-white p-1.5 border border-[#E5E7EB] rounded">
                  <QRCodeSVG value={`CLUB-CP-${correo}`} size={56} />
                </div>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
