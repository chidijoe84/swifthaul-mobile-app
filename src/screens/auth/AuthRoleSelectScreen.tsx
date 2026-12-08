import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadows } from '../../theme';
import { Icon, IconName } from '../../components/Icon';
import { BrandMark } from '../../components/ui';
import { GoogleButton } from '../../components/GoogleButton';
import { useAuthStore } from '../../store/useAuthStore';

type Role = 'customer' | 'rider';

function FeatureChip({
  icon,
  label,
  dark = false,
}: {
  icon: IconName;
  label: string;
  dark?: boolean;
}) {
  return (
    <View style={[styles.featureChip, dark && styles.featureChipDark]}>
      <Icon name={icon} size={12} color={dark ? colors.green : colors.gray600} />
      <Text style={[styles.featureText, dark && styles.featureTextDark]}>{label}</Text>
    </View>
  );
}

function RoleCard({
  role,
  title,
  description,
  features,
  cta,
  onPress,
}: {
  role: Role;
  title: string;
  description: string;
  features: Array<{ icon: IconName; label: string }>;
  cta: string;
  onPress: () => void;
}) {
  const dark = role === 'rider';
  const icon: IconName = dark ? 'bike' : 'box';
  const typeLabel = dark ? 'For riders' : 'For customers';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.roleCard,
        dark ? styles.roleCardDark : styles.roleCardLight,
        pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
      ]}
    >
      <View style={styles.roleTop}>
        <View style={styles.roleIcon}>
          <Icon name={icon} size={22} color={colors.ink} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[styles.roleType, dark && styles.roleTypeDark]}>{typeLabel}</Text>
          <Text style={[styles.roleTitle, dark && styles.roleTitleDark]}>{title}</Text>
        </View>
        <View style={[styles.roleArrow, dark && styles.roleArrowDark]}>
          <Icon name="arrowRight" size={17} color={dark ? colors.green : colors.ink} />
        </View>
      </View>

      <Text style={[styles.roleBody, dark && styles.roleBodyDark]}>{description}</Text>

      <View style={styles.featureRow}>
        {features.map((feature) => (
          <FeatureChip key={feature.label} icon={feature.icon} label={feature.label} dark={dark} />
        ))}
      </View>

      <View style={[styles.roleCtaRow, dark && styles.roleCtaRowDark]}>
        <Text style={[styles.roleCta, dark && styles.roleCtaDark]}>{cta}</Text>
        <Icon name="arrowRight" size={15} color={dark ? colors.green : colors.greenDark} />
      </View>
    </Pressable>
  );
}

export function AuthRoleSelectScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { startGoogleAuth, googleLoading, googleError, setGoogleAuthError } = useAuthStore();

  const openRegister = (role: Role) => {
    setGoogleAuthError(null);
    navigation.navigate('Register', { role });
  };

  const goBack = () => {
    setGoogleAuthError(null);
    navigation.goBack();
  };

  const goToLogin = () => {
    setGoogleAuthError(null);
    navigation.popToTop();
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 18 }}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={[styles.hero, { paddingTop: Math.max(insets.top, 12) + 12 }]}>
          <View style={styles.heroTop}>
            <Pressable style={styles.backButton} onPress={goBack} hitSlop={8}>
              <Icon name="chevronLeft" size={20} color={colors.ink} />
            </Pressable>

            <View style={styles.brandRow}>
              <BrandMark size={32} variant="dark" />
              <Text style={styles.wordmark}>
                swifthaul<Text style={styles.wordmarkDot}>.</Text>
              </Text>
            </View>

            <View style={styles.stepPill}>
              <Text style={styles.stepPillText}>1 of 2</Text>
            </View>
          </View>

          <Text style={styles.eyebrow}>Create account</Text>
          <Text style={styles.heroTitle}>How will you use{'\n'}SwiftHaul?</Text>
          <Text style={styles.heroBody}>
            Choose the account that fits you. You can finish setting up in under a minute.
          </Text>

          <View style={styles.progressRow}>
            <View style={[styles.progressSegment, styles.progressSegmentActive]} />
            <View style={styles.progressSegment} />
          </View>
        </View>

        <View style={styles.sheet}>
          {googleError ? (
            <View style={styles.googleErrorBox}>
              <Icon name="close" size={14} color={colors.red} />
              <Text style={styles.googleErrorText}>{googleError}</Text>
            </View>
          ) : null}

          <RoleCard
            role="customer"
            title="Send a package"
            description="Book a rider in seconds, schedule a pickup, and follow every delivery live on the map."
            features={[
              { icon: 'clock', label: 'Upfront price' },
              { icon: 'pin', label: 'Live tracking' },
              { icon: 'wallet', label: 'Wallet pay' },
            ]}
            cta="Continue as a customer"
            onPress={() => openRegister('customer')}
          />

          <RoleCard
            role="rider"
            title="Deliver and earn"
            description="Join the SwiftHaul fleet, accept nearby delivery requests and earn on every completed trip."
            features={[
              { icon: 'bell', label: 'Nearby requests' },
              { icon: 'wallet', label: 'Daily earnings' },
              { icon: 'calendar', label: 'Flexible hours' },
            ]}
            cta="Apply to ride with SwiftHaul"
            onPress={() => openRegister('rider')}
          />

          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>or</Text>
            <View style={styles.orLine} />
          </View>

          <GoogleButton
            label="Sign up with Google"
            loading={googleLoading}
            onPress={() => void startGoogleAuth('customer')}
          />
          <Text style={styles.googleNote}>
            Google sign-up creates a customer account instantly. Riders can apply above.
          </Text>

          <View style={styles.trustRow}>
            <Icon name="check" size={14} color={colors.greenDark} />
            <Text style={styles.trustText}>
              Verified riders · Secure wallet · Live delivery updates
            </Text>
          </View>

          <Pressable style={styles.signInRow} onPress={goToLogin} hitSlop={8}>
            <Text style={styles.signInText}>
              Already have an account? <Text style={styles.signInLink}>Sign in</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.green,
  },
  hero: {
    backgroundColor: colors.green,
    paddingHorizontal: 20,
    paddingBottom: 38,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(11,11,12,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordmark: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.7,
    marginLeft: 8,
  },
  wordmarkDot: {
    color: colors.white,
  },
  stepPill: {
    backgroundColor: 'rgba(255,255,255,0.45)',
    borderRadius: radius.full,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  stepPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: 0.2,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(11,11,12,0.58)',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginTop: 30,
  },
  heroTitle: {
    fontSize: 34,
    lineHeight: 39,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -1.5,
    marginTop: 8,
  },
  heroBody: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '500',
    color: 'rgba(11,11,12,0.7)',
    marginTop: 10,
    maxWidth: 330,
  },
  progressRow: {
    flexDirection: 'row',
    marginTop: 24,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(11,11,12,0.14)',
    marginRight: 8,
  },
  progressSegmentActive: {
    backgroundColor: colors.ink,
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    marginTop: -24,
    paddingHorizontal: 20,
    paddingTop: 22,
  },
  roleCard: {
    borderRadius: radius.xl,
    padding: 18,
    marginBottom: 14,
  },
  roleCardLight: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray200,
    ...shadows.card,
  },
  roleCardDark: {
    backgroundColor: colors.ink,
  },
  roleTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roleIcon: {
    width: 50,
    height: 50,
    borderRadius: 17,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleType: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.gray500,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  roleTypeDark: {
    color: 'rgba(255,255,255,0.48)',
  },
  roleTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.5,
    marginTop: 2,
  },
  roleTitleDark: {
    color: colors.white,
  },
  roleArrow: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleArrowDark: {
    backgroundColor: 'rgba(255,255,255,0.09)',
  },
  roleBody: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
    color: colors.gray600,
    marginTop: 14,
  },
  roleBodyDark: {
    color: 'rgba(255,255,255,0.66)',
  },
  featureRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },
  featureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 6,
    marginBottom: 6,
  },
  featureChipDark: {
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  featureText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gray700,
    marginLeft: 5,
  },
  featureTextDark: {
    color: 'rgba(255,255,255,0.78)',
  },
  roleCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray200,
    paddingTop: 13,
    marginTop: 8,
  },
  roleCtaRowDark: {
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  roleCta: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.greenDark,
  },
  roleCtaDark: {
    color: colors.green,
  },
  googleErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.redSoft,
    borderRadius: radius.sm,
    padding: 12,
    marginBottom: 14,
  },
  googleErrorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.red,
    marginLeft: 8,
    lineHeight: 17,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 14,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.gray200,
  },
  orText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gray400,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginHorizontal: 10,
  },
  googleNote: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray500,
    lineHeight: 15,
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 12,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingHorizontal: 8,
  },
  trustText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.gray500,
    marginLeft: 6,
    textAlign: 'center',
  },
  signInRow: {
    alignItems: 'center',
    paddingVertical: 22,
  },
  signInText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
  },
  signInLink: {
    color: colors.greenDark,
    fontWeight: '800',
  },
});
