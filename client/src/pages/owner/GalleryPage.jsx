import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import GalleryLightbox from '../../components/GalleryLightbox.jsx';
import { mediaUrl } from '../../lib/studio.js';
import { GALLERY_ENABLED } from '../../lib/studioFeatures.js';
import './GalleryPage.scss';

export default function GalleryPage() {
  const { studio } = useOutletContext();
  const [active, setActive] = useState(-1);
  const images = Array.isArray(studio.siteSettings?.gallery)
    ? studio.siteSettings.gallery
    : [];
  const shots = images
    .map((item) => ({
      key: item.publicId || item.url,
      src: mediaUrl(typeof item === 'string' ? item : item?.url),
      alt: item.alt || '',
    }))
    .filter((item) => item.src);

  if (!GALLERY_ENABLED) {
    return (
      <section className="studio-panel gallery-page gallery-page--soon">
        <h1>Galerija</h1>
        <p>Ova značajka trenutačno nije uključena.</p>
      </section>
    );
  }

  return (
    <section className="studio-panel gallery-page">
      <div className="gallery-page__atmosphere" aria-hidden="true">
        <span className="gallery-page__wash" />
        <span className="gallery-page__grain" />
      </div>

      <div className="gallery-page__stage">
        <header className="gallery-page__head">
          <div>
            <p className="gallery-page__eyebrow">Stranica</p>
            <h1>Galerija</h1>
            <p className="gallery-page__lede">
              Fotografije prostora koje klijenti vide na vašoj stranici.
              Kliknite sliku za uvećani pregled. Uređivanje je u Postavkama.
            </p>
          </div>
          <Link className="gallery-page__cta" to="/stranica/postavke?tab=media">
            Uredite slike
          </Link>
        </header>

        {shots.length ? (
          <ul className="gallery-page__grid">
            {shots.map((item, index) => (
              <li key={item.key}>
                <button
                  type="button"
                  className="gallery-page__shot"
                  style={{ backgroundImage: `url("${item.src}")` }}
                  aria-label={item.alt || `Otvori fotografiju ${index + 1}`}
                  onClick={() => setActive(index)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <div className="gallery-page__empty">
            <h2>Još nema slika</h2>
            <p>
              Dodajte fotografije u Postavkama → Slike. Pojavit će se ovdje i na
              početnoj stranici studija.
            </p>
            <Link className="gallery-page__cta" to="/stranica/postavke?tab=media">
              Otvorite Postavke → Slike
            </Link>
          </div>
        )}
      </div>

      {active >= 0 ? (
        <GalleryLightbox
          shots={shots}
          index={active}
          onClose={() => setActive(-1)}
          onIndex={setActive}
        />
      ) : null}
    </section>
  );
}
