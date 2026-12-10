import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiClient, API_SOCKET_URL } from '../../api/client';
import { useAuthStore } from '../../store/useAuthStore';
import { Button, DetailHeader } from '../../components/ui';
import { colors, radius } from '../../theme';
import {
  AccountField,
  AccountMessage,
  AccountNotice,
  accountStyles,
  errorMessage,
} from './shared';

export function DeleteAccountScreen({ navigation }: any) {
  const logout = useAuthStore((s) => s.logout);
  const insets = useSafeAreaInsets();
  const [confirmation, setConfirmation] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const runDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await apiClient.delete('/account', {
        data: {
          confirmation: 'DELETE',
          ...(reason.trim() ? { reason: reason.trim() } : {}),
        },
      });
      await logout();
      Alert.alert(
        'Account deleted',
        'Your SwiftHaul account and personal details have been removed.'
      );
    } catch (deleteError: any) {
      setError(errorMessage(deleteError, 'We could not delete your account. Try again.'));
      setDeleting(false);
    }
  };

  const confirmDelete = () => {
    if (confirmation.trim().toUpperCase() !== 'DELETE') {
      setError('Type DELETE to confirm you want to remove your account.');
      return;
    }
    setError(null);
    Alert.alert(
      'Delete your account?',
      'This cannot be undone. Your profile, saved addresses and sign-in access will be removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete account', style: 'destructive', onPress: () => void runDelete() },
      ]
    );
  };

  return (
    <View style={accountStyles.screen}>
      <DetailHeader
        title="Delete account"
        subtitle="Permanently remove your profile"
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
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 20) + 40,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AccountNotice
            icon="close"
            title="This action is permanent"
            body="Deleting your account removes your profile, saved addresses, device tokens and rider documents. You will be signed out immediately."
          />

          <View style={styles.warningCard}>
            <Text style={styles.warningTitle}>Before you continue</Text>
            <View style={styles.bulletRow}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>
                Complete or cancel any active delivery. Accounts with a delivery in progress cannot
                be deleted.
              </Text>
            </View>
            <View style={styles.bulletRow}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>
                Spend or withdraw your wallet balance first. A remaining balance blocks deletion.
              </Text>
            </View>
            <View style={styles.bulletRow}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>
                Transaction and delivery records required for tax, fraud prevention or legal
                compliance are kept without your name, email or phone number.
              </Text>
            </View>
          </View>

          <AccountMessage message={error} />

          <AccountField
            label="Type DELETE to confirm"
            value={confirmation}
            onChangeText={setConfirmation}
            placeholder="DELETE"
            autoCapitalize="characters"
            autoCorrect={false}
            editable={!deleting}
          />

          <AccountField
            label="Reason for leaving"
            optional
            value={reason}
            onChangeText={setReason}
            placeholder="Tell us what we could do better"
            multiline
            maxLength={500}
            editable={!deleting}
          />

          <Button
            title="Delete my account"
            variant="danger"
            loading={deleting}
            disabled={deleting}
            onPress={confirmDelete}
            style={{ marginTop: 6 }}
          />

          <Pressable
            style={styles.webLink}
            onPress={() =>
              void Linking.openURL(`${API_SOCKET_URL}/delete-account`).catch(() => undefined)
            }
          >
            <Text style={styles.webLinkText}>Can't use the app? Request deletion on the web</Text>
          </Pressable>

          <Text style={styles.footerNote}>
            Need help first? Contact support from the Help & support page and we will try to resolve
            the issue.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  warningCard: {
    backgroundColor: colors.gray100,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 18,
  },
  warningTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 10,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.red,
    marginTop: 6,
    marginRight: 10,
  },
  bulletText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
    color: colors.gray600,
  },
  webLink: {
    alignItems: 'center',
    paddingVertical: 16,
    marginTop: 8,
  },
  webLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.greenDark,
    textDecorationLine: 'underline',
  },
  footerNote: {
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '500',
    color: colors.gray500,
    textAlign: 'center',
    marginTop: 2,
  },
});
