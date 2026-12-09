import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiClient } from '../../api/client';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, radius, typography } from '../../theme';
import { Icon } from '../../components/Icon';
import { Button, DetailHeader, MenuItem } from '../../components/ui';
import {
  AccountField,
  AccountMessage,
  accountStyles,
  errorMessage,
} from './shared';

export function PersonalInfoScreen({ navigation }: any) {
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const insets = useSafeAreaInsets();
  const isRider = user?.user_type === 'rider';

  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [ninNumber, setNinNumber] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [loading, setLoading] = useState(isRider);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isRider) return;
    let active = true;
    apiClient
      .get('/riders/me')
      .then((response) => {
        if (!active) return;
        const rider = response.data?.data?.rider ?? response.data?.data ?? {};
        setDateOfBirth(rider.date_of_birth ? String(rider.date_of_birth).slice(0, 10) : '');
        setNinNumber(rider.nin_number || '');
        setEmergencyName(rider.emergency_contact_name || '');
        setEmergencyPhone(rider.emergency_contact_phone || '');
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isRider]);

  const save = async () => {
    setError(null);
    setSuccess(null);
    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      setError('Enter your first and last name.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (phone.trim().length < 8) {
      setError('Enter a valid phone number.');
      return;
    }
    if (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth.trim())) {
      setError('Enter your date of birth as YYYY-MM-DD.');
      return;
    }

    setSaving(true);
    try {
      const response = await apiClient.patch('/account/profile', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        ...(isRider
          ? {
              dateOfBirth: dateOfBirth.trim() || null,
              ninNumber: ninNumber.trim() || null,
              emergencyContactName: emergencyName.trim() || null,
              emergencyContactPhone: emergencyPhone.trim() || null,
            }
          : {}),
      });
      const updated = response.data?.data;
      if (updated) updateUser(updated);
      setSuccess('Your personal information has been saved.');
    } catch (saveError: any) {
      setError(errorMessage(saveError, 'We could not save your details. Try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={accountStyles.screen}>
      <DetailHeader
        title="Personal information"
        subtitle="Name, phone and email"
        onBack={() => navigation.goBack()}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={accountStyles.contentWithFooter}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.avatarRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(firstName.trim()[0] || 'S').toUpperCase()}
                {(lastName.trim()[0] || 'H').toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.avatarName} numberOfLines={1}>
                {firstName || lastName ? `${firstName} ${lastName}`.trim() : 'SwiftHaul account'}
              </Text>
              <Text style={styles.avatarMeta} numberOfLines={1} ellipsizeMode="tail">
                {isRider ? 'Rider account' : 'Customer account'} · {email || 'Add your email'}
              </Text>
            </View>
            <View style={styles.rolePill}>
              <Icon name={isRider ? 'bike' : 'box'} size={14} color={colors.ink} />
            </View>
          </View>

          <AccountMessage message={error} />
          <AccountMessage message={success} tone="success" />

          <AccountField
            label="First name"
            value={firstName}
            onChangeText={setFirstName}
            placeholder="First name"
            autoCapitalize="words"
          />
          <AccountField
            label="Last name"
            value={lastName}
            onChangeText={setLastName}
            placeholder="Last name"
            autoCapitalize="words"
          />
          <AccountField
            label="Email address"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            hint="Receipts and delivery updates are sent here."
          />
          <AccountField
            label="Phone number"
            value={phone}
            onChangeText={setPhone}
            placeholder="+234 800 000 0000"
            keyboardType="phone-pad"
            autoCapitalize="none"
          />

          {isRider ? (
            <>
              <Text style={styles.sectionTitle}>Rider verification</Text>
              <Text style={styles.sectionBody}>
                These details help us verify your identity and keep your account safe.
              </Text>
              <View style={{ marginTop: 16 }}>
                <AccountField
                  label="Date of birth"
                  value={dateOfBirth}
                  onChangeText={setDateOfBirth}
                  placeholder="YYYY-MM-DD"
                  keyboardType="numbers-and-punctuation"
                  autoCapitalize="none"
                  optional
                />
                <AccountField
                  label="NIN"
                  value={ninNumber}
                  onChangeText={setNinNumber}
                  placeholder="National Identification Number"
                  keyboardType="number-pad"
                  autoCapitalize="none"
                  optional
                  hint="Used only for rider verification. It is never shown to customers."
                />
                <Text style={styles.sectionTitle}>Emergency contact</Text>
                <Text style={[styles.sectionBody, { marginBottom: 16 }]}>
                  Someone we can reach if there is an emergency during a delivery.
                </Text>
                <AccountField
                  label="Contact name"
                  value={emergencyName}
                  onChangeText={setEmergencyName}
                  placeholder="Full name"
                  autoCapitalize="words"
                  optional
                />
                <AccountField
                  label="Contact phone"
                  value={emergencyPhone}
                  onChangeText={setEmergencyPhone}
                  placeholder="+234 800 000 0000"
                  keyboardType="phone-pad"
                  autoCapitalize="none"
                  optional
                />
              </View>
            </>
          ) : null}

          <Text style={styles.sectionTitle}>Security</Text>
          <View style={styles.securityCard}>
            <MenuItem
              icon="settings"
              label="Change password"
              sublabel="Keep your account secure"
              onPress={() => navigation.navigate('ChangePassword')}
              last
            />
          </View>

          {loading ? <Text style={styles.loadingHint}>Loading rider details…</Text> : null}
        </ScrollView>

        <View style={[accountStyles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
          <Button title="Save changes" loading={saving} disabled={saving} onPress={() => void save()} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

export function ChangePasswordScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    setSuccess(null);
    if (!currentPassword) {
      setError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Your new password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await apiClient.patch('/account/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Password updated. Use your new password the next time you sign in.');
    } catch (saveError: any) {
      setError(errorMessage(saveError, 'We could not update your password. Try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={accountStyles.screen}>
      <DetailHeader title="Change password" subtitle="Secure your account" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={accountStyles.contentWithFooter}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AccountMessage message={error} />
          <AccountMessage message={success} tone="success" />
          <View style={styles.passwordNotice}>
            <Icon name="settings" size={18} color={colors.ink} />
            <Text style={styles.passwordNoticeText}>
              Choose a password you do not use on another app. At least 8 characters.
            </Text>
          </View>
          <AccountField
            label="Current password"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            placeholder="Enter current password"
            autoCapitalize="none"
            secureTextEntry={!show}
          />
          <AccountField
            label="New password"
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="At least 8 characters"
            autoCapitalize="none"
            secureTextEntry={!show}
          />
          <AccountField
            label="Confirm new password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Repeat new password"
            autoCapitalize="none"
            secureTextEntry={!show}
            hint={show ? undefined : 'Tap Show to check what you typed.'}
            right={
              <Text style={styles.showText} onPress={() => setShow((value) => !value)}>
                {show ? 'Hide' : 'Show'}
              </Text>
            }
          />
        </ScrollView>
        <View style={[accountStyles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
          <Button title="Update password" loading={saving} disabled={saving} onPress={() => void save()} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.5,
  },
  avatarName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.4,
  },
  avatarMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 3,
  },
  rolePill: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    ...typography.h3,
    marginTop: 6,
  },
  sectionBody: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
    lineHeight: 17,
    marginTop: 4,
  },
  securityCard: {
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginTop: 12,
    marginBottom: 10,
  },
  loadingHint: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray400,
    textAlign: 'center',
    marginTop: 12,
  },
  passwordNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 22,
  },
  passwordNoticeText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray600,
    lineHeight: 16,
    marginLeft: 10,
  },
  showText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.greenDark,
    marginLeft: 10,
  },
});
