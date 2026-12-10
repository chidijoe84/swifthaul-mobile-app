import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DetailHeader } from '../../components/ui';
import { LEGAL_DOCUMENTS } from '../../content/legal';
import { colors, radius } from '../../theme';
import { accountStyles } from './shared';

export function LegalScreen({ navigation, route }: any) {
  const documentKey = route?.params?.document === 'terms' ? 'terms' : 'privacy';
  const document = LEGAL_DOCUMENTS[documentKey];
  const insets = useSafeAreaInsets();

  return (
    <View style={accountStyles.screen}>
      <DetailHeader
        title={document.title}
        subtitle={document.subtitle}
        onBack={() => navigation.goBack()}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 20) + 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.metaCard}>
          <Text style={styles.metaLabel}>Last updated</Text>
          <Text style={styles.metaValue}>{document.updated}</Text>
        </View>

        <Text style={styles.intro}>{document.intro}</Text>

        {document.sections.map((section) => (
          <View key={section.heading} style={styles.section}>
            <Text style={styles.heading}>{section.heading}</Text>
            {section.paragraphs?.map((paragraph) => (
              <Text key={paragraph} style={styles.paragraph}>
                {paragraph}
              </Text>
            ))}
            {section.bullets?.length ? (
              <View style={styles.bulletList}>
                {section.bullets.map((bullet) => (
                  <View key={bullet} style={styles.bulletRow}>
                    <View style={styles.bulletDot} />
                    <Text style={styles.bulletText}>{bullet}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ))}

        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>Questions about this document?</Text>
          <Text style={styles.contactBody}>
            Email support@swifthaul.ng and our team will help. You can also find the web version at
            swifthaul.com/{documentKey === 'privacy' ? 'privacy' : 'terms'}.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  metaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.gray500,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink,
  },
  intro: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
    color: colors.gray700,
    marginBottom: 8,
  },
  section: {
    marginTop: 22,
  },
  heading: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.2,
    marginBottom: 8,
  },
  paragraph: {
    fontSize: 13,
    lineHeight: 21,
    fontWeight: '500',
    color: colors.gray600,
    marginBottom: 8,
  },
  bulletList: {
    marginTop: 2,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 9,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.green,
    marginTop: 7,
    marginRight: 10,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 21,
    fontWeight: '500',
    color: colors.gray600,
  },
  contactCard: {
    backgroundColor: colors.greenSoft,
    borderRadius: radius.lg,
    padding: 16,
    marginTop: 28,
  },
  contactTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  contactBody: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
    color: colors.gray600,
    marginTop: 4,
  },
});
