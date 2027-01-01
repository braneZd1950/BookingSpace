import { StyleSheet, Text, View } from 'react-native';
import { colorsForTheme } from '../../lib/uiTheme.js';
import { legalEntity } from '../auth/platformLegal.js';
import { ABOUT_CLOSE, ABOUT_LEAD, ABOUT_PROMISES, ABOUT_SECTIONS } from './memberContent.js';
import MemberChrome from './memberChrome';

type MemberAboutScreenProps = {
  onBack: () => void;
  uiTheme?: string;
};

export default function MemberAboutScreen({
  onBack,
  uiTheme = 'dark',
}: MemberAboutScreenProps) {
  const colors = colorsForTheme(uiTheme);

  return (
    <MemberChrome
      onBack={onBack}
      uiTheme={uiTheme}
      title="O nama"
      lead={ABOUT_LEAD}
    >
      {ABOUT_SECTIONS.map((section) => (
        <View key={section.kicker} style={styles.section}>
          <Text style={[styles.kicker, { color: colors.accent }]}>{section.kicker}</Text>
          <Text style={[styles.sectionTitle, { color: colors.title }]}>{section.title}</Text>
          {section.paragraphs.map((paragraph) => (
            <Text key={paragraph.slice(0, 24)} style={[styles.body, { color: colors.muted }]}>
              {paragraph}
            </Text>
          ))}
        </View>
      ))}

      <Text style={[styles.kicker, { color: colors.accent }]}>Moje obećanje</Text>
      <Text style={[styles.sectionTitle, { color: colors.title }]}>Što možete očekivati od Blizaria</Text>
      {ABOUT_PROMISES.map((item) => (
        <View
          key={item.title}
          style={[styles.promise, { borderColor: colors.cardBorder, backgroundColor: colors.card }]}
        >
          <Text style={[styles.promiseTitle, { color: colors.title }]}>{item.title}</Text>
          <Text style={[styles.body, { color: colors.muted }]}>{item.text}</Text>
        </View>
      ))}

      <View style={styles.section}>
        <Text style={[styles.kicker, { color: colors.accent }]}>{ABOUT_CLOSE.kicker}</Text>
        <Text style={[styles.sectionTitle, { color: colors.title }]}>{ABOUT_CLOSE.title}</Text>
        {ABOUT_CLOSE.paragraphs.map((paragraph) => (
          <Text key={paragraph.slice(0, 24)} style={[styles.body, { color: colors.muted }]}>
            {paragraph}
          </Text>
        ))}
        <Text style={[styles.body, { color: colors.muted }]}>
          Kontakt: {legalEntity.email}
        </Text>
      </View>
    </MemberChrome>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 22 },
  kicker: {
    fontFamily: 'Geologica_500Medium',
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  sectionTitle: {
    fontFamily: 'Geologica_600SemiBold',
    fontSize: 24,
    lineHeight: 28,
    marginBottom: 10,
  },
  body: {
    fontFamily: 'Geologica_400Regular',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 8,
  },
  promise: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    marginBottom: 10,
  },
  promiseTitle: {
    fontFamily: 'Geologica_600SemiBold',
    fontSize: 15,
    marginBottom: 6,
  },
});
