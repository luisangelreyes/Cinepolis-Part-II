import { useEffect } from "react";

interface TrailerModalProps {
  isOpen: boolean;
  titulo: string;
  trailerUrl: string | null;
  onClose: () => void;
}

function getYouTubeEmbed(url: string): string | null {
  const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([^&?/]+)/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`;
  return null;
}

export function TrailerModal({ isOpen, titulo, trailerUrl, onClose }: TrailerModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !trailerUrl) return null;

  const ytEmbed = getYouTubeEmbed(trailerUrl);

  return (
    <div className="fixed inset-0 z-[95] grid place-items-center p-6">
      <div
        className="absolute inset-0 bg-[#090D16]/85 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        className="relative z-10 w-full max-w-[920px] bg-[#090D16] border border-[#879FF1]/35 rounded-md overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 text-white text-sm font-semibold border-b border-white/10">
          <span className="truncate pr-4">{titulo} — Tráiler oficial</span>
          <button
            type="button"
            onClick={onClose}
            className="text-white/75 hover:text-white px-2 py-1 text-lg leading-none cursor-pointer"
            aria-label="Cerrar trailer"
          >
            ✕
          </button>
        </div>
        {ytEmbed ? (
          <div className="w-full aspect-video bg-black">
            <iframe
              src={ytEmbed}
              title={`Tráiler de ${titulo}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        ) : (
          <video
            src={trailerUrl}
            controls
            autoPlay
            playsInline
            className="w-full max-h-[75vh] block bg-black"
          />
        )}
      </div>
    </div>
  );
}
