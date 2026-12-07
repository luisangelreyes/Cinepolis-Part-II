interface ConfirmChangeComplexModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmChangeComplexModal({
  isOpen,
  onConfirm,
  onCancel,
}: ConfirmChangeComplexModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#090D16]/72 backdrop-blur-sm"
        onClick={onCancel}
      />

      <div className="relative bg-white text-[#111827] rounded-2xl p-8 max-w-lg w-full text-center shadow-2xl border border-[#E5E7EB] cp-fade-in">
        <h2 className="font-display text-3xl font-extrabold uppercase text-[#142B74] mb-3">
          ¿Comenzar una nueva orden?
        </h2>

        <p className="text-[#6B7280] text-sm mb-7">
          Al cambiar de complejo se vaciarán los artículos actuales de tu carrito.
        </p>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onConfirm}
            className="w-full bg-[#142B74] hover:bg-[#1d3c9c] text-white font-semibold py-3.5 rounded-[5px] transition-colors text-sm cursor-pointer"
          >
            Aceptar y cambiar de cine
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="w-full bg-white hover:bg-[#F8FAFC] text-[#111827] font-semibold py-3.5 rounded-[5px] border border-[#E5E7EB] transition-colors text-sm cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
