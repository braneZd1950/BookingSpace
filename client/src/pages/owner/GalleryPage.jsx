import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import GalleryLightbox from '../../components/GalleryLightbox.jsx';
import {
  useRemoveGalleryImageMutation,
  useUploadImageMutation,
} from '../../api/tenantApi.js';
import { mediaUrl } from '../../lib/studio.js';
import { GALLERY_ENABLED } from '../../lib/studioFeatures.js';
import { applyStudioFromTenant } from './studioSync.js';
import './GalleryPage.scss';

const REAL_ID = /^[a-f\d]{24}$/i;
const GALLERY_MAX = 24;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

function mediaErrorMessage(error) {
  if (error?.status === 'FETCH_ERROR') return 'Poslužitelj nije dostupan.';
  if (error?.status === 401) return 'Prijavite se pa pokušajte ponovno.';
  if (error?.data?.code === 'PAYLOAD_TOO_LARGE') return 'Slika je veća od 5 MB.';
  if (error?.data?.code === 'UNSUPPORTED_MEDIA') return 'Slika treba biti JPG, PNG ili WebP.';
  if (error?.data?.code === 'GALLERY_LIMIT') return `Galerija može imati najviše ${GALLERY_MAX} slika.`;
  return 'Slika nije spremljena. Pokušajte ponovno.';
}

function assertImageFile(file) {
  if (!file) return 'Odaberite sliku.';
  if (!IMAGE_TYPES.includes(file.type)) return 'Slika treba biti JPG, PNG ili WebP.';
  if (file.size > IMAGE_MAX_BYTES) return 'Slika je veća od 5 MB.';
  return '';
}

export default function GalleryPage() {
  const { studio } = useOutletContext();
  const [active, setActive] = useState(-1);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [uploadImage] = useUploadImageMutation();
  const [removeGalleryImage] = useRemoveGalleryImageMutation();
  const ready = REAL_ID.test(String(studio.id || ''));
  const images = Array.isArray(studio.siteSettings?.gallery)
    ? studio.siteSettings.gallery
    : [];
  const galleryFull = images.length >= GALLERY_MAX;
  const shots = images
    .map((item) => ({
      key: item.publicId || item.url,
      src: mediaUrl(typeof item === 'string' ? item : item?.url),
      alt: item.alt || '',
    }))
    .filter((item) => item.src);

  async function onGalleryPick(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!ready) {
      setMessage({ type: 'error', text: 'Poslovanje još nije u bazi. Otvorite ga registracijom.' });
      return;
    }
    if (images.length >= GALLERY_MAX) {
      setMessage({ type: 'error', text: `Galerija može imati najviše ${GALLERY_MAX} slika.` });
      return;
    }
    const problem = assertImageFile(file);
    if (problem) {
      setMessage({ type: 'error', text: problem });
      return;
    }

    setBusy('gallery');
    setMessage({ type: '', text: '' });
    try {
      const result = await uploadImage({ id: studio.id, file, purpose: 'gallery' }).unwrap();
      applyStudioFromTenant(result.tenant);
      setMessage({ type: 'ok', text: 'Slika je dodana u galeriju.' });
    } catch (error) {
      setMessage({ type: 'error', text: mediaErrorMessage(error) });
    } finally {
      setBusy('');
    }
  }

  async function onGalleryRemove(publicId) {
    const key = String(publicId || '').trim();
    if (!key || !ready) return;
    setBusy(`remove:${key}`);
    setMessage({ type: '', text: '' });
    try {
      const result = await removeGalleryImage({ id: studio.id, publicId: key }).unwrap();
      applyStudioFromTenant(result.tenant);
      setActive(-1);
      setMessage({ type: 'ok', text: 'Slika je uklonjena iz galerije.' });
    } catch (error) {
      setMessage({ type: 'error', text: mediaErrorMessage(error) });
    } finally {
      setBusy('');
    }
  }

  if (!GALLERY_ENABLED) {
    return (
      <section className="studio-panel gallery-page gallery-page--soon">
        <h1>Galerija</h1>
        <p>Ova značajka trenutačno nije uključena.</p>
      </section>
    );
  }

  const addControl = !galleryFull ? (
    <label className={`gallery-page__cta${busy === 'gallery' ? ' is-busy' : ''}`}>
      {busy === 'gallery' ? 'Spremamo…' : 'Dodajte fotografiju'}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={Boolean(busy)}
        onChange={onGalleryPick}
      />
    </label>
  ) : (
    <p className="gallery-page__limit">Galerija je puna ({GALLERY_MAX}/{GALLERY_MAX}).</p>
  );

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
              Dodajte ih ovdje i kliknite sliku za uvećani pregled.
            </p>
          </div>
          {shots.length ? addControl : null}
        </header>

        {message.text ? (
          <p
            className={message.type === 'error' ? 'gallery-page__note is-error' : 'gallery-page__note'}
            role={message.type === 'error' ? 'alert' : 'status'}
          >
            {message.text}
          </p>
        ) : null}

        {shots.length ? (
          <ul className="gallery-page__grid">
            {shots.map((item, index) => {
              const removing = busy === `remove:${item.key}`;
              return (
                <li key={item.key} className="gallery-page__tile">
                  <button
                    type="button"
                    className="gallery-page__shot"
                    style={{ backgroundImage: `url("${item.src}")` }}
                    aria-label={item.alt || `Otvori fotografiju ${index + 1}`}
                    onClick={() => setActive(index)}
                  />
                  <button
                    className="gallery-page__remove"
                    type="button"
                    disabled={Boolean(busy) || removing}
                    aria-label={`Uklonite fotografiju ${index + 1}`}
                    onClick={() => onGalleryRemove(item.key)}
                  >
                    {removing ? '…' : 'Uklonite'}
                  </button>
                </li>
              );
            })}
            {!galleryFull ? (
              <li className="gallery-page__tile gallery-page__tile--add">
                <label className={`gallery-page__add${busy === 'gallery' ? ' is-busy' : ''}`}>
                  <span className="gallery-page__add-mark" aria-hidden="true">+</span>
                  <strong>{busy === 'gallery' ? 'Spremamo…' : 'Dodajte fotografiju'}</strong>
                  <em>JPG, PNG ili WebP, do 5 MB</em>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={Boolean(busy)}
                    onChange={onGalleryPick}
                  />
                </label>
              </li>
            ) : null}
          </ul>
        ) : (
          <div className="gallery-page__empty">
            <h2>Još nema slika</h2>
            <p>
              Dodajte fotografije ovdje. Pojavit će se na početnoj stranici
              poslovanja.
            </p>
            {addControl}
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
