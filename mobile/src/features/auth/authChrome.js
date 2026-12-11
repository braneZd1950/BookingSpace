import { StyleSheet } from 'react-native';
import {
  APP_GRADIENT,
  APP_GRADIENT_LOCATIONS,
  enterStyle,
  useEnterAnimation,
} from '../../lib/appShell.js';

export const AUTH_GRADIENT = APP_GRADIENT;
export const AUTH_GRADIENT_LOCATIONS = APP_GRADIENT_LOCATIONS;

/** Shared shell styles for Login / Forgot / related auth screens. */
export const authChromeStyles = StyleSheet.create({
  boot: { flex: 1, backgroundColor: '#0F172A' },
  root: {
    flex: 1,
    width: '100%',
    maxWidth: '100%',
    height: '100%',
    overflow: 'hidden',
    backgroundColor: '#0F172A',
  },
  flex: { flex: 1, minHeight: 0 },
  stage: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 24,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
    boxSizing: 'border-box',
  },
  backBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    marginBottom: 20,
  },
  backLabel: {
    fontFamily: 'Geologica_500Medium',
    fontSize: 14,
    color: 'rgba(232, 242, 239, 0.62)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  brand: {
    fontFamily: 'Geologica_600SemiBold',
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.6,
    color: '#F7FCFA',
  },
  title: {
    fontFamily: 'Geologica_500Medium',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -0.6,
    color: '#E8F2EF',
    marginBottom: 10,
  },
  lead: {
    fontFamily: 'Geologica_400Regular',
    fontSize: 15,
    lineHeight: 22,
    color: 'rgba(232, 242, 239, 0.68)',
    maxWidth: 320,
  },
  form: { gap: 18 },
  field: { gap: 8 },
  label: {
    fontFamily: 'Geologica_500Medium',
    fontSize: 12,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: 'rgba(232, 242, 239, 0.5)',
  },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: 'rgba(232, 242, 239, 0.22)',
    borderRadius: 6,
    paddingHorizontal: 14,
    fontFamily: 'Geologica_400Regular',
    fontSize: 16,
    color: '#F7FCFA',
    backgroundColor: 'rgba(10, 20, 18, 0.45)',
  },
  inputInvalid: {
    borderColor: 'rgba(251, 113, 133, 0.7)',
  },
  fieldError: {
    fontFamily: 'Geologica_400Regular',
    fontSize: 13,
    color: 'rgba(251, 113, 133, 0.95)',
  },
  formError: {
    fontFamily: 'Geologica_400Regular',
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(251, 113, 133, 0.95)',
  },
  submit: {
    minHeight: 56,
    marginTop: 6,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitLabel: {
    fontFamily: 'Geologica_600SemiBold',
    fontSize: 16,
    letterSpacing: 0.15,
    color: '#FFFFFF',
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 28,
  },
  links: {
    marginTop: 8,
    gap: 12,
  },
  linkLabel: {
    fontFamily: 'Geologica_500Medium',
    fontSize: 14,
    color: '#14B8A6',
  },
  linkMuted: {
    fontFamily: 'Geologica_400Regular',
    fontSize: 14,
    color: 'rgba(232, 242, 239, 0.55)',
  },
  pressed: { opacity: 0.82 },
});

export function useAuthEnterAnimation() {
  return useEnterAnimation(520);
}

export function authEnterStyle(enter) {
  return enterStyle(enter);
}
