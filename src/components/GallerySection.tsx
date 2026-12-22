import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryPhoto } from '../domain/types';

interface GallerySectionProps {
  photos: GalleryPhoto[];
}

export function GallerySection({ photos }: GallerySectionProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % photos.length));
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, photos.length]);

  const activePhoto = activeIndex !== null ? photos[activeIndex] : null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">Thư Viện Ảnh CLB Tennis 358</h2>
        <p className="text-sm text-slate-500">
          Khoảnh khắc sân bóng & tư liệu lưu trữ tại Sân HVCT Hà Đông ({photos.length} ảnh).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setActiveIndex(index)}
            className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:shadow-md"
          >
            <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
              <img
                src={photo.src}
                alt={photo.title}
                loading="lazy"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            </div>
            <div className="p-3.5">
              <h3 className="font-bold text-slate-900">{photo.title}</h3>
              <p className="mt-0.5 text-xs text-slate-500">{photo.caption}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox Modal */}
      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xs"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Đóng ảnh"
              onClick={() => setActiveIndex(null)}
              className="absolute top-3 right-3 z-10 rounded-full bg-slate-950/70 p-2 text-white hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>

            <button
              type="button"
              aria-label="Ảnh trước"
              onClick={() => setActiveIndex((activeIndex - 1 + photos.length) % photos.length)}
              className="absolute top-1/2 left-3 z-10 -translate-y-1/2 rounded-full bg-slate-950/70 p-2 text-white hover:bg-slate-800"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              aria-label="Ảnh tiếp theo"
              onClick={() => setActiveIndex((activeIndex + 1) % photos.length)}
              className="absolute top-1/2 right-3 z-10 -translate-y-1/2 rounded-full bg-slate-950/70 p-2 text-white hover:bg-slate-800"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <img
              src={activePhoto.src}
              alt={activePhoto.title}
              className="max-h-[75vh] w-full object-contain bg-black"
            />
            <div className="p-4 text-white">
              <div className="font-bold">{activePhoto.title}</div>
              <div className="text-xs text-slate-300">{activePhoto.caption}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
