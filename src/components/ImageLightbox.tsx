import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface LightboxImage {
  src: string;
  title: string;
  caption?: string;
}

interface ImageLightboxProps {
  images: LightboxImage[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export function ImageLightbox({
  images,
  activeIndex,
  onClose,
  onChangeIndex,
}: ImageLightboxProps) {
  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (images.length > 1 && e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % images.length);
      }
      if (images.length > 1 && e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, images.length, onClose, onChangeIndex]);

  if (activeIndex === null || !images[activeIndex]) return null;
  const active = images[activeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={active.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] max-w-4xl overflow-hidden rounded-2xl bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Đóng ảnh"
          onClick={onClose}
          className="absolute top-3 right-3 z-10 rounded-full bg-slate-950/75 p-2 text-white hover:bg-slate-800"
        >
          <X className="h-5 w-5" />
        </button>

        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Ảnh trước"
              onClick={() => onChangeIndex((activeIndex - 1 + images.length) % images.length)}
              className="absolute top-1/2 left-3 z-10 -translate-y-1/2 rounded-full bg-slate-950/75 p-2 text-white hover:bg-slate-800"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              aria-label="Ảnh tiếp theo"
              onClick={() => onChangeIndex((activeIndex + 1) % images.length)}
              className="absolute top-1/2 right-3 z-10 -translate-y-1/2 rounded-full bg-slate-950/75 p-2 text-white hover:bg-slate-800"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        <img
          src={active.src}
          alt={active.title}
          className="max-h-[78vh] w-full bg-black object-contain"
        />
        <div className="p-4 text-white">
          <div className="font-bold">{active.title}</div>
          {active.caption && <div className="mt-0.5 text-xs text-slate-300">{active.caption}</div>}
        </div>
      </div>
    </div>
  );
}
