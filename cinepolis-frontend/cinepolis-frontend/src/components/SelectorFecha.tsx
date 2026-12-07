import { toISODate } from "../utils/dates";

interface Props {
  fechaSeleccionada: string;
  fechasDisponibles: string[];
  onSelect: (fecha: string) => void;
}

const DIAS_CORTOS = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
const MESES_CORTOS = [
  "ENE.", "FEB.", "MAR.", "ABR.", "MAY.", "JUN.",
  "JUL.", "AGO.", "SEP.", "OCT.", "NOV.", "DIC.",
];

function parseDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function SelectorFecha({ fechaSeleccionada, fechasDisponibles, onSelect }: Props) {
  const hoyDate = parseDate(toISODate(new Date()));

  return (
    <div className="flex gap-2.5 overflow-x-auto pb-2 thin-scrollbar" role="tablist" aria-label="Seleccionar fecha">
      {fechasDisponibles.map((iso) => {
        const d = parseDate(iso);
        const activo = iso === fechaSeleccionada;

        const diffDays = Math.round((d.getTime() - hoyDate.getTime()) / (1000 * 60 * 60 * 24));
        const dd = String(d.getDate()).padStart(2, "0");
        let label = `${DIAS_CORTOS[d.getDay()]} ${dd} ${MESES_CORTOS[d.getMonth()]}`;
        if (diffDays === 0) label = "HOY";
        else if (diffDays === 1) label = "MAÑANA";

        return (
          <button
            key={iso}
            type="button"
            role="tab"
            aria-selected={activo}
            onClick={() => onSelect(iso)}
            className={`flex-none py-3 px-5 rounded-[2px] border text-[13px] tracking-[0.02em] uppercase whitespace-nowrap transition-all cursor-pointer ${
              activo
                ? "bg-[#142B74] border-[#142B74] text-white font-semibold"
                : "bg-white/45 hover:bg-white border-[#6B7280] hover:border-[#142B74] text-[#111827] font-medium"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
