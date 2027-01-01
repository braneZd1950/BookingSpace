export const GALLERY_MAX = 24;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export function mediaErrorMessage(error) {
  if (error?.status === 'FETCH_ERROR') return 'Poslužitelj nije dostupan.';
  if (error?.status === 401) return 'Prijavite se pa pokušajte ponovno.';
  if (error?.data?.code === 'PAYLOAD_TOO_LARGE') return 'Slika je veća od 5 MB.';
  if (error?.data?.code === 'UNSUPPORTED_MEDIA') return 'Slika treba biti JPG, PNG ili WebP.';
  if (error?.data?.code === 'GALLERY_LIMIT') return `Galerija može imati najviše ${GALLERY_MAX} slika.`;
  return 'Slika nije spremljena. Pokušajte ponovno.';
}

export function assertImageFile(file) {
  if (!file) return 'Odaberite sliku.';
  if (!IMAGE_TYPES.includes(file.type)) return 'Slika treba biti JPG, PNG ili WebP.';
  if (file.size > IMAGE_MAX_BYTES) return 'Slika je veća od 5 MB.';
  return '';
}
