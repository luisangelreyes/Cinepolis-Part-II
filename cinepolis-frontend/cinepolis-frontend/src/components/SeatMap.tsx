import { useMemo } from "react";
import type { AsientoAPI } from "../types/api";

interface Props {
  mapa: Record<string, AsientoAPI[]>;
  seleccionados: Set<number>;
  onToggle: (asiento: AsientoAPI) => void;
}

interface AsientoPosicionado extends AsientoAPI {
  x: number;
  y: number;
  fila: string;
  numeroLogico: number;
}

const SIDE_PADDING = 80;

function construirLayout(mapa: Record<string, AsientoAPI[]>) {
  const filas = Object.keys(mapa).sort();
  const posiciones: AsientoPosicionado[] = [];

  const ASIENTO_SIZE = 27;
  const GAP_X = 9;
  const GAP_Y = 11;

  let minCol = Infinity;
  let maxCol = -Infinity;

  Object.values(mapa).forEach((asientos) => {
    asientos.forEach((a) => {
      if (a.columna < minCol) minCol = a.columna;
      if (a.columna > maxCol) maxCol = a.columna;
    });
  });

  const numCols = maxCol - minCol + 1;
  const gridWidth = numCols * ASIENTO_SIZE + (numCols - 1) * GAP_X;
  const VIEW_W = gridWidth + SIDE_PADDING * 2;
  const startX = SIDE_PADDING;
  const startY = 82;

  filas.forEach((fila, i) => {
    const asientos = mapa[fila];
    const y = startY + i * (ASIENTO_SIZE + GAP_Y);

    const asientosConX = asientos.map((asiento) => {
      const x = startX + (maxCol - asiento.columna) * (ASIENTO_SIZE + GAP_X);
      return { ...asiento, x, y, fila };
    });

    asientosConX.sort((a, b) => b.x - a.x);

    asientosConX.forEach((asiento, index) => {
      posiciones.push({ ...asiento, numeroLogico: index + 1 });
    });
  });

  const alturaTotal = startY + filas.length * (ASIENTO_SIZE + GAP_Y) + 56;
  return { posiciones, filas, alturaTotal, startX, startY, ASIENTO_SIZE, GAP_Y, VIEW_W };
}

export function SeatMap({ mapa, seleccionados, onToggle }: Props) {
  const { posiciones, filas, alturaTotal, startX, startY, ASIENTO_SIZE, GAP_Y, VIEW_W } = useMemo(
    () => construirLayout(mapa),
    [mapa]
  );

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${VIEW_W} ${alturaTotal}`}
        className="w-full h-auto select-none min-w-[340px]"
        role="img"
        aria-label="Mapa de la sala"
      >
        {/* Barra de pantalla en azul acento #879FF1 del Brand Book */}
        <path
          d={`M ${startX - 36} 34 L ${VIEW_W - startX + 36} 34`}
          fill="none"
          stroke="#879FF1"
          strokeWidth={5}
          strokeLinecap="round"
        />
        <text
          x={VIEW_W / 2}
          y={21}
          textAnchor="middle"
          fill="#6B7280"
          fontSize={12}
          letterSpacing={5}
          fontFamily="var(--font-body)"
          fontWeight={600}
        >
          PANTALLA
        </text>

        {/* Etiquetas de fila */}
        {filas.map((fila, i) => {
          const y = startY + i * (ASIENTO_SIZE + GAP_Y) + ASIENTO_SIZE / 2 + 5;
          return (
            <text
              key={`label-${fila}`}
              x={startX - 30}
              y={y}
              fontFamily="var(--font-body)"
              fontSize={13}
              fontWeight={600}
              fill="#6B7280"
              textAnchor="middle"
            >
              {fila}
            </text>
          );
        })}

        {/* Asientos */}
        {posiciones.map((a) => {
          const estaSeleccionado = seleccionados.has(a.asiento_id);
          const clickeable = a.estado === "disponible" || estaSeleccionado;
          const esAccesible = (a.tipo || "").toLowerCase().includes("silla") || (a.tipo || "").toLowerCase().includes("discap");

          let rectFill = "#FFFFFF";
          let rectStroke = esAccesible ? "#879FF1" : "#D1D5DB";
          let textFill = "#111827";

          if (estaSeleccionado) {
            rectFill = "#142B74";
            rectStroke = "#142B74";
            textFill = "#FFFFFF";
          } else if (a.estado !== "disponible") {
            rectFill = "#E5E7EB";
            rectStroke = "#E5E7EB";
            textFill = "#9CA3AF";
          }

          return (
            <g
              key={a.asiento_id}
              transform={`translate(${a.x}, ${a.y})`}
              onClick={() => clickeable && onToggle(a)}
              style={{ cursor: clickeable ? "pointer" : "not-allowed" }}
              tabIndex={clickeable ? 0 : -1}
              role="button"
              aria-label={`Asiento ${a.etiqueta}, ${estaSeleccionado ? "seleccionado" : a.estado}`}
              onKeyDown={(e) => {
                if (clickeable && (e.key === "Enter" || e.key === " ")) onToggle(a);
              }}
            >
              <rect
                x={0}
                y={0}
                width={ASIENTO_SIZE}
                height={ASIENTO_SIZE}
                rx={4}
                fill={rectFill}
                stroke={rectStroke}
                strokeWidth={1.6}
                strokeDasharray={esAccesible && !estaSeleccionado ? "3 2" : undefined}
              />
              <text
                x={ASIENTO_SIZE / 2}
                y={ASIENTO_SIZE / 2 + 4}
                textAnchor="middle"
                fontSize={11}
                fontFamily="var(--font-body)"
                fontWeight="600"
                fill={textFill}
                pointerEvents="none"
              >
                {a.numeroLogico}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap gap-5 justify-center mt-5 text-xs text-[#6B7280]">
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3.5 h-3.5 rounded-[3px] bg-white border-[1.5px] border-[#D1D5DB]" />
          <span>Disponible</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3.5 h-3.5 rounded-[3px] bg-[#142B74] border-[1.5px] border-[#142B74]" />
          <span>Seleccionado</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3.5 h-3.5 rounded-[3px] bg-[#E5E7EB] border-[1.5px] border-[#E5E7EB]" />
          <span>Ocupado</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3.5 h-3.5 rounded-[3px] bg-white border-[1.5px] border-dashed border-[#879FF1]" />
          <span>Silla de ruedas</span>
        </div>
      </div>
    </div>
  );
}
