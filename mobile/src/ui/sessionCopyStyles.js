import { StyleSheet } from 'react-native';

/** Shared typography for member home + session success copy blocks. */
export const sessionCopyStyles = StyleSheet.create({
  brand: {
    fontFamily: 'Geologica_600SemiBold',
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.6,
    color: '#F7FCFA',
  },
  kicker: {
    fontFamily: 'Geologica_500Medium',
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: '#14B8A6',
    marginBottom: 10,
  },
  title: {
    fontFamily: 'Geologica_500Medium',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -0.6,
    color: '#E8F2EF',
    marginBottom: 12,
  },
  identity: {
    fontFamily: 'Geologica_500Medium',
    fontSize: 15,
    lineHeight: 22,
    color: 'rgba(232, 242, 239, 0.78)',
    marginBottom: 12,
  },
  lead: {
    fontFamily: 'Geologica_400Regular',
    fontSize: 15,
    lineHeight: 23,
    color: 'rgba(232, 242, 239, 0.64)',
    marginBottom: 22,
  },
});
