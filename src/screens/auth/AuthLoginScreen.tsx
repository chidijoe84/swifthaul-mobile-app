import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, fieldLabel, radius, shadows, typography } from '../../theme';
import { Icon, IconName } from '../../components/Icon';
import { BrandMark, Button } from '../../components/ui';
import { GoogleButton } from '../../components/GoogleButton';

function HeroChip({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.heroChip}>
      <Icon name={icon} size={14} color={colors.ink} />
      <Text style={styles.heroChipText}>{label}</Text>
    </View>
  );
}

export function AuthLoginScreen({ navigation }: any) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const {
    login,
    loading,
    sessionError,
    googleLoading,
    googleError,
    startGoogleAuth,
    setGoogleAuthError,
  } = useAuthStore();
  const insets = useSafeAreaInsets();

  const handleLogin = async () => {
    if (!identifier.trim() || !password) {
      setLocalError('Enter your email or phone number and password.');
      return;
    }
    setLocalError(null);
    try {
      await login(identifier.trim(), password);
    } catch (error) {
      // The store surfaces the server message through sessionError.
    }
  };

  const message = localError || sessionError || googleError;

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={[styles.hero, { paddingTop: Math.max(insets.top, 16) + 26 }]}>
            <View style={styles.brandRow}>
              <BrandMark size={46} variant="dark" />
              <Text style={styles.wordmark}>
                swifthaul<Text style={styles.wordmarkDot}>.</Text>
              </Text>
            </View>

            <Text style={styles.heroTitle}>Your package,{'\n'}on the move.</Text>
            <Text style={styles.heroBody}>
              Send dispatches across the city and track every step — or ride with SwiftHaul and earn
              on your own schedule.
            </Text>

            <View style={styles.heroChips}>
              <HeroChip icon="box" label="Customers" />
              <HeroChip icon="bike" label="Riders" />
              <HeroChip icon="pin" label="Live tracking" />
            </View>
          </View>

          <View style={styles.formSheet}>
            <Text style={styles.welcome}>Welcome back</Text>
            <Text style={styles.welcomeSub}>Sign in to continue</Text>

            {message ? (
              <View style={styles.errorBox}>
                <Icon name="close" size={14} color={colors.red} />
                <Text style={styles.errorText}>{message}</Text>
              </View>
            ) : null}

            <Text style={fieldLabel}>Email or phone</Text>
            <TextInput
              style={styles.input}
              placeholder="+234 800 000 0000"
              placeholderTextColor={colors.gray400}
              value={identifier}
              onChangeText={setIdentifier}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="default"
              textContentType="username"
            />

            <View style={styles.passwordLabelRow}>
              <Text style={fieldLabel}>Password</Text>
              <Pressable
                hitSlop={8}
                onPress={() => {
                  setGoogleAuthError(null);
                  navigation.navigate('ForgotPassword');
                }}
              >
                <Text style={styles.forgotText}>Forgot password?</Text>
              </Pressable>
            </View>
            <View style={styles.passwordRow}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Enter your password"
                placeholderTextColor={colors.gray400}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                textContentType="password"
              />
              <Pressable hitSlop={10} onPress={() => setShowPassword((value) => !value)}>
                <Text style={styles.showText}>{showPassword ? 'Hide' : 'Show'}</Text>
              </Pressable>
            </View>

            <Button
              title="Sign in"
              loading={loading}
              onPress={handleLogin}
              style={{ marginTop: 24 }}
            />

            <View style={styles.orRow}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>or</Text>
              <View style={styles.orLine} />
            </View>

            <GoogleButton
              label="Continue with Google"
              loading={googleLoading}
              onPress={() => void startGoogleAuth('login')}
            />

            <View style={styles.roleNote}>
              <View style={styles.roleNoteIcon}>
                <Icon name="user" size={16} color={colors.ink} />
              </View>
              <Text style={styles.roleNoteText}>
                Customers and riders use the same login. We'll take you straight to the right
                dashboard.
              </Text>
            </View>

            <View style={styles.signupBlock}>
              <Text style={styles.signupHeading}>New to SwiftHaul?</Text>
              <Pressable
                style={({ pressed }) => [styles.signupCard, pressed && styles.signupCardPressed]}
                onPress={() => {
                  setGoogleAuthError(null);
                  navigation.navigate('RegisterRole');
                }}
              >
                <View style={styles.signupIcon}>
                  <Icon name="user" size={18} color={colors.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.signupTitle}>Create a SwiftHaul account</Text>
                  <Text style={styles.signupBody}>
                    Choose customer or rider. It takes less than a minute.
                  </Text>
                </View>
                <View style={styles.signupArrow}>
                  <Icon name="chevronRight" size={16} color={colors.ink} />
                </View>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.white,
  },
  hero: {
    backgroundColor: colors.green,
    paddingHorizontal: 24,
    paddingBottom: 34,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordmark: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.9,
    marginLeft: 10,
  },
  wordmarkDot: {
    color: colors.white,
  },
  heroTitle: {
    fontSize: 38,
    lineHeight: 43,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -1.6,
    marginTop: 28,
  },
  heroBody: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '500',
    color: 'rgba(11,11,12,0.72)',
    marginTop: 12,
    maxWidth: 330,
  },
  heroChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 20,
  },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(11,11,12,0.08)',
    borderRadius: radius.full,
    paddingHorizontal: 11,
    paddingVertical: 7,
    marginRight: 8,
    marginBottom: 6,
  },
  heroChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.ink,
    marginLeft: 5,
  },
  formSheet: {
    flex: 1,
    backgroundColor: colors.white,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -22,
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 12,
    ...shadows.sheet,
  },
  welcome: {
    ...typography.title,
    fontSize: 24,
  },
  welcomeSub: {
    ...typography.caption,
    marginTop: 4,
    marginBottom: 22,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.redSoft,
    borderRadius: radius.sm,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.red,
    marginLeft: 8,
    lineHeight: 17,
  },
  input: {
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    height: 54,
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
    marginTop: 8,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  forgotText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.greenDark,
  },
  passwordRow: {
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    height: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  passwordInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
    paddingRight: 10,
  },
  showText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.greenDark,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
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
  roleNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    padding: 12,
    marginTop: 20,
  },
  roleNoteIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  roleNoteText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray600,
    lineHeight: 16,
  },
  signupBlock: {
    marginTop: 24,
  },
  signupHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.gray500,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 10,
  },
  signupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: radius.lg,
    padding: 14,
    backgroundColor: colors.white,
  },
  signupCardPressed: {
    backgroundColor: colors.gray100,
  },
  signupIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  signupTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  signupBody: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    lineHeight: 16,
    marginTop: 2,
  },
  signupArrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
});
