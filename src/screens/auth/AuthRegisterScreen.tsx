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

type Role = 'customer' | 'rider';
type VehicleType = 'motorcycle' | 'bicycle' | 'car' | 'van' | 'truck';

const VEHICLES: Array<{ value: VehicleType; label: string }> = [
  { value: 'motorcycle', label: 'Bike' },
  { value: 'bicycle', label: 'Bicycle' },
  { value: 'car', label: 'Car' },
  { value: 'van', label: 'Van' },
  { value: 'truck', label: 'Truck' },
];

const ROLE_COPY: Record<
  Role,
  { icon: IconName; label: string; context: string; title: string; body: string }
> = {
  customer: {
    icon: 'box',
    label: 'Customer account',
    context: 'Send packages',
    title: 'Set up your\ncustomer account.',
    body: 'Book on-demand or scheduled deliveries, pay from your wallet and follow every package live.',
  },
  rider: {
    icon: 'bike',
    label: 'Rider application',
    context: 'Deliver and earn',
    title: 'Apply to ride\nwith SwiftHaul.',
    body: 'Tell us about you and your vehicle. Our team reviews every application before you can go online.',
  },
};

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secure,
  secureVisible,
  onToggleSecure,
  keyboardType,
  autoCapitalize = 'none',
  optional = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  secure?: boolean;
  secureVisible?: boolean;
  onToggleSecure?: () => void;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'words';
  optional?: boolean;
}) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldLabelRow}>
        <Text style={fieldLabel}>{label}</Text>
        {optional ? <Text style={styles.optional}>Optional</Text> : null}
      </View>
      <View style={styles.inputWrap}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.gray400}
          secureTextEntry={secure && !secureVisible}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          style={styles.input}
        />
        {onToggleSecure ? (
          <Pressable hitSlop={10} onPress={onToggleSecure}>
            <Text style={styles.showText}>{secureVisible ? 'Hide' : 'Show'}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function SectionHeader({ index, title, hint }: { index: string; title: string; hint: string }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionIndex}>
        <Text style={styles.sectionIndexText}>{index}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionHint}>{hint}</Text>
      </View>
    </View>
  );
}

export function AuthRegisterScreen({ navigation, route }: any) {
  const role: Role = route?.params?.role === 'rider' ? 'rider' : 'customer';
  const copy = ROLE_COPY[role];
  const rider = role === 'rider';
  const insets = useSafeAreaInsets();
  const { registerCustomer, registerRider, loading } = useAuthStore();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [vehicleType, setVehicleType] = useState<VehicleType>('motorcycle');
  const [vehicleMake, setVehicleMake] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);

    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      setError('Enter your first and last name.');
      return;
    }
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (phone.trim().length < 8) {
      setError('Enter a valid phone number, for example +234 800 000 0000.');
      return;
    }
    if (password.length < 8) {
      setError('Your password must be at least 8 characters.');
      return;
    }
    if (rider) {
      if (!vehicleMake.trim() || !vehicleModel.trim() || !plateNumber.trim()) {
        setError('Add your vehicle make, model and plate number.');
        return;
      }
      if (!termsAccepted) {
        setError('Accept the rider terms and confirm your documents are valid.');
        return;
      }
    } else if (!termsAccepted) {
      setError('Accept the SwiftHaul terms to continue.');
      return;
    }

    try {
      if (role === 'customer') {
        await registerCustomer({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
        });
      } else {
        await registerRider({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
          vehicleType,
          vehicleMake: vehicleMake.trim(),
          vehicleModel: vehicleModel.trim(),
          plateNumber: plateNumber.trim().toUpperCase(),
          emergencyContactName: emergencyName.trim() || undefined,
          emergencyContactPhone: emergencyPhone.trim() || undefined,
          termsAccepted: true,
        });
      }
    } catch (registerError: any) {
      setError(registerError?.response?.data?.message || 'We could not create your account. Try again.');
    }
  };

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 28) }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={[styles.hero, { paddingTop: Math.max(insets.top, 12) + 12 }]}>
            <View style={styles.heroTop}>
              <Pressable style={styles.backButton} onPress={() => navigation.goBack()} hitSlop={8}>
                <Icon name="chevronLeft" size={20} color={colors.ink} />
              </Pressable>

              <View style={styles.brandRow}>
                <BrandMark size={30} variant="dark" />
                <Text style={styles.wordmark}>
                  swifthaul<Text style={styles.wordmarkDot}>.</Text>
                </Text>
              </View>

              <View style={styles.stepPill}>
                <Text style={styles.stepPillText}>2 of 2</Text>
              </View>
            </View>

            <Text style={styles.eyebrow}>Create account</Text>

            <View style={styles.roleContext}>
              <View style={styles.roleContextIcon}>
                <Icon name={copy.icon} size={16} color={colors.ink} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.roleContextLabel}>Signing up as</Text>
                <Text style={styles.roleContextValue}>{copy.label}</Text>
              </View>
              <Pressable style={styles.changeButton} onPress={() => navigation.goBack()} hitSlop={8}>
                <Text style={styles.changeText}>Change</Text>
              </Pressable>
            </View>

            <Text style={styles.heroTitle}>{copy.title}</Text>
            <Text style={styles.heroBody}>{copy.body}</Text>

            <View style={styles.progressRow}>
              <View style={[styles.progressSegment, styles.progressSegmentDone]} />
              <View style={[styles.progressSegment, styles.progressSegmentActive]} />
            </View>
          </View>

          <View style={styles.formSheet}>
            {error ? (
              <View style={styles.errorBox}>
                <Icon name="close" size={14} color={colors.red} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <SectionHeader
              index="01"
              title="Your details"
              hint="Use the same details as your SwiftHaul dashboard."
            />

            <View style={styles.nameRow}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <Field
                  label="First name"
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="Ada"
                  autoCapitalize="words"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  label="Last name"
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Okafor"
                  autoCapitalize="words"
                />
              </View>
            </View>

            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
            />
            <Field
              label="Phone"
              value={phone}
              onChangeText={setPhone}
              placeholder="+234 800 000 0000"
              keyboardType="phone-pad"
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              secure
              secureVisible={showPassword}
              onToggleSecure={() => setShowPassword((value) => !value)}
            />

            {rider ? (
              <>
                <View style={styles.divider} />

                <SectionHeader
                  index="02"
                  title="Your vehicle"
                  hint="Riders use a bike, bicycle, car, van or truck."
                />

                <Text style={[fieldLabel, { marginTop: 16, marginBottom: 8 }]}>Vehicle type</Text>
                <View style={styles.vehicleRow}>
                  {VEHICLES.map((vehicle) => {
                    const active = vehicleType === vehicle.value;
                    return (
                      <Pressable
                        key={vehicle.value}
                        onPress={() => setVehicleType(vehicle.value)}
                        style={[styles.vehicleChip, active && styles.vehicleChipActive]}
                      >
                        <Text style={[styles.vehicleText, active && styles.vehicleTextActive]}>
                          {vehicle.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.nameRow}>
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <Field
                      label="Make"
                      value={vehicleMake}
                      onChangeText={setVehicleMake}
                      placeholder="Honda"
                      autoCapitalize="words"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field
                      label="Model"
                      value={vehicleModel}
                      onChangeText={setVehicleModel}
                      placeholder="CB125"
                      autoCapitalize="words"
                    />
                  </View>
                </View>
                <Field
                  label="Plate number"
                  value={plateNumber}
                  onChangeText={setPlateNumber}
                  placeholder="LAG-123-AB"
                  autoCapitalize="words"
                />

                <View style={styles.divider} />

                <SectionHeader
                  index="03"
                  title="Emergency contact"
                  hint="Recommended, so we can reach someone if needed."
                />
                <Field
                  label="Contact name"
                  value={emergencyName}
                  onChangeText={setEmergencyName}
                  placeholder="Ngozi Okafor"
                  autoCapitalize="words"
                  optional
                />
                <Field
                  label="Contact phone"
                  value={emergencyPhone}
                  onChangeText={setEmergencyPhone}
                  placeholder="+234 800 000 0000"
                  keyboardType="phone-pad"
                  optional
                />
              </>
            ) : null}

            <Pressable
              style={styles.termsRow}
              onPress={() => setTermsAccepted((value) => !value)}
            >
              <View style={[styles.checkbox, termsAccepted && styles.checkboxActive]}>
                {termsAccepted ? <Icon name="check" size={12} color={colors.ink} /> : null}
              </View>
              <Text style={styles.termsText}>
                {rider
                  ? 'I accept the SwiftHaul rider terms and confirm my vehicle documents are valid.'
                  : 'I accept the SwiftHaul terms of service and privacy policy.'}
              </Text>
            </Pressable>

            <Button
              title={rider ? 'Submit rider application' : 'Create customer account'}
              loading={loading}
              onPress={() => void submit()}
              style={{ marginTop: 22 }}
            />

            {rider ? (
              <View style={styles.reviewNote}>
                <Icon name="clock" size={16} color={colors.gray600} />
                <Text style={styles.reviewText}>
                  Rider accounts are reviewed by the SwiftHaul team. You can sign in now to track your
                  application status.
                </Text>
              </View>
            ) : (
              <View style={styles.secureNote}>
                <Icon name="check" size={14} color={colors.greenDark} />
                <Text style={styles.secureText}>
                  Your details are encrypted and only used for your SwiftHaul account.
                </Text>
              </View>
            )}

            <Pressable style={styles.signInRow} onPress={() => navigation.popToTop()} hitSlop={8}>
              <Text style={styles.signInText}>
                Already have an account? <Text style={styles.signInLink}>Sign in</Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingBottom: 40,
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
    marginTop: 26,
  },
  roleContext: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.45)',
    borderRadius: radius.md,
    padding: 10,
    marginTop: 10,
  },
  roleContextIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  roleContextLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: 'rgba(11,11,12,0.55)',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  roleContextValue: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
    marginTop: 1,
  },
  changeButton: {
    backgroundColor: 'rgba(11,11,12,0.1)',
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  changeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.ink,
  },
  heroTitle: {
    fontSize: 31,
    lineHeight: 36,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -1.3,
    marginTop: 16,
  },
  heroBody: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '500',
    color: 'rgba(11,11,12,0.7)',
    marginTop: 8,
    maxWidth: 340,
  },
  progressRow: {
    flexDirection: 'row',
    marginTop: 22,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(11,11,12,0.14)',
    marginRight: 8,
  },
  progressSegmentDone: {
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  progressSegmentActive: {
    backgroundColor: colors.ink,
  },
  formSheet: {
    flex: 1,
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    marginTop: -24,
    paddingHorizontal: 20,
    paddingTop: 22,
    ...shadows.sheet,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 4,
    marginBottom: 4,
  },
  sectionIndex: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: colors.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  sectionIndexText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.greenDark,
    letterSpacing: 0.4,
  },
  sectionTitle: {
    ...typography.h3,
    fontSize: 16,
  },
  sectionHint: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    lineHeight: 16,
    marginTop: 2,
  },
  field: {
    marginTop: 14,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optional: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gray400,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nameRow: {
    flexDirection: 'row',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    height: 52,
    marginTop: 7,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
    paddingRight: 8,
  },
  showText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.greenDark,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.gray200,
    marginVertical: 24,
  },
  vehicleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  vehicleChip: {
    borderWidth: 1.5,
    borderColor: colors.gray200,
    backgroundColor: colors.white,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginBottom: 8,
  },
  vehicleChipActive: {
    borderColor: colors.green,
    backgroundColor: colors.greenSoft,
  },
  vehicleText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray600,
  },
  vehicleTextActive: {
    color: colors.ink,
    fontWeight: '800',
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 20,
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    padding: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.gray300,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  checkboxActive: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  termsText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray600,
    lineHeight: 16,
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
  reviewNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.amberSoft,
    borderRadius: radius.md,
    padding: 12,
    marginTop: 16,
  },
  reviewText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray700,
    lineHeight: 16,
    marginLeft: 8,
  },
  secureNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingHorizontal: 12,
  },
  secureText: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray500,
    lineHeight: 15,
    marginLeft: 6,
    textAlign: 'center',
  },
  signInRow: {
    alignItems: 'center',
    paddingVertical: 20,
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
