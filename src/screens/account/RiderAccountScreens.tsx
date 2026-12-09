import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiClient } from '../../api/client';
import { colors, radius, shadows, typography } from '../../theme';
import { Icon, IconName } from '../../components/Icon';
import { Badge, Button, DetailHeader } from '../../components/ui';
import {
  AccountField,
  AccountMessage,
  accountStyles,
  errorMessage,
  ScreenLoader,
  SectionHeading,
} from './shared';

const VEHICLE_TYPES = [
  { value: 'motorcycle', label: 'Bike' },
  { value: 'bicycle', label: 'Bicycle' },
  { value: 'car', label: 'Car' },
  { value: 'van', label: 'Van' },
  { value: 'truck', label: 'Truck' },
] as const;

export function RiderVehicleScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [vehicleType, setVehicleType] = useState<string>('motorcycle');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [color, setColor] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [capacity, setCapacity] = useState('25');
  const [verified, setVerified] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/account/rider/vehicle')
      .then((response) => {
        if (!active) return;
        const vehicle = response.data?.data;
        if (!vehicle) return;
        setVehicleType(vehicle.vehicle_type || 'motorcycle');
        setMake(vehicle.make || '');
        setModel(vehicle.model || '');
        setYear(vehicle.year ? String(vehicle.year) : '');
        setColor(vehicle.color || '');
        setPlateNumber(vehicle.plate_number || '');
        setCapacity(vehicle.max_weight_kg ? String(vehicle.max_weight_kg) : '25');
        setVerified(Boolean(vehicle.is_verified));
      })
      .catch((loadError: any) => setError(errorMessage(loadError, 'We could not load your vehicle details.')))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const save = async () => {
    setError(null);
    setSuccess(null);
    if (!make.trim() || !model.trim()) {
      setError('Enter your vehicle make and model.');
      return;
    }
    if (!plateNumber.trim()) {
      setError('Enter your plate number.');
      return;
    }
    const capacityValue = Number(capacity);
    if (!Number.isFinite(capacityValue) || capacityValue <= 0) {
      setError('Enter the weight your vehicle can carry in kilograms.');
      return;
    }

    setSaving(true);
    try {
      const response = await apiClient.put('/account/rider/vehicle', {
        vehicleType,
        make: make.trim(),
        model: model.trim(),
        year: year ? Number(year) : null,
        color: color.trim() || null,
        plateNumber: plateNumber.trim().toUpperCase(),
        maxWeightKg: capacityValue,
      });
      const vehicle = response.data?.data;
      if (vehicle) setVerified(Boolean(vehicle.is_verified));
      setSuccess('Vehicle details saved. Any changes will be reviewed by our team.');
    } catch (saveError: any) {
      setError(errorMessage(saveError, 'We could not save your vehicle details.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={accountStyles.screen}>
      <DetailHeader
        title="Vehicle details"
        subtitle="Bike, plate number and capacity"
        onBack={() => navigation.goBack()}
        right={<Badge label={verified ? 'Verified' : 'Pending review'} tone={verified ? 'green' : 'amber'} />}
      />
      {loading ? (
        <ScreenLoader label="Loading vehicle…" />
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={accountStyles.contentWithFooter}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <AccountMessage message={error} />
            <AccountMessage message={success} tone="success" />

            <View style={styles.vehicleHero}>
              <View style={styles.vehicleIcon}>
                <Icon name="bike" size={28} color={colors.ink} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.vehicleTitle}>
                  {[make, model].filter(Boolean).join(' ') || 'Add your vehicle'}
                </Text>
                <Text style={styles.vehicleMeta}>
                  {plateNumber ? plateNumber.toUpperCase() : 'No plate number yet'} ·{' '}
                  {VEHICLE_TYPES.find((entry) => entry.value === vehicleType)?.label || 'Bike'}
                </Text>
              </View>
            </View>

            <Text style={styles.fieldLabel}>Vehicle type</Text>
            <View style={styles.typeRow}>
              {VEHICLE_TYPES.map((option) => {
                const active = vehicleType === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => setVehicleType(option.value)}
                    style={[styles.typeChip, active && styles.typeChipActive]}
                  >
                    <Text style={[styles.typeText, active && styles.typeTextActive]}>{option.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <AccountField label="Make" value={make} onChangeText={setMake} placeholder="e.g. Bajaj" autoCapitalize="words" />
            <AccountField label="Model" value={model} onChangeText={setModel} placeholder="e.g. Boxer" autoCapitalize="words" />
            <View style={styles.twoColumns}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <AccountField
                  label="Year"
                  value={year}
                  onChangeText={setYear}
                  placeholder="2022"
                  keyboardType="number-pad"
                  optional
                  maxLength={4}
                />
              </View>
              <View style={{ flex: 1, marginLeft: 8 }}>
                <AccountField
                  label="Colour"
                  value={color}
                  onChangeText={setColor}
                  placeholder="Black"
                  autoCapitalize="words"
                  optional
                />
              </View>
            </View>
            <AccountField
              label="Plate number"
              value={plateNumber}
              onChangeText={(value) => setPlateNumber(value.toUpperCase())}
              placeholder="LAG-123-AB"
              autoCapitalize="characters"
            />
            <AccountField
              label="Carrying capacity (kg)"
              value={capacity}
              onChangeText={setCapacity}
              placeholder="25"
              keyboardType="number-pad"
              hint="The maximum package weight you can carry on this vehicle."
            />

            <View style={styles.reviewNote}>
              <Icon name="settings" size={16} color={colors.gray500} />
              <Text style={styles.reviewNoteText}>
                Saving new vehicle details sends them for verification again. You can keep accepting jobs while
                the review is pending.
              </Text>
            </View>
          </ScrollView>

          <View style={[accountStyles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
            <Button title="Save vehicle" loading={saving} disabled={saving} onPress={() => void save()} />
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

function documentState(doc: any): { label: string; tone: 'green' | 'amber' | 'red' | 'gray' } {
  if (!doc) return { label: 'Not added', tone: 'gray' };
  if (doc.verification_status === 'verified') return { label: 'Verified', tone: 'green' };
  if (doc.verification_status === 'rejected') return { label: 'Rejected', tone: 'red' };
  return { label: 'Pending', tone: 'amber' };
}

const DOC_ICONS: Record<string, IconName> = {
  passport_photo: 'user',
  national_id: 'card',
  drivers_license: 'card',
  vehicle_registration: 'box',
  insurance: 'settings',
};

export function RiderDocumentsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [documents, setDocuments] = useState<any[]>([]);
  const [required, setRequired] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await apiClient.get('/account/rider/documents');
      const rows = response.data?.data;
      setDocuments(Array.isArray(rows) ? rows : []);
      const requirements = response.data?.meta?.required;
      setRequired(Array.isArray(requirements) ? requirements : []);
      setError(null);
    } catch (loadError: any) {
      setError(errorMessage(loadError, 'We could not load your documents.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const latestByType = new Map<string, any>();
  for (const doc of documents) {
    const existing = latestByType.get(doc.document_type);
    if (!existing || Number(doc.id) > Number(existing.id)) latestByType.set(doc.document_type, doc);
  }

  const missing = required.filter((entry) => !latestByType.get(entry.type)).length;

  return (
    <View style={accountStyles.screen}>
      <DetailHeader
        title="Documents"
        subtitle="Licence, insurance and verification"
        onBack={() => navigation.goBack()}
        right={
          !loading ? (
            <Badge
              label={missing ? `${missing} missing` : 'All added'}
              tone={missing ? 'amber' : 'green'}
            />
          ) : undefined
        }
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[accountStyles.content, { paddingBottom: Math.max(insets.bottom, 20) + 30 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.ink}
            colors={[colors.ink]}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
          />
        }
      >
        <AccountMessage message={error} />

        <View style={styles.docsHero}>
          <View style={styles.docsHeroIcon}>
            <Icon name="check" size={24} color={colors.ink} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.docsHeroTitle}>Verification status</Text>
            <Text style={styles.docsHeroBody}>
              Our team reviews every document manually, usually within 24 hours. Rejected documents show the reason
              below.
            </Text>
          </View>
        </View>

        {loading ? (
          <ScreenLoader label="Loading documents…" />
        ) : (
          <>
            <SectionHeading
              title="Required documents"
              hint="Keep these current so your rider account stays active."
              style={{ marginTop: 22 }}
            />
            {required.map((entry) => {
              const doc = latestByType.get(entry.type);
              const status = documentState(doc);
              return (
                <View key={entry.type} style={styles.docCard}>
                  <View style={styles.docTop}>
                    <View style={styles.docIcon}>
                      <Icon name={DOC_ICONS[entry.type] || 'box'} size={18} color={colors.ink} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.docTitle}>{entry.label}</Text>
                      <Text style={styles.docHint}>{entry.hint}</Text>
                    </View>
                    <Badge label={status.label} tone={status.tone} />
                  </View>
                  {doc ? (
                    <View style={styles.docMetaRow}>
                      {doc.document_number ? (
                        <Text style={styles.docMeta} numberOfLines={1}>
                          No. {doc.document_number}
                        </Text>
                      ) : null}
                      {doc.expires_at ? (
                        <Text style={styles.docMeta}>
                          Expires {String(doc.expires_at).slice(0, 10)}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                  {doc?.verification_status === 'rejected' && doc.rejection_reason ? (
                    <View style={styles.rejection}>
                      <Text style={styles.rejectionText}>{doc.rejection_reason}</Text>
                    </View>
                  ) : null}
                </View>
              );
            })}

            <View style={styles.docsNote}>
              <Icon name="chat" size={16} color={colors.gray500} />
              <Text style={styles.docsNoteText}>
                To add or replace a document, send a support request with the document type and your rider code.
              </Text>
            </View>

            <Button
              title="Request a document update"
              variant="secondary"
              icon="chat"
              style={{ marginTop: 16 }}
              onPress={() =>
                navigation.navigate('HelpSupport', {
                  prefillCategory: 'account',
                  prefillSubject: 'Document update request',
                  prefillMessage:
                    'I need help updating my rider documents. The document I want to change is: ',
                })
              }
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}

export function RiderBankScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [bankName, setBankName] = useState('');
  const [bankCode, setBankCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/account/rider/bank')
      .then((response) => {
        if (!active) return;
        const bank = response.data?.data;
        if (!bank) return;
        setBankName(bank.bank_name || '');
        setBankCode(bank.bank_code || '');
        setAccountNumber(bank.account_number || '');
        setAccountName(bank.account_name || '');
      })
      .catch((loadError: any) => setError(errorMessage(loadError, 'We could not load your bank details.')))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const save = async () => {
    setError(null);
    setSuccess(null);
    if (!bankName.trim()) {
      setError('Enter your bank name.');
      return;
    }
    if (accountNumber.replace(/\s/g, '').length < 8) {
      setError('Enter a valid account number.');
      return;
    }
    if (!accountName.trim()) {
      setError('Enter the name on the account.');
      return;
    }

    setSaving(true);
    try {
      await apiClient.put('/account/rider/bank', {
        bankName: bankName.trim(),
        bankCode: bankCode.trim() || null,
        accountNumber: accountNumber.replace(/\s/g, ''),
        accountName: accountName.trim(),
      });
      setSuccess('Your payout account has been saved.');
    } catch (saveError: any) {
      setError(errorMessage(saveError, 'We could not save your bank details.'));
    } finally {
      setSaving(false);
    }
  };

  const masked = accountNumber.length
    ? `•••• ${accountNumber.replace(/\s/g, '').slice(-4)}`
    : 'Not added';

  return (
    <View style={accountStyles.screen}>
      <DetailHeader
        title="Bank account"
        subtitle="Where your earnings are paid"
        onBack={() => navigation.goBack()}
        right={<Badge label={accountNumber ? 'Ready' : 'Missing'} tone={accountNumber ? 'green' : 'amber'} />}
      />
      {loading ? (
        <ScreenLoader label="Loading bank details…" />
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={accountStyles.contentWithFooter}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <AccountMessage message={error} />
            <AccountMessage message={success} tone="success" />

            <View style={styles.bankHero}>
              <View style={styles.bankHeroIcon}>
                <Icon name="card" size={24} color={colors.ink} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.bankHeroTitle}>{bankName || 'Your payout account'}</Text>
                <Text style={styles.bankHeroMeta}>
                  {masked}
                  {accountName ? ` · ${accountName}` : ''}
                </Text>
              </View>
            </View>

            <AccountField
              label="Bank name"
              value={bankName}
              onChangeText={setBankName}
              placeholder="e.g. GTBank"
              autoCapitalize="words"
            />
            <AccountField
              label="Bank code"
              value={bankCode}
              onChangeText={setBankCode}
              placeholder="e.g. 058"
              keyboardType="number-pad"
              optional
              hint="You can find this on your bank statement. It helps us process faster."
            />
            <AccountField
              label="Account number"
              value={accountNumber}
              onChangeText={(value) => setAccountNumber(value.replace(/[^0-9]/g, '').slice(0, 20))}
              placeholder="0123456789"
              keyboardType="number-pad"
            />
            <AccountField
              label="Account name"
              value={accountName}
              onChangeText={setAccountName}
              placeholder="Name exactly as it appears on the account"
              autoCapitalize="words"
            />

            <View style={styles.bankNote}>
              <Icon name="settings" size={16} color={colors.gray500} />
              <Text style={styles.bankNoteText}>
                Make sure the account name matches your verified rider name. Mismatched accounts may delay
                withdrawals.
              </Text>
            </View>
          </ScrollView>

          <View style={[accountStyles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
            <Button title="Save bank account" loading={saving} disabled={saving} onPress={() => void save()} />
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  vehicleHero: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.greenSoft,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 22,
  },
  vehicleIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  vehicleTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.3,
  },
  vehicleMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.gray600,
    marginTop: 3,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: colors.gray500,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  typeChip: {
    height: 40,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.gray200,
    paddingHorizontal: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginBottom: 8,
  },
  typeChipActive: {
    borderColor: colors.green,
    backgroundColor: colors.greenSoft,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.gray600,
  },
  typeTextActive: {
    color: colors.ink,
    fontWeight: '800',
  },
  twoColumns: {
    flexDirection: 'row',
  },
  reviewNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 4,
  },
  reviewNoteText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray500,
    lineHeight: 15,
    marginLeft: 8,
  },
  docsHero: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.greenSoft,
    borderRadius: radius.lg,
    padding: 16,
    marginTop: 6,
  },
  docsHeroIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  docsHeroTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
  },
  docsHeroBody: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray600,
    lineHeight: 16,
    marginTop: 3,
  },
  docCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 10,
    ...shadows.card,
  },
  docTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  docIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  docTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  docHint: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 2,
  },
  docMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray200,
  },
  docMeta: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.gray600,
    marginRight: 14,
  },
  rejection: {
    backgroundColor: colors.redSoft,
    borderRadius: radius.sm,
    padding: 10,
    marginTop: 10,
  },
  rejectionText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.red,
    lineHeight: 15,
  },
  docsNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 12,
    paddingHorizontal: 4,
  },
  docsNoteText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray500,
    lineHeight: 15,
    marginLeft: 8,
  },
  bankHero: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.ink,
    borderRadius: radius.xl,
    padding: 18,
    marginBottom: 22,
  },
  bankHeroIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  bankHeroTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.white,
  },
  bankHeroMeta: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray400,
    marginTop: 3,
  },
  bankNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 4,
  },
  bankNoteText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray500,
    lineHeight: 15,
    marginLeft: 8,
  },
});
