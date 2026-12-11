import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import './GalleryLightbox.scss';

/**
 * Full-screen gallery viewer — prev/next, Esc, arrow keys.
 * Portaled to document.body so parent opacity/scroll-reveal never hides it.
 */
export default function GalleryLightbox({ shots, index, onClose, onIndex }) {
  const titleId = useId();
  const closeRef = useRef(null);
  const list = (shots || [])
    .map((item) => (typeof item === 'string' ? { src: item, alt: '' } : item))
    .filter((item) => item?.src);
  const total = list.length;
  const safeIndex = total ? ((index % total) + total) % total : 0;
  const current = total ? list[safeIndex] : null;
  const label = total ? `${safeIndex + 1} / ${total}` : '';

  useEffect(() => {
    if (!current) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    function onKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onIndex((safeIndex - 1 + total) % total);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        onIndex((safeIndex + 1) % total);
      }
    }

    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [current, safeIndex, onClose, onIndex, total]);

  if (!current || total === 0 || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="gallery-lightbox"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button
        type="button"
        className="gallery-lightbox__backdrop"
        aria-label="Zatvori galeriju"
        tabIndex={-1}
        onClick={onClose}
      />

      <div className="gallery-lightbox__panel">
        <header className="gallery-lightbox__chrome">
          <p id={titleId} className="gallery-lightbox__meta">
            {label}
          </p>
          <button
            ref={closeRef}
            className="gallery-lightbox__close"
            type="button"
            aria-label="Zatvori"
            onClick={onClose}
          >
            Zatvori
          </button>
        </header>

        <div className="gallery-lightbox__stage">
          {total > 1 ? (
            <button
              className="gallery-lightbox__nav gallery-lightbox__nav--prev"
              type="button"
              aria-label="Prethodna slika"
              onClick={() => onIndex((safeIndex - 1 + total) % total)}
            >
              ‹
            </button>
          ) : null}

          <div className="gallery-lightbox__frame">
            <img
              className="gallery-lightbox__image"
              src={current.src}
              alt={current.alt || `Fotografija ${label}`}
              draggable="false"
            />
          </div>

          {total > 1 ? (
            <button
              className="gallery-lightbox__nav gallery-lightbox__nav--next"
              type="button"
              aria-label="Sljedeća slika"
              onClick={() => onIndex((safeIndex + 1) % total)}
            >
              ›
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
