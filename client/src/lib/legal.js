import { contactEmail } from './contact.js';
import { CONSENT_VERSION } from './consent.js';

/** Identifikacija pružatelja usluge / voditelja obrade. */
export const legalEntity = {
  productName: 'Blizari',
  tradeName: 'Blizari',
  email: contactEmail,
  legalName: 'Branimir Ban',
  legalForm: 'fizička osoba',
  oib: '',
  address: 'Obala kneza Branimira 14, Zadar, Republika Hrvatska',
  website: 'https://blizari.com',
  azopUrl: 'https://azop.hr',
  azopMail: 'azop@azop.hr',
  azopAddress: 'Selska cesta 136, 10000 Zagreb',
  consentVersion: CONSENT_VERSION,
};

export function entityLine() {
  const bits = [legalEntity.legalName || legalEntity.tradeName];
  if (legalEntity.legalForm) bits.push(legalEntity.legalForm);
  if (legalEntity.oib) bits.push(`OIB: ${legalEntity.oib}`);
  if (legalEntity.address) bits.push(legalEntity.address);
  bits.push(legalEntity.email);
  return bits.join(' · ');
}
