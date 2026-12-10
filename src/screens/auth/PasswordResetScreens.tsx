import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiClient } from '../../api/client';
import { Button, DetailHeader } from '../../components/ui';
import { colors } from '../../theme';
import {
  AccountField,
  AccountMessage,
  accountStyles,
  errorMessage,
} from '../account/shared';

export function ForgotPasswordScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const value = identifier.trim();
    if (!value) {
      setError('Enter the email address or phone number on your account.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.post('/auth/forgot-password', { identifier: value });
      const data = response.data?.data || {};
      navigation.navigate('ResetPassword', {
        identifier: value,
        devCode: data.devCode || null,
      });
    } catch (requestError: any) {
      setError(errorMessage(requestError, 'We could not send a reset code. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={accountStyles.screen}>
      <DetailHeader
        title="Forgot password"
        subtitle="Reset it with a 6-digit code"
        onBack={() => navigation.goBack()}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 18,
            paddingBottom: Math.max(insets.bottom, 20) + 40,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heroIcon}>
            <Text style={styles.heroIconText}>•••</Text>
          </View>
          <Text style={styles.title}>Let's get you back in</Text>
          <Text style={styles.body}>
            Enter the email or phone number you use for SwiftHaul. If an account matches, we'll
            email a 6-digit reset code that expires in 15 minutes.
          </Text>

          <AccountMessage message={error} style={{ marginTop: 18 }} />

          <AccountField
            label="Email or phone number"
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="you@example.com or +234 800 000 0000"
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!loading}
          />

          <Button
            title="Send reset code"
            loading={loading}
            disabled={loading}
            onPress={() => void submit()}
            style={{ marginTop: 6 }}
          />

          <Text style={styles.footerNote}>
            For your security, we only send a code when the details match an active account.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

export function ResetPasswordScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const identifier: string = route?.params?.identifier || '';
  const [devCode, setDevCode] = useState<string | null>(route?.params?.devCode || null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit code from your reset email.');
      return;
    }
    if (password.length < 8) {
      setError('Your new password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await apiClient.post('/auth/reset-password', {
        identifier,
        code: code.trim(),
        password,
      });
      Alert.alert('Password updated', 'Sign in with your new password.', [
        {
          text: 'OK',
          onPress: () =>
            navigation.reset({ index: 0, routes: [{ name: 'Login' }] }),
        },
      ]);
    } catch (requestError: any) {
      setError(errorMessage(requestError, 'We could not reset your password. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={accountStyles.screen}>
      <DetailHeader
        title="Enter reset code"
        subtitle={identifier || 'Check your email'}
        onBack={() => navigation.goBack()}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 18,
            paddingBottom: Math.max(insets.bottom, 20) + 40,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>Choose a new password</Text>
          <Text style={styles.body}>
            We sent a 6-digit code to the email on your account. Enter it below with your new
            password.
          </Text>

          {devCode ? (
            <AccountMessage
              tone="info"
              message={`Development mode: use code ${devCode}`}
              style={{ marginTop: 16 }}
            />
          ) : null}

          <AccountMessage message={error} style={{ marginTop: 16 }} />

          <AccountField
            label="6-digit code"
            value={code}
            onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            keyboardType="number-pad"
            autoCapitalize="none"
            maxLength={6}
            editable={!loading}
          />

          <AccountField
            label="New password"
            value={password}
            onChangeText={setPassword}
            placeholder="At least 8 characters"
            secureTextEntry
            autoCapitalize="none"
            hint="Use a mix of letters, numbers and symbols you don't reuse elsewhere."
            editable={!loading}
          />

          <AccountField
            label="Confirm new password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter your new password"
            secureTextEntry
            autoCapitalize="none"
            editable={!loading}
          />

          <Button
            title="Reset password"
            loading={loading}
            disabled={loading}
            onPress={() => void submit()}
            style={{ marginTop: 6 }}
          />

          <Text style={styles.footerNote}>
            The code expires after 15 minutes. You can request a new one from the previous screen.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  heroIconText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: 2,
    marginTop: -6,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.7,
    color: colors.ink,
  },
  body: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '500',
    color: colors.gray600,
    marginTop: 8,
    marginBottom: 20,
  },
  footerNote: {
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '500',
    color: colors.gray500,
    textAlign: 'center',
    marginTop: 18,
  },
});
