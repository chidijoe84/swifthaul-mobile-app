import React, { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiClient } from '../../api/client';
import { colors, radius, shadows, typography } from '../../theme';
import { Icon } from '../../components/Icon';
import {
  Badge,
  Button,
  DetailHeader,
  EmptyState,
  IconButton,
} from '../../components/ui';
import {
  AccountField,
  AccountMessage,
  accountStyles,
  errorMessage,
  ScreenLoader,
} from './shared';

const LABELS = ['Home', 'Work', 'Other'];

export function SavedAddressesScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await apiClient.get('/account/addresses');
      const rows = response.data?.data;
      setAddresses(Array.isArray(rows) ? rows : []);
      setError(null);
    } catch (loadError: any) {
      setError(errorMessage(loadError, 'We could not load your saved addresses.'));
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

  const confirmDelete = (address: any) => {
    Alert.alert('Remove address', `Remove “${address.label}” from your saved addresses?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/account/addresses/${address.id}`);
            setAddresses((previous) => previous.filter((row) => Number(row.id) !== Number(address.id)));
          } catch (deleteError: any) {
            Alert.alert('Could not remove address', errorMessage(deleteError));
          }
        },
      },
    ]);
  };

  return (
    <View style={accountStyles.screen}>
      <DetailHeader
        title="Saved addresses"
        subtitle="Pickup and drop-off shortcuts"
        onBack={() => navigation.goBack()}
        right={
          <IconButton
            name="plus"
            size={42}
            iconSize={20}
            onPress={() => navigation.navigate('AddressForm')}
          />
        }
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={accountStyles.contentWithFooter}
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
        {loading ? (
          <ScreenLoader label="Loading addresses…" />
        ) : addresses.length ? (
          addresses.map((address) => (
            <View key={address.id} style={styles.addressCard}>
              <View style={styles.addressTop}>
                <View style={styles.pinIcon}>
                  <Icon name="pin" size={18} color={colors.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.labelRow}>
                    <Text style={styles.addressLabel}>{address.label}</Text>
                    {address.is_default ? <Badge label="Default" tone="green" /> : null}
                  </View>
                  <Text style={styles.addressLine}>{address.formatted_address}</Text>
                  {address.city || address.state ? (
                    <Text style={styles.addressMeta}>
                      {[address.city, address.state].filter(Boolean).join(', ')}
                    </Text>
                  ) : null}
                  {address.contact_name || address.contact_phone ? (
                    <Text style={styles.addressMeta} numberOfLines={1}>
                      {[address.contact_name, address.contact_phone].filter(Boolean).join(' · ')}
                    </Text>
                  ) : null}
                </View>
              </View>
              <View style={styles.addressActions}>
                <Pressable
                  onPress={() => navigation.navigate('AddressForm', { address })}
                  style={({ pressed }) => [styles.actionButton, pressed && { opacity: 0.6 }]}
                >
                  <Icon name="settings" size={15} color={colors.ink} />
                  <Text style={styles.actionText}>Edit</Text>
                </Pressable>
                <View style={styles.actionDivider} />
                <Pressable
                  onPress={() => confirmDelete(address)}
                  style={({ pressed }) => [styles.actionButton, pressed && { opacity: 0.6 }]}
                >
                  <Icon name="close" size={15} color={colors.red} />
                  <Text style={[styles.actionText, { color: colors.red }]}>Remove</Text>
                </Pressable>
              </View>
            </View>
          ))
        ) : (
          <EmptyState
            icon="pin"
            title="No saved addresses"
            body="Save your home, work or regular pickup spots so dispatching is faster next time."
            actionLabel="Add an address"
            onAction={() => navigation.navigate('AddressForm')}
          />
        )}
      </ScrollView>

      <View style={[accountStyles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
        <Button
          title="Add new address"
          icon="plus"
          onPress={() => navigation.navigate('AddressForm')}
        />
      </View>
    </View>
  );
}

export function AddressFormScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const existing = route?.params?.address;
  const editing = Boolean(existing?.id);

  const [label, setLabel] = useState(existing?.label || 'Home');
  const [contactName, setContactName] = useState(existing?.contact_name || '');
  const [contactPhone, setContactPhone] = useState(existing?.contact_phone || '');
  const [formattedAddress, setFormattedAddress] = useState(existing?.formatted_address || '');
  const [city, setCity] = useState(existing?.city || '');
  const [state, setState] = useState(existing?.state || '');
  const [isDefault, setIsDefault] = useState(Boolean(existing?.is_default));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    if (!formattedAddress.trim() || formattedAddress.trim().length < 3) {
      setError('Enter the address you want to save.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        label: label.trim() || 'Other',
        contactName: contactName.trim() || null,
        contactPhone: contactPhone.trim() || null,
        formattedAddress: formattedAddress.trim(),
        city: city.trim() || null,
        state: state.trim() || null,
        latitude: Number(existing?.latitude ?? 6.4474),
        longitude: Number(existing?.longitude ?? 3.4723),
        isDefault,
      };
      if (editing) {
        await apiClient.patch(`/account/addresses/${existing.id}`, payload);
      } else {
        await apiClient.post('/account/addresses', payload);
      }
      navigation.goBack();
    } catch (saveError: any) {
      setError(errorMessage(saveError, 'We could not save this address. Try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={accountStyles.screen}>
      <DetailHeader
        title={editing ? 'Edit address' : 'New address'}
        subtitle={editing ? 'Update this shortcut' : 'Add a pickup or drop-off shortcut'}
        onBack={() => navigation.goBack()}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={accountStyles.contentWithFooter}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AccountMessage message={error} />

          <Text style={styles.fieldLabel}>Label</Text>
          <View style={styles.labelChips}>
            {LABELS.map((option) => {
              const active = label === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => setLabel(option)}
                  style={[styles.labelChip, active && styles.labelChipActive]}
                >
                  <Text style={[styles.labelChipText, active && styles.labelChipTextActive]}>{option}</Text>
                </Pressable>
              );
            })}
          </View>

          <AccountField
            label="Address"
            value={formattedAddress}
            onChangeText={setFormattedAddress}
            placeholder="Street, building and area"
            multiline
            hint="Include landmarks to help riders find you quickly."
          />
          <View style={styles.twoColumns}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <AccountField label="City" value={city} onChangeText={setCity} placeholder="Lagos" />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <AccountField label="State" value={state} onChangeText={setState} placeholder="Lagos" />
            </View>
          </View>
          <AccountField
            label="Contact name"
            value={contactName}
            onChangeText={setContactName}
            placeholder="Who should the rider ask for?"
            autoCapitalize="words"
            optional
          />
          <AccountField
            label="Contact phone"
            value={contactPhone}
            onChangeText={setContactPhone}
            placeholder="+234 800 000 0000"
            keyboardType="phone-pad"
            optional
          />

          <View style={styles.defaultRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.defaultTitle}>Use as default address</Text>
              <Text style={styles.defaultBody}>
                We will pre-select this address when you book a delivery.
              </Text>
            </View>
            <Switch
              value={isDefault}
              onValueChange={setIsDefault}
              trackColor={{ false: colors.gray200, true: colors.green }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.gray200}
            />
          </View>
        </ScrollView>

        <View style={[accountStyles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
          <Button
            title={editing ? 'Save address' : 'Add address'}
            loading={saving}
            disabled={saving}
            onPress={() => void save()}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  addressCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: radius.lg,
    marginBottom: 12,
    overflow: 'hidden',
    ...shadows.card,
  },
  addressTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
  },
  pinIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addressLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
  },
  addressLine: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.gray700,
    lineHeight: 18,
    marginTop: 4,
  },
  addressMeta: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 3,
  },
  addressActions: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray200,
    backgroundColor: colors.gray100,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink,
    marginLeft: 6,
  },
  actionDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: colors.gray200,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: colors.gray500,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  labelChips: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  labelChip: {
    height: 40,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.gray200,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  labelChipActive: {
    borderColor: colors.green,
    backgroundColor: colors.greenSoft,
  },
  labelChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gray600,
  },
  labelChipTextActive: {
    color: colors.ink,
    fontWeight: '800',
  },
  twoColumns: {
    flexDirection: 'row',
  },
  defaultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.lg,
    padding: 16,
  },
  defaultTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  defaultBody: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    lineHeight: 16,
    marginTop: 2,
  },
});
