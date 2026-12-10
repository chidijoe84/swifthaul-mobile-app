import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { io } from 'socket.io-client';
import { apiClient, API_SOCKET_URL } from '../../api/client';
import { useAuthStore } from '../../store/useAuthStore';
import { useUnreadNotifications } from '../../hooks/useUnreadNotifications';
import { colors, fieldLabel, radius, shadows, typography } from '../../theme';
import { Icon, IconName } from '../../components/Icon';
import {
  Avatar,
  Badge,
  Button,
  DetailHeader,
  Divider,
  EmptyState,
  IconButton,
  PageHeader,
  Segmented,
  SheetHandle,
  StatTile,
} from '../../components/ui';
import { MapCanvas } from '../../components/MapCanvas';
import {
  LatLng,
  dateLabel,
  deliveryCoords,
  extractList,
  extractWalletBalance,
  firstNameOf,
  fullName,
  isActiveDelivery,
  isCompletedDelivery,
  money,
  reference,
  statusMeta,
} from '../../utils/delivery';

function errorText(error: any): string {
  return error?.response?.data?.message || 'Something went wrong. Check your connection and try again.';
}

/* ------------------------------------------------------------------ */
/* Customer home                                                       */
/* ------------------------------------------------------------------ */

export function CustomerHomeScreen({ navigation }: any) {
  const user = useAuthStore((s) => s.user);
  const { unread } = useUnreadNotifications();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const [deliveryResponse, walletResponse] = await Promise.all([
        apiClient.get('/deliveries?limit=8'),
        apiClient.get('/wallets/me'),
      ]);
      setDeliveries(extractList(deliveryResponse.data));
      setWalletBalance(extractWalletBalance(walletResponse.data));
      setFailed(false);
    } catch (error) {
      setFailed(true);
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

  const active = useMemo(() => deliveries.find(isActiveDelivery), [deliveries]);
  const coords = useMemo(() => (active ? deliveryCoords(active) : {}), [active]);
  const recent = deliveries.slice(0, 2);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const name = firstNameOf(user);

  const openActive = () => {
    if (!active) return;
    navigation.navigate('LiveTrack', { deliveryId: active.id, delivery: active });
  };

  const services: Array<{ icon: IconName; label: string; onPress: () => void }> = [
    { icon: 'box', label: 'Send', onPress: () => navigation.navigate('BookDispatch') },
    {
      icon: 'pin',
      label: 'Track',
      onPress: () => (active ? openActive() : navigation.navigate('ActivityTab')),
    },
    { icon: 'calendar', label: 'Schedule', onPress: () => navigation.navigate('BookDispatch', { mode: 'schedule' }) },
    { icon: 'wallet', label: 'Wallet', onPress: () => navigation.navigate('WalletTab') },
  ];

  return (
    <View style={styles.screen}>
      <MapCanvas pickup={coords.pickup} dropoff={coords.dropoff} style={StyleSheet.absoluteFill} />

      <View style={[styles.homeHeader, { top: Math.max(insets.top, 10) + 8 }]}>
        <Avatar name={fullName(user) || name} size={42} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.homeGreeting}>{greeting}</Text>
          <Text style={styles.homeName} numberOfLines={1}>
            {name}
          </Text>
        </View>
        <Pressable
          style={styles.headerBell}
          hitSlop={6}
          onPress={() => navigation.navigate('Notifications', { role: 'customer' })}
        >
          <Icon name="bell" size={20} color={colors.ink} />
          {unread > 0 ? (
            <View style={styles.headerBellBadge}>
              <Text style={styles.headerBellBadgeText}>{unread > 9 ? '9+' : unread}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <IconButton
        name="pin"
        onPress={() =>
          Alert.alert('Your location', 'SwiftHaul uses your current location to match you with the closest riders.')
        }
        size={44}
        iconSize={20}
        style={[styles.locateButton, { bottom: height * 0.66 + 16 }]}
      />

      <View style={[styles.homeSheet, { height: height * 0.66 }]}>
        <SheetHandle />
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.homeSheetContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void load();
              }}
              tintColor={colors.ink}
              colors={[colors.ink]}
            />
          }
        >
          <View style={styles.homeTitleRow}>
            <Text style={typography.h2}>Send with SwiftHaul</Text>
            <View style={styles.walletPill}>
              <Icon name="wallet" size={14} color={colors.greenDark} />
              <Text style={styles.walletPillText}>{money(walletBalance)}</Text>
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [styles.searchBar, pressed && { opacity: 0.85 }]}
            onPress={() => navigation.navigate('BookDispatch')}
          >
            <View style={styles.searchDot} />
            <Text style={styles.searchText}>Where should we send it?</Text>
            <View style={styles.searchGo}>
              <Icon name="arrowRight" size={18} color={colors.ink} />
            </View>
          </Pressable>

          <View style={styles.servicesRow}>
            {services.map((service) => (
              <Pressable
                key={service.label}
                onPress={service.onPress}
                style={({ pressed }) => [styles.serviceItem, pressed && { opacity: 0.65 }]}
              >
                <View style={styles.serviceIcon}>
                  <Icon name={service.icon} size={22} color={colors.ink} />
                </View>
                <Text style={styles.serviceLabel}>{service.label}</Text>
              </Pressable>
            ))}
          </View>

          {failed ? (
            <Pressable style={styles.retryRow} onPress={() => void load()}>
              <Icon name="clock" size={16} color={colors.gray600} />
              <Text style={styles.retryText}>Couldn't refresh your account</Text>
              <Text style={styles.retryAction}>Retry</Text>
            </Pressable>
          ) : null}

          {active ? (
            <Pressable style={styles.activeCard} onPress={openActive}>
              <View style={styles.activeTopRow}>
                <View style={styles.livePill}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>Live delivery</Text>
                </View>
                <Icon name="chevronRight" size={18} color={colors.gray400} />
              </View>
              <Text style={styles.activeRef}>{reference(active)}</Text>
              <Text style={styles.activeRoute} numberOfLines={1}>
                {active.pickup_address} → {active.dropoff_address}
              </Text>
              <View style={styles.activeFooter}>
                <Text style={styles.activeMeta}>{statusMeta(active.status).label}</Text>
                <Text style={styles.activeFee}>{money(active.total_fee)}</Text>
              </View>
            </Pressable>
          ) : null}

          <View style={styles.sectionRow}>
            <Text style={typography.h3}>Recent</Text>
            <Pressable hitSlop={8} onPress={() => navigation.navigate('ActivityTab')}>
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          </View>

          {loading ? (
            <ActivityIndicator style={{ marginVertical: 18 }} color={colors.ink} />
          ) : recent.length ? (
            recent.map((delivery) => {
              const meta = statusMeta(delivery.status);
              return (
                <Pressable
                  key={delivery.id}
                  style={({ pressed }) => [styles.recentRow, pressed && { opacity: 0.7 }]}
                  onPress={() => navigation.navigate('LiveTrack', { deliveryId: delivery.id, delivery })}
                >
                  <View style={styles.recentIcon}>
                    <Icon name="box" size={18} color={colors.ink} />
                  </View>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.recentRef}>{reference(delivery)}</Text>
                    <Text style={styles.recentRoute} numberOfLines={1}>
                      {delivery.pickup_address || 'Pickup'} → {delivery.dropoff_address || 'Drop-off'}
                    </Text>
                  </View>
                  <Badge label={meta.label} tone={meta.tone} />
                </Pressable>
              );
            })
          ) : (
            <EmptyState
              compact
              title="No deliveries yet"
              body="Book your first dispatch and track it live right here."
              actionLabel="Send a package"
              onAction={() => navigation.navigate('BookDispatch')}
            />
          )}
        </ScrollView>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Book a dispatch                                                     */
/* ------------------------------------------------------------------ */

type PackageSize = 'small' | 'medium' | 'large';

const PACKAGE_SIZES: Array<{ value: PackageSize; label: string; hint: string; weight: number }> = [
  { value: 'small', label: 'Small', hint: '≤ 2 kg', weight: 2 },
  { value: 'medium', label: 'Medium', hint: '≤ 5 kg', weight: 5 },
  { value: 'large', label: 'Large', hint: '≤ 10 kg', weight: 10 },
];

const SCHEDULE_SLOTS = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dayOptionLabel(offset: number): string {
  if (offset === 0) return 'Today';
  if (offset === 1) return 'Tomorrow';
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${DAY_NAMES[date.getDay()]} ${date.getDate()}`;
}

function dayOptionDate(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${DAY_NAMES[date.getDay()]} ${date.getDate()} ${date.toLocaleDateString(undefined, {
    month: 'short',
  })}`;
}

function buildScheduledDate(offset: number, time: string): Date {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const [hours, minutes] = time.split(':').map(Number);
  date.setHours(hours || 8, minutes || 0, 0, 0);
  return date;
}

function availableSlotsForDay(offset: number): string[] {
  if (offset !== 0) return SCHEDULE_SLOTS;
  const cutoff = Date.now() + 45 * 60 * 1000;
  return SCHEDULE_SLOTS.filter((slot) => buildScheduledDate(0, slot).getTime() > cutoff);
}

export function BookDispatchScreen({ navigation, route }: any) {
  const user = useAuthStore((s) => s.user);
  const insets = useSafeAreaInsets();
  const startScheduled = route?.params?.mode === 'schedule';
  const initialTodaySlots = startScheduled ? availableSlotsForDay(0) : [];
  const [pickupAddress, setPickupAddress] = useState('14 Admiralty Way, Lekki Phase 1, Lagos');
  const [dropoffAddress, setDropoffAddress] = useState('42 Allen Avenue, Ikeja, Lagos');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [packageDescription, setPackageDescription] = useState('');
  const [packageSize, setPackageSize] = useState<PackageSize>('small');
  const [deliveryMode, setDeliveryMode] = useState<'now' | 'schedule'>(
    startScheduled ? 'schedule' : 'now'
  );
  const [dayOffset, setDayOffset] = useState(
    startScheduled && initialTodaySlots.length === 0 ? 1 : 0
  );
  const [timeSlot, setTimeSlot] = useState(
    startScheduled
      ? availableSlotsForDay(initialTodaySlots.length === 0 ? 1 : 0)[0] ?? '08:00'
      : '10:00'
  );
  const [quote, setQuote] = useState<any>(null);
  const [quoting, setQuoting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'cod'>('wallet');
  const [error, setError] = useState<string | null>(null);

  const daySlots = useMemo(() => availableSlotsForDay(dayOffset), [dayOffset]);
  const scheduledDate = useMemo(
    () =>
      deliveryMode === 'schedule' && timeSlot ? buildScheduledDate(dayOffset, timeSlot) : null,
    [deliveryMode, dayOffset, timeSlot]
  );
  const scheduledPickupAt = scheduledDate ? scheduledDate.toISOString() : null;

  const requestQuote = useCallback(async () => {
    setQuoting(true);
    setError(null);
    const size = PACKAGE_SIZES.find((entry) => entry.value === packageSize) ?? PACKAGE_SIZES[0];
    try {
      const response = await apiClient.post('/pricing/quote', {
        pickupLat: 6.4474,
        pickupLng: 3.4723,
        dropoffLat: 6.6018,
        dropoffLng: 3.3515,
        deliveryType: deliveryMode === 'schedule' ? 'scheduled' : 'express',
        packageCategory: 'parcels',
        packageSize: size.value,
        weightKg: size.weight,
        ...(scheduledPickupAt ? { scheduledPickupAt } : {}),
      });
      setQuote(response.data.data);
    } catch (quoteError) {
      setError(errorText(quoteError));
    } finally {
      setQuoting(false);
    }
  }, [packageSize, deliveryMode, scheduledPickupAt]);

  useEffect(() => {
    void requestQuote();
  }, [requestQuote]);

  useEffect(() => {
    apiClient
      .get('/wallets/me')
      .then((response) => setWalletBalance(extractWalletBalance(response.data)))
      .catch(() => undefined);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      apiClient
        .get('/account/payment-methods')
        .then((response) => {
          if (!active) return;
          const preferred = response.data?.data?.defaultPaymentMethod;
          if (preferred === 'wallet' || preferred === 'cod') setPaymentMethod(preferred);
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, [])
  );

  const selectedSize = PACKAGE_SIZES.find((entry) => entry.value === packageSize) ?? PACKAGE_SIZES[0];

  const handleConfirm = async () => {
    if (!pickupAddress.trim() || !dropoffAddress.trim()) {
      setError('Add both a pickup and a drop-off address.');
      return;
    }
    if (!recipientName.trim() || !recipientPhone.trim()) {
      setError('Add the recipient name and phone number so the rider can deliver.');
      return;
    }
    if (deliveryMode === 'schedule' && !scheduledPickupAt) {
      setError('Choose a pickup day and time for your scheduled dispatch.');
      return;
    }
    if (!quote) {
      void requestQuote();
      return;
    }

    setConfirming(true);
    setError(null);
    try {
      const response = await apiClient.post('/deliveries', {
        deliveryType: deliveryMode === 'schedule' ? 'scheduled' : 'express',
        packageCategory: 'parcels',
        packageSize,
        totalWeightKg: selectedSize.weight,
        packageDescription: packageDescription.trim() || 'Parcel dispatch',
        senderName: fullName(user),
        senderPhone: user?.phone || '',
        pickupAddress,
        pickupLat: 6.4474,
        pickupLng: 3.4723,
        recipientName,
        recipientPhone,
        dropoffAddress,
        dropoffLat: 6.6018,
        dropoffLng: 3.3515,
        paymentMethod,
        ...(scheduledPickupAt ? { scheduledPickupAt } : {}),
      });
      const created = response.data?.data?.delivery ?? response.data?.data;
      navigation.replace('LiveTrack', { deliveryId: created?.id, delivery: created });
    } catch (confirmError) {
      setError(errorText(confirmError));
    } finally {
      setConfirming(false);
    }
  };

  return (
    <View style={styles.screen}>
      <DetailHeader
        title="Send a package"
        subtitle={deliveryMode === 'schedule' ? 'Scheduled dispatch' : 'SwiftHaul express'}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.bookContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.routeCard}>
          <View style={styles.routeRailTall}>
            <View style={styles.pickupDot} />
            <View style={styles.routeLine} />
            <View style={styles.dropoffDot} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={fieldLabel}>Pickup</Text>
            <TextInput
              value={pickupAddress}
              onChangeText={setPickupAddress}
              placeholder="Where should we pick it up?"
              placeholderTextColor={colors.gray400}
              style={styles.routeInput}
            />
            <Divider style={{ marginVertical: 12 }} />
            <Text style={fieldLabel}>Drop-off</Text>
            <TextInput
              value={dropoffAddress}
              onChangeText={setDropoffAddress}
              placeholder="Where is it going?"
              placeholderTextColor={colors.gray400}
              style={styles.routeInput}
            />
          </View>
        </View>

        <Text style={[typography.h3, { marginTop: 24, marginBottom: 10 }]}>When?</Text>
        <View style={styles.sectionCard}>
          <Segmented
            options={[
              { label: 'Send now', value: 'now' },
              { label: 'Schedule', value: 'schedule' },
            ]}
            value={deliveryMode}
            onChange={(next) => {
              if (next === 'now') {
                setDeliveryMode('now');
                setQuote(null);
                return;
              }
              const todaySlots = availableSlotsForDay(dayOffset);
              if (!todaySlots.length) {
                const tomorrowSlots = availableSlotsForDay(1);
                setDayOffset(1);
                setTimeSlot(tomorrowSlots[0] ?? '08:00');
              } else if (!todaySlots.includes(timeSlot)) {
                setTimeSlot(todaySlots[0]);
              }
              setDeliveryMode('schedule');
            }}
          />

          {deliveryMode === 'schedule' ? (
            <>
              <Text style={[fieldLabel, { marginTop: 18, marginBottom: 8 }]}>Pickup day</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -4 }}>
                {Array.from({ length: 7 }, (_, offset) => {
                  const active = offset === dayOffset;
                  const disabled = availableSlotsForDay(offset).length === 0;
                  return (
                    <Pressable
                      key={offset}
                      disabled={disabled}
                      onPress={() => {
                        setDayOffset(offset);
                        const slots = availableSlotsForDay(offset);
                        if (!slots.includes(timeSlot)) setTimeSlot(slots[0] ?? '');
                      }}
                      style={[
                        styles.dayChip,
                        active && styles.dayChipActive,
                        disabled && styles.dayChipDisabled,
                      ]}
                    >
                      <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>
                        {dayOptionLabel(offset)}
                      </Text>
                      <Text style={[styles.dayChipDate, active && styles.dayChipDateActive]}>
                        {dayOptionDate(offset)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={[fieldLabel, { marginTop: 16, marginBottom: 8 }]}>Pickup time</Text>
              <View style={styles.slotRow}>
                {daySlots.map((slot) => {
                  const active = slot === timeSlot;
                  return (
                    <Pressable
                      key={slot}
                      onPress={() => setTimeSlot(slot)}
                      style={[styles.slotChip, active && styles.slotChipActive]}
                    >
                      <Text style={[styles.slotText, active && styles.slotTextActive]}>{slot}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.scheduleNote}>
                <Icon name="clock" size={15} color={colors.greenDark} />
                <Text style={styles.scheduleNoteText}>
                  {scheduledDate
                    ? `Rider pickup on ${dayOptionDate(dayOffset)} at ${timeSlot}. We'll start matching 30 minutes before.`
                    : 'Choose a day and time for your pickup.'}
                </Text>
              </View>
            </>
          ) : (
            <View style={styles.scheduleNote}>
              <Icon name="arrowRight" size={15} color={colors.greenDark} />
              <Text style={styles.scheduleNoteText}>
                We will match you with the closest rider as soon as you confirm.
              </Text>
            </View>
          )}
        </View>

        <Text style={[typography.h3, { marginTop: 24, marginBottom: 10 }]}>Package details</Text>
        <View style={styles.sectionCard}>
          <TextInput
            value={packageDescription}
            onChangeText={setPackageDescription}
            placeholder="What are we sending? (optional)"
            placeholderTextColor={colors.gray400}
            style={styles.input}
          />
          <Text style={[fieldLabel, { marginTop: 16, marginBottom: 8 }]}>Package size</Text>
          <View style={styles.sizeRow}>
            {PACKAGE_SIZES.map((size) => {
              const active = size.value === packageSize;
              return (
                <Pressable
                  key={size.value}
                  onPress={() => setPackageSize(size.value)}
                  style={[styles.sizeChip, active && styles.sizeChipActive]}
                >
                  <Text style={styles.sizeTitle}>{size.label}</Text>
                  <Text style={styles.sizeHint}>{size.hint}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Text style={[typography.h3, { marginTop: 24, marginBottom: 10 }]}>Recipient</Text>
        <View style={styles.sectionCard}>
          <TextInput
            value={recipientName}
            onChangeText={setRecipientName}
            placeholder="Recipient full name"
            placeholderTextColor={colors.gray400}
            style={styles.input}
          />
          <TextInput
            value={recipientPhone}
            onChangeText={setRecipientPhone}
            placeholder="Recipient phone number"
            placeholderTextColor={colors.gray400}
            keyboardType="phone-pad"
            style={[styles.input, { marginTop: 10 }]}
          />
        </View>

        <Text style={[typography.h3, { marginTop: 24, marginBottom: 10 }]}>Price</Text>
        {quote ? (
          <View style={styles.quoteCard}>
            <View style={styles.quoteTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.quoteLabel}>Estimated total</Text>
                <Text style={styles.quoteAmount}>
                  {money(quote.totalFee ?? quote.total_fee ?? quote.total)}
                </Text>
              </View>
              <View style={styles.quoteChip}>
                <Icon name="clock" size={14} color={colors.white} />
                <Text style={styles.quoteChipText}>
                  {quote.estimatedDurationMins ?? quote.estimatedDuration ?? '—'} min
                </Text>
              </View>
            </View>
            <View style={styles.quoteStats}>
              <Text style={styles.quoteStat}>{quote.distanceKm ? `${quote.distanceKm} km` : '— km'}</Text>
              <View style={styles.quoteStatDot} />
              <Text style={styles.quoteStat}>{deliveryMode === 'schedule' ? 'Scheduled' : 'Express'}</Text>
              <View style={styles.quoteStatDot} />
              <Text style={styles.quoteStat}>Upfront price</Text>
            </View>
          </View>
        ) : (
          <View style={styles.quotePlaceholder}>
            {quoting ? (
              <ActivityIndicator color={colors.ink} />
            ) : (
              <Icon name="wallet" size={22} color={colors.gray600} />
            )}
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.quotePlaceholderTitle}>
                {quoting ? 'Calculating your upfront price…' : 'Get an upfront price'}
              </Text>
              <Text style={styles.quotePlaceholderBody}>
                {quoting ? 'This only takes a second.' : 'See the full price before you book.'}
              </Text>
            </View>
            {!quoting ? (
              <Pressable onPress={() => void requestQuote()} style={styles.quoteRetry}>
                <Text style={styles.quoteRetryText}>Try again</Text>
              </Pressable>
            ) : null}
          </View>
        )}

        <Pressable
          onPress={() => navigation.navigate('PaymentMethods')}
          style={({ pressed }) => [styles.payRow, pressed && { opacity: 0.7 }]}
        >
          <View style={styles.payIcon}>
            <Icon name={paymentMethod === 'cod' ? 'card' : 'wallet'} size={20} color={colors.ink} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.payTitle}>
              {paymentMethod === 'cod' ? 'Cash on delivery' : 'SwiftHaul Wallet'}
            </Text>
            <Text style={styles.payMeta}>
              {paymentMethod === 'cod'
                ? 'Pay the rider when your package arrives'
                : walletBalance === null
                ? 'Charged instantly'
                : `${money(walletBalance)} available`}
            </Text>
          </View>
          <Text style={styles.payChange}>Change</Text>
        </Pressable>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        <View style={{ height: 120 }} />
      </ScrollView>

      <View style={[styles.bookFooter, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
        <Button
          title={
            quote
              ? `Confirm · ${money(quote.totalFee ?? quote.total_fee ?? quote.total)}`
              : quoting
              ? 'Getting price…'
              : 'See delivery price'
          }
          loading={quoting || confirming}
          onPress={quote ? handleConfirm : () => void requestQuote()}
        />
        <Text style={styles.footerNote}>
          Upfront price · No hidden fees · {paymentMethod === 'cod' ? 'Pay on delivery' : 'Pay from wallet'}
        </Text>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Live tracking                                                       */
/* ------------------------------------------------------------------ */

export function LiveTrackScreen({ route, navigation }: any) {
  const params = route.params ?? {};
  const { deliveryId, delivery } = params;
  const token = useAuthStore((s) => s.accessToken);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState<any>(delivery);
  const [riderCoords, setRiderCoords] = useState<LatLng | null>(null);

  useEffect(() => {
    if (!deliveryId) return;
    let mounted = true;
    apiClient
      .get(`/deliveries/${deliveryId}`)
      .then((response) => {
        const next = response.data?.data;
        if (mounted && next) setCurrent(next);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [deliveryId]);

  useEffect(() => {
    if (!token) return;
    const socket = io(API_SOCKET_URL, { auth: { token } });
    socket.emit('join:delivery', { deliveryId });
    socket.on('delivery:location', (location: any) => {
      const latitude = Number(location?.latitude ?? location?.lat);
      const longitude = Number(location?.longitude ?? location?.lng ?? location?.lon);
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
        setRiderCoords({ latitude, longitude });
      }
    });
    const onStatus = (payload: any) => {
      const nextStatus = payload?.status ?? payload?.toStatus ?? payload?.data?.status;
      if (nextStatus) {
        setCurrent((previous: any) => ({ ...(previous ?? {}), status: nextStatus }));
      }
    };
    socket.on('delivery:status_changed', onStatus);
    socket.on('delivery:status', onStatus);
    return () => {
      socket.disconnect();
    };
  }, [deliveryId, token]);

  const coords = useMemo(() => deliveryCoords(current), [current]);
  const meta = statusMeta(current?.status);
  const rider = current?.rider ?? current?.rider_profile ?? null;
  const riderName = (rider ? fullName(rider) : '') || current?.rider_name || '';
  const riderPhone = rider?.phone || current?.rider_phone || '';
  const status = String(current?.status || '').toLowerCase();
  const delivered = status === 'delivered' || status === 'completed';
  const picked = ['picked_up', 'heading_to_destination', 'arrived_at_destination', 'delivered', 'completed'].includes(status);
  const onWay = ['heading_to_destination', 'arrived_at_destination', 'delivered', 'completed'].includes(status);
  const headingToPickup = ['assigned', 'accepted', 'heading_to_pickup', 'arrived_at_pickup'].includes(status);
  const scheduledPickup = current?.scheduled_pickup_at ? new Date(current.scheduled_pickup_at) : null;
  const scheduledFuture =
    scheduledPickup && !Number.isNaN(scheduledPickup.getTime()) && scheduledPickup.getTime() > Date.now();
  const scheduledLabel = scheduledFuture
    ? scheduledPickup.toLocaleString(undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  const title = delivered
    ? 'Delivered successfully'
    : onWay
    ? 'Your package is on the way'
    : headingToPickup
    ? 'Rider is heading to pickup'
    : scheduledFuture
    ? 'Delivery scheduled'
    : 'Finding your rider';
  const subtitle = delivered
    ? 'The recipient has received your package.'
    : onWay
    ? 'Follow the rider live on the map.'
    : headingToPickup
    ? 'Hand your package to the rider when they arrive.'
    : scheduledFuture
    ? `Pickup booked for ${scheduledLabel}. We will match you with a rider before then.`
    : 'Matching you with the closest rider nearby.';

  const steps = [
    { key: 'confirmed', label: 'Confirmed', done: true },
    { key: 'picked', label: 'Picked up', done: picked },
    { key: 'moving', label: 'On the way', done: onWay },
    { key: 'done', label: 'Delivered', done: delivered },
  ];

  const callRider = () => {
    const phone = riderPhone;
    if (phone) {
      void Linking.openURL(`tel:${phone}`);
    } else {
      Alert.alert('Call rider', 'The rider contact will appear here as soon as they are assigned.');
    }
  };

  const messageRider = () => {
    if (!deliveryId) {
      Alert.alert('Message rider', 'Chat becomes available as soon as the delivery is created.');
      return;
    }
    navigation.navigate('Chat', {
      deliveryId: Number(deliveryId),
      title: riderName ? `Chat with ${riderName}` : 'Rider chat',
      role: 'customer',
    });
  };

  return (
    <View style={styles.screen}>
      <MapCanvas
        pickup={coords.pickup}
        dropoff={coords.dropoff}
        rider={riderCoords}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.trackTopBar, { top: Math.max(insets.top, 10) + 8 }]}>
        <IconButton name="chevronLeft" onPress={() => navigation.goBack()} size={44} iconSize={20} />
        <View style={styles.trackTopPill}>
          <View style={[styles.liveDot, { backgroundColor: delivered ? colors.greenDark : colors.green }]} />
          <Text style={styles.trackTopPillText}>{delivered ? 'Delivered' : 'Live tracking'}</Text>
        </View>
        <View style={{ width: 44 }} />
      </View>

      <View style={[styles.trackSheet, { height: height * 0.58 }]}>
        <SheetHandle />
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={styles.trackSheetContent}>
          <View style={styles.trackTitleRow}>
            <View style={{ flex: 1 }}>
              <Text style={typography.h2}>{title}</Text>
              <Text style={styles.trackSubtitle}>{subtitle}</Text>
            </View>
            <Badge label={meta.label} tone={meta.tone} />
          </View>

          <View style={styles.stepsRow}>
            {steps.map((step, index) => (
              <React.Fragment key={step.key}>
                <View style={styles.stepItem}>
                  <View style={[styles.stepDot, step.done && styles.stepDotDone]}>
                    {step.done ? (
                      <Icon name="check" size={11} color={colors.ink} />
                    ) : (
                      <View style={styles.stepDotIdle} />
                    )}
                  </View>
                  <Text style={[styles.stepLabel, step.done && styles.stepLabelDone]} numberOfLines={1}>
                    {step.label}
                  </Text>
                </View>
                {index < steps.length - 1 ? (
                  <View style={[styles.stepConnector, steps[index + 1].done && styles.stepConnectorDone]} />
                ) : null}
              </React.Fragment>
            ))}
          </View>

          {riderName ? (
            <View style={styles.riderCard}>
              <Avatar name={riderName} size={48} tone="dark" />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.riderName}>{riderName}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
                  <Icon name="star" size={12} color={colors.amber} />
                  <Text style={styles.riderMeta}>
                    {rider?.rating ?? '4.9'} · SwiftHaul rider
                  </Text>
                </View>
              </View>
              <Pressable style={styles.riderAction} onPress={messageRider}>
                <Icon name="chat" size={18} color={colors.ink} />
              </Pressable>
              <Pressable style={[styles.riderAction, styles.riderActionCall]} onPress={callRider}>
                <Icon name="phone" size={18} color={colors.ink} />
              </Pressable>
            </View>
          ) : !delivered && !headingToPickup && !picked && !scheduledFuture ? (
            <View style={styles.matchingCard}>
              <ActivityIndicator color={colors.ink} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.matchingTitle}>Matching you with a rider</Text>
                <Text style={styles.matchingMeta}>This usually takes under a minute.</Text>
              </View>
            </View>
          ) : null}

          <View style={styles.detailsCard}>
            <View style={styles.addrRow}>
              <View style={styles.pickupDotSmall} />
              <Text style={styles.addrText} numberOfLines={1}>
                {current?.pickup_address || 'Pickup address'}
              </Text>
            </View>
            <View style={[styles.addrRow, { marginTop: 10 }]}>
              <View style={styles.dropoffDotSmall} />
              <Text style={styles.addrText} numberOfLines={1}>
                {current?.dropoff_address || 'Drop-off address'}
              </Text>
            </View>
            <Divider style={{ marginVertical: 14 }} />
            <View style={styles.metaGrid}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.metaLabel}>Recipient</Text>
                <Text style={styles.metaValue} numberOfLines={1}>
                  {current?.recipient_name || '—'}
                </Text>
              </View>
              <View style={{ flex: 1, paddingHorizontal: 8 }}>
                <Text style={styles.metaLabel}>Total</Text>
                <Text style={styles.metaValue}>{money(current?.total_fee)}</Text>
              </View>
              <View style={{ flex: 1, paddingLeft: 8 }}>
                <Text style={styles.metaLabel}>Reference</Text>
                <Text style={styles.metaValue} numberOfLines={1}>
                  {reference(current)}
                </Text>
              </View>
            </View>
          </View>

          <Pressable
            style={styles.helpRow}
            onPress={() => Alert.alert('Need help?', 'Our support team is available 7 days a week at support@swifthaul.ng.')}
          >
            <Icon name="chat" size={16} color={colors.gray600} />
            <Text style={styles.helpText}>Need help with this delivery?</Text>
            <Icon name="chevronRight" size={15} color={colors.gray400} />
          </Pressable>
        </ScrollView>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Deliveries / activity                                               */
/* ------------------------------------------------------------------ */

type ActivityFilter = 'all' | 'active' | 'completed';

export function ActivityScreen({ navigation }: any) {
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await apiClient.get('/deliveries?limit=30');
      setDeliveries(extractList(response.data));
      setFailed(false);
    } catch (error) {
      setFailed(true);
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

  const filtered = deliveries.filter((delivery) => {
    if (filter === 'active') return isActiveDelivery(delivery);
    if (filter === 'completed') return isCompletedDelivery(delivery);
    return true;
  });

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageHeader
        title="Deliveries"
        subtitle={`${deliveries.length} shipment${deliveries.length === 1 ? '' : 's'} on SwiftHaul`}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
            tintColor={colors.ink}
            colors={[colors.ink]}
          />
        }
      >
        <Segmented
          options={[
            { label: 'All', value: 'all' },
            { label: 'Active', value: 'active' },
            { label: 'Completed', value: 'completed' },
          ]}
          value={filter}
          onChange={setFilter}
          style={{ marginBottom: 18 }}
        />

        {loading ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.ink} />
        ) : filtered.length ? (
          filtered.map((delivery) => {
            const meta = statusMeta(delivery.status);
            return (
              <Pressable
                key={delivery.id}
                style={({ pressed }) => [styles.deliveryCard, pressed && { opacity: 0.8 }]}
                onPress={() => navigation.navigate('LiveTrack', { deliveryId: delivery.id, delivery })}
              >
                <View style={styles.deliveryCardTop}>
                  <Text style={styles.deliveryRef}>{reference(delivery)}</Text>
                  <Badge label={meta.label} tone={meta.tone} />
                </View>

                <View style={styles.deliveryRouteRow}>
                  <View style={styles.routeRailTall}>
                    <View style={styles.pickupDotSmall} />
                    <View style={styles.routeLine} />
                    <View style={styles.dropoffDotSmall} />
                  </View>
                  <View style={{ flex: 1, paddingLeft: 4 }}>
                    <Text style={styles.routeAddress} numberOfLines={1}>
                      {delivery.pickup_address || 'Pickup'}
                    </Text>
                    <Text style={[styles.routeAddress, { marginTop: 16 }]} numberOfLines={1}>
                      {delivery.dropoff_address || 'Drop-off'}
                    </Text>
                  </View>
                </View>

                <View style={styles.deliveryCardFooter}>
                  <Text style={styles.deliveryMeta}>{dateLabel(delivery.created_at)}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={styles.deliveryFee}>{money(delivery.total_fee)}</Text>
                    <Icon name="chevronRight" size={16} color={colors.gray400} style={{ marginLeft: 6 }} />
                  </View>
                </View>
              </Pressable>
            );
          })
        ) : failed ? (
          <EmptyState
            icon="clock"
            title="Couldn't load deliveries"
            body="Check your connection and try again."
            actionLabel="Retry"
            onAction={() => void load()}
          />
        ) : (
          <EmptyState
            icon="box"
            title={filter === 'all' ? 'No deliveries yet' : `No ${filter} deliveries`}
            body="Your SwiftHaul shipments will show up here."
            actionLabel="Send a package"
            onAction={() => navigation.navigate('BookDispatch')}
          />
        )}
      </ScrollView>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Wallet                                                              */
/* ------------------------------------------------------------------ */

export function WalletScreen({ navigation }: any) {
  const [balance, setBalance] = useState(0);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [walletResponse, deliveryResponse] = await Promise.all([
        apiClient.get('/wallets/me'),
        apiClient.get('/deliveries?limit=20'),
      ]);
      setBalance(extractWalletBalance(walletResponse.data));
      setTransactions(extractList(walletResponse.data, 'transactions'));
      setDeliveries(extractList(deliveryResponse.data));
    } catch (error) {
      // Keep the last known balance; the pull-to-refresh gesture can retry.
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

  const spent = deliveries.reduce((sum, delivery) => sum + Number(delivery.total_fee || 0), 0);

  const comingSoon = (title: string) =>
    Alert.alert(title, 'This is coming soon to the mobile app. You can manage it from the SwiftHaul web dashboard.');

  const transactionMeta = (transaction: any) => {
    const category = String(transaction.category || '').replace(/_/g, ' ');
    if (transaction.related_delivery_id) return `Delivery #${transaction.related_delivery_id}`;
    if (category) return category.charAt(0).toUpperCase() + category.slice(1);
    return 'Wallet transaction';
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageHeader title="Wallet" subtitle="Pay every dispatch from your balance" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
            tintColor={colors.ink}
            colors={[colors.ink]}
          />
        }
      >
        <View style={styles.walletCard}>
          <View style={styles.walletCardTop}>
            <Text style={styles.walletLabel}>Available balance</Text>
            <View style={styles.walletTag}>
              <View style={styles.walletTagDot} />
              <Text style={styles.walletTagText}>SwiftHaul wallet</Text>
            </View>
          </View>
          <Text style={styles.walletAmount}>{money(balance)}</Text>
          <View style={styles.walletActions}>
            <Button
              title="Top up"
              icon="plus"
              size="md"
              style={{ flex: 1 }}
              onPress={() => navigation.navigate('WalletTopUp', { balance })}
            />
            <Button
              title="Withdraw"
              variant="onDark"
              size="md"
              style={{ flex: 1, marginLeft: 10 }}
              onPress={() => comingSoon('Withdraw')}
            />
          </View>
        </View>

        <View style={styles.statsRow}>
          <StatTile label="Recent spend" value={money(spent)} style={{ marginRight: 10 }} />
          <StatTile label="Deliveries" value={String(deliveries.length)} />
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoIcon}>
            <Icon name="check" size={16} color={colors.ink} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.infoTitle}>Fast, cashless payments</Text>
            <Text style={styles.infoBody}>
              Every dispatch is charged instantly from your wallet. No cash, no delays.
            </Text>
          </View>
        </View>

        <View style={styles.sectionRow}>
          <Text style={typography.h3}>Wallet activity</Text>
        </View>

        {loading ? (
          <ActivityIndicator style={{ marginTop: 20 }} color={colors.ink} />
        ) : transactions.length ? (
          transactions.slice(0, 12).map((transaction) => {
            const credit = String(transaction.direction) === 'credit';
            return (
              <View key={transaction.id} style={styles.txRow}>
                <View style={[styles.txIcon, credit && styles.txIconCredit]}>
                  <Icon name={credit ? 'plus' : 'box'} size={18} color={colors.ink} />
                </View>
                <View style={{ flex: 1, marginRight: 10 }}>
                  <Text style={styles.txTitle} numberOfLines={1}>
                    {transaction.description || transactionMeta(transaction)}
                  </Text>
                  <Text style={styles.txMeta} numberOfLines={1}>
                    {dateLabel(transaction.created_at)} · {transactionMeta(transaction)}
                  </Text>
                </View>
                <Text style={[styles.txAmount, credit && styles.txAmountCredit]}>
                  {credit ? '+' : '−'}
                  {money(transaction.amount)}
                </Text>
              </View>
            );
          })
        ) : (
          <EmptyState
            compact
            icon="wallet"
            title="No wallet activity"
            body="Top-ups and delivery payments will appear here."
          />
        )}
      </ScrollView>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Customer account                                                    */
/* ------------------------------------------------------------------ */

export function CustomerAccountScreen({ navigation }: any) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const insets = useSafeAreaInsets();

  const confirmLogout = () => {
    Alert.alert('Sign out', 'You will need to sign in again to send or track deliveries.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void logout() },
    ]);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageHeader title="Account" subtitle="Manage your SwiftHaul profile" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
      >
        <View style={styles.profileCard}>
          <Avatar name={fullName(user)} size={62} />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={styles.profileName} numberOfLines={1}>
              {fullName(user) || 'SwiftHaul customer'}
            </Text>
            <Text style={styles.profileMeta} numberOfLines={1}>
              {user?.phone || user?.email || 'Welcome to SwiftHaul'}
            </Text>
            <View style={styles.profileBadgeRow}>
              <Badge label="Customer" tone="green" />
            </View>
          </View>
        </View>

        <View style={styles.menuCard}>
          <MenuItemRow
            icon="user"
            label="Personal information"
            sublabel="Name, phone and email"
            onPress={() => navigation.navigate('PersonalInfo')}
          />
          <MenuItemRow
            icon="pin"
            label="Saved addresses"
            sublabel="Pickup and drop-off shortcuts"
            onPress={() => navigation.navigate('SavedAddresses')}
          />
          <MenuItemRow
            icon="card"
            label="Payment methods"
            sublabel="Wallet, cash and top-ups"
            onPress={() => navigation.navigate('PaymentMethods')}
          />
          <MenuItemRow
            icon="bell"
            label="Notifications"
            sublabel="Delivery updates and offers"
            onPress={() => navigation.navigate('Notifications', { role: 'customer' })}
          />
          <MenuItemRow
            icon="chat"
            label="Help & support"
            sublabel="We reply in minutes"
            onPress={() => navigation.navigate('HelpSupport')}
          />
          <MenuItemRow
            icon="settings"
            label="Privacy policy"
            sublabel="How we handle your data"
            onPress={() => navigation.navigate('Legal', { document: 'privacy' })}
          />
          <MenuItemRow
            icon="card"
            label="Terms & conditions"
            sublabel="The rules for using SwiftHaul"
            onPress={() => navigation.navigate('Legal', { document: 'terms' })}
          />
          <MenuItemRow
            icon="close"
            label="Delete account"
            sublabel="Permanently remove your profile"
            danger
            onPress={() => navigation.navigate('DeleteAccount')}
            last
          />
        </View>

        <Button
          title="Sign out"
          variant="outline"
          onPress={confirmLogout}
          style={{ marginTop: 22 }}
          textStyle={{ color: colors.red }}
        />

        <Text style={styles.version}>SwiftHaul · v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

function MenuItemRow({
  icon,
  label,
  sublabel,
  onPress,
  last,
  danger,
}: {
  icon: IconName;
  label: string;
  sublabel: string;
  onPress: () => void;
  last?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.menuRow, !last && styles.menuRowBorder, pressed && { opacity: 0.6 }]}
    >
      <View style={[styles.menuIcon, danger && { backgroundColor: colors.redSoft }]}>
        <Icon name={icon} size={19} color={danger ? colors.red : colors.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuLabel, danger && { color: colors.red }]}>{label}</Text>
        <Text style={styles.menuSublabel}>{sublabel}</Text>
      </View>
      <Icon name="chevronRight" size={18} color={colors.gray400} />
    </Pressable>
  );
}

// The old dashboard name is kept as an alias so any deep links keep working.
export const CustomerDashboardScreen = CustomerHomeScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.white,
  },

  /* Home */
  homeHeader: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 12,
    ...shadows.float,
  },
  homeGreeting: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
  },
  homeName: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.3,
    marginTop: 1,
  },
  headerBell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBellBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: colors.white,
  },
  headerBellBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.white,
  },
  locateButton: {
    position: 'absolute',
    right: 20,
  },
  homeSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingTop: 2,
    ...shadows.sheet,
  },
  homeSheetContent: {
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  homeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 14,
  },
  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.greenSoft,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  walletPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.greenDark,
    marginLeft: 5,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    paddingLeft: 16,
    paddingRight: 8,
    height: 58,
  },
  searchDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.green,
    marginRight: 12,
  },
  searchText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
  },
  searchGo: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  servicesRow: {
    flexDirection: 'row',
    marginTop: 18,
    marginBottom: 18,
  },
  serviceItem: {
    flex: 1,
    alignItems: 'center',
  },
  serviceIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.ink,
    marginTop: 7,
  },
  retryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.amberSoft,
    borderRadius: radius.sm,
    padding: 10,
    marginBottom: 14,
  },
  retryText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray700,
    marginLeft: 8,
  },
  retryAction: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.ink,
  },
  activeCard: {
    backgroundColor: colors.ink,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 18,
  },
  activeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(52,209,134,0.16)',
    borderRadius: radius.full,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.green,
    marginRight: 6,
  },
  liveText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.green,
  },
  activeRef: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.white,
    marginTop: 14,
  },
  activeRoute: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray400,
    marginTop: 4,
  },
  activeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  activeMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray400,
  },
  activeFee: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.green,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.greenDark,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 8,
  },
  recentIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  recentRef: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  recentRoute: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 2,
  },

  /* Booking */
  bookContent: {
    padding: 20,
    paddingBottom: 40,
  },
  routeCard: {
    flexDirection: 'row',
    borderWidth: 1.5,
    borderColor: colors.gray200,
    borderRadius: radius.lg,
    padding: 16,
  },
  routeRailTall: {
    width: 16,
    alignItems: 'center',
    marginRight: 12,
    paddingTop: 6,
    paddingBottom: 6,
  },
  pickupDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.green,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  dropoffDot: {
    width: 12,
    height: 12,
    borderRadius: 3,
    backgroundColor: colors.ink,
  },
  routeLine: {
    flex: 1,
    width: 2,
    borderRadius: 1,
    backgroundColor: colors.gray200,
    marginVertical: 4,
    minHeight: 16,
  },
  routeInput: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
    paddingVertical: 4,
  },
  sectionCard: {
    backgroundColor: colors.gray100,
    borderRadius: radius.lg,
    padding: 16,
  },
  input: {
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    height: 50,
    fontSize: 14,
    fontWeight: '500',
    color: colors.ink,
  },
  sizeRow: {
    flexDirection: 'row',
  },
  sizeChip: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: colors.white,
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    paddingVertical: 10,
    alignItems: 'center',
    marginRight: 8,
  },
  sizeChipActive: {
    borderColor: colors.green,
    backgroundColor: colors.greenSoft,
  },
  sizeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  sizeHint: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 2,
  },
  dayChip: {
    minWidth: 96,
    borderWidth: 1.5,
    borderColor: colors.white,
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginHorizontal: 4,
  },
  dayChipActive: {
    borderColor: colors.green,
    backgroundColor: colors.greenSoft,
  },
  dayChipDisabled: {
    opacity: 0.4,
  },
  dayChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.ink,
  },
  dayChipTextActive: {
    color: colors.ink,
  },
  dayChipDate: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 2,
  },
  dayChipDateActive: {
    color: colors.gray700,
  },
  slotRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  slotChip: {
    borderWidth: 1.5,
    borderColor: colors.white,
    backgroundColor: colors.white,
    borderRadius: radius.full,
    paddingHorizontal: 16,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginBottom: 8,
  },
  slotChipActive: {
    borderColor: colors.green,
    backgroundColor: colors.greenSoft,
  },
  slotText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.gray600,
  },
  slotTextActive: {
    color: colors.ink,
    fontWeight: '800',
  },
  scheduleNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.greenSoft,
    borderRadius: radius.sm,
    padding: 10,
    marginTop: 12,
  },
  scheduleNoteText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '600',
    color: colors.gray700,
    lineHeight: 15,
    marginLeft: 7,
  },
  quoteCard: {
    backgroundColor: colors.ink,
    borderRadius: radius.lg,
    padding: 18,
  },
  quoteTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  quoteLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray400,
  },
  quoteAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -1,
    marginTop: 4,
  },
  quoteChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  quoteChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
    marginLeft: 5,
  },
  quoteStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  quoteStat: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray400,
  },
  quoteStatDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.gray600,
    marginHorizontal: 8,
  },
  quotePlaceholder: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.lg,
    padding: 16,
  },
  quotePlaceholderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  quotePlaceholderBody: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 2,
  },
  quoteRetry: {
    backgroundColor: colors.white,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  quoteRetryText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink,
  },
  payRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    backgroundColor: colors.gray100,
    borderRadius: radius.lg,
    padding: 12,
  },
  payIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  payTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  payMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 2,
  },
  payChange: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.greenDark,
    marginLeft: 8,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.red,
    marginTop: 16,
    lineHeight: 18,
  },
  bookFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.white,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray200,
  },
  footerNote: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    textAlign: 'center',
    marginTop: 8,
  },

  /* Tracking */
  trackTopBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trackTopPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 9,
    ...shadows.float,
  },
  trackTopPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink,
  },
  trackSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    ...shadows.sheet,
  },
  trackSheetContent: {
    paddingHorizontal: 20,
    paddingBottom: 26,
  },
  trackTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 8,
    marginBottom: 22,
  },
  trackSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 5,
    lineHeight: 18,
    paddingRight: 10,
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 22,
  },
  stepItem: {
    width: 66,
    alignItems: 'center',
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: {
    backgroundColor: colors.green,
  },
  stepDotIdle: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.gray400,
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.gray500,
    marginTop: 6,
  },
  stepLabelDone: {
    color: colors.ink,
    fontWeight: '700',
  },
  stepConnector: {
    flex: 1,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.gray200,
    marginTop: 11,
  },
  stepConnectorDone: {
    backgroundColor: colors.green,
  },
  riderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.lg,
    padding: 12,
    marginBottom: 14,
  },
  riderName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
  },
  riderMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.gray500,
    marginLeft: 4,
  },
  riderAction: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  riderActionCall: {
    backgroundColor: colors.green,
  },
  matchingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 14,
  },
  matchingTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  matchingMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 2,
  },
  detailsCard: {
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: radius.lg,
    padding: 16,
  },
  addrRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addrText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  pickupDotSmall: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.green,
    borderWidth: 2.5,
    borderColor: colors.ink,
    marginRight: 10,
  },
  dropoffDotSmall: {
    width: 10,
    height: 10,
    borderRadius: 3,
    backgroundColor: colors.ink,
    marginRight: 10,
  },
  metaGrid: {
    flexDirection: 'row',
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gray500,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 4,
  },
  helpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  helpText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray600,
    marginLeft: 8,
  },

  /* Activity & delivery cards */
  deliveryCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
    ...shadows.card,
  },
  deliveryCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  deliveryRef: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  deliveryRouteRow: {
    flexDirection: 'row',
  },
  routeAddress: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  deliveryCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray200,
  },
  deliveryMeta: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
  },
  deliveryFee: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
  },

  /* Wallet */
  walletCard: {
    backgroundColor: colors.ink,
    borderRadius: radius.xl,
    padding: 20,
    marginBottom: 18,
  },
  walletCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  walletLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray400,
  },
  walletTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(52,209,134,0.14)',
    borderRadius: radius.full,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  walletTagDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.green,
    marginRight: 5,
  },
  walletTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.green,
  },
  walletAmount: {
    fontSize: 38,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -1.4,
    marginTop: 12,
    marginBottom: 20,
  },
  walletActions: {
    flexDirection: 'row',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 18,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.greenSoft,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 22,
  },
  infoIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  infoBody: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray600,
    marginTop: 2,
    lineHeight: 16,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 8,
  },
  txIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  txIconCredit: {
    backgroundColor: colors.greenSoft,
  },
  txTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  txMeta: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 2,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  txAmountCredit: {
    color: colors.greenDark,
  },

  /* Account */
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.xl,
    padding: 16,
    marginBottom: 18,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.3,
  },
  profileMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray600,
    marginTop: 3,
  },
  profileBadgeRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  menuCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadows.card,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  menuRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.gray200,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  menuSublabel: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 2,
  },
  version: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray400,
    textAlign: 'center',
    marginTop: 20,
  },
});
