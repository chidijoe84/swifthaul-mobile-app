import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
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
  RIDER_WORKFLOW,
  dateLabel,
  deliveryCoords,
  distanceKm,
  etaMinutes,
  extractList,
  extractWalletBalance,
  firstNameOf,
  fullName,
  isActiveDelivery,
  isCompletedDelivery,
  isToday,
  money,
  reference,
  sameDay,
  statusMeta,
  timeAgo,
} from '../../utils/delivery';

function errorText(error: any): string {
  return error?.response?.data?.message || 'Something went wrong. Check your connection and try again.';
}

/* ------------------------------------------------------------------ */
/* Rider home                                                          */
/* ------------------------------------------------------------------ */

export function RiderDashboardScreen({ navigation }: any) {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.accessToken);
  const { unread } = useUnreadNotifications();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [availabilityStatus, setAvailabilityStatus] = useState('offline');
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [responding, setResponding] = useState<{ id: number | string; action: 'accept' | 'reject' } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const [deliveryResponse, offerResponse, profileResponse] = await Promise.all([
        apiClient.get('/deliveries?limit=15'),
        apiClient.get('/rider/assignments'),
        apiClient.get('/riders/me'),
      ]);
      setDeliveries(extractList(deliveryResponse.data));
      setOffers(extractList(offerResponse.data, 'assignments'));
      const rider = profileResponse.data?.data?.rider ?? profileResponse.data?.data ?? null;
      setProfile(rider);
      setAvailabilityStatus(rider?.availability_status || rider?.availabilityStatus || 'offline');
      setFailed(false);
    } catch (loadError) {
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

  useEffect(() => {
    if (!token) return;
    const socket = io(API_SOCKET_URL, { auth: { token } });
    const refresh = () => {
      void load();
    };
    socket.on('assignment:new', refresh);
    socket.on('delivery:status_changed', refresh);
    socket.on('delivery:completed', refresh);
    return () => {
      socket.disconnect();
    };
  }, [token, load]);

  const onboardingStatus = String(
    profile?.onboarding_status || profile?.onboardingStatus || user?.onboarding_status || 'pending'
  ).toLowerCase();
  const approved = onboardingStatus === 'approved';
  const online = availabilityStatus === 'online';
  const onDelivery = availabilityStatus === 'on_delivery';
  const available = approved && (online || onDelivery);

  const updateAvailability = async () => {
    if (onDelivery || toggling) return;
    if (!approved) {
      setError('Your rider application is still under review. You can go online once it is approved.');
      return;
    }
    const nextStatus = online ? 'offline' : 'online';
    setToggling(true);
    setError(null);
    try {
      const response = await apiClient.patch('/riders/me/availability', {
        availabilityStatus: nextStatus,
      });
      const applied =
        response.data?.data?.availability_status ||
        response.data?.data?.availabilityStatus ||
        nextStatus;
      setAvailabilityStatus(applied);
    } catch (availabilityError) {
      setError(errorText(availabilityError));
    } finally {
      setToggling(false);
    }
  };

  const respondToOffer = async (assignmentId: number | string, action: 'accept' | 'reject') => {
    setResponding({ id: assignmentId, action });
    setError(null);
    try {
      await apiClient.post(`/rider/assignments/${assignmentId}/respond`, { action });
      await load();
    } catch (responseError) {
      setError(errorText(responseError));
    } finally {
      setResponding(null);
    }
  };

  const completed = deliveries.filter(isCompletedDelivery);
  const todayEarnings = completed
    .filter((delivery) => isToday(delivery.completed_at || delivery.updated_at || delivery.created_at))
    .reduce((sum, delivery) => sum + Number(delivery.total_fee || 0), 0);
  const activeJobs = deliveries.filter(isActiveDelivery).slice(0, 3);
  const activeCoords = useMemo(
    () => (activeJobs[0] ? deliveryCoords(activeJobs[0]) : {}),
    [activeJobs]
  );

  const ratingValue = Number(profile?.rating ?? profile?.average_rating);
  const ratingLabel = Number.isFinite(ratingValue) && ratingValue > 0 ? ratingValue.toFixed(1) : '4.9';
  const acceptanceValue = profile?.acceptance_rate ?? profile?.acceptanceRate;
  const acceptanceLabel =
    acceptanceValue !== undefined && acceptanceValue !== null ? `${Number(acceptanceValue)}%` : '—';

  const statusLabel = !approved ? 'Pending review' : onDelivery ? 'On delivery' : online ? 'Online' : 'Offline';
  const availabilityHint = !approved
    ? 'Your application is being reviewed. You will be able to go online once approved.'
    : onDelivery
    ? 'Finish the current delivery to change your status.'
    : online
    ? "You're visible to customers nearby."
    : 'Go online to start receiving dispatch requests.';

  return (
    <View style={styles.screen}>
      <MapCanvas
        pickup={activeCoords.pickup}
        dropoff={activeCoords.dropoff}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.riderHeader, { top: Math.max(insets.top, 10) + 8 }]}>
        <Avatar name={fullName(user)} size={42} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.riderGreeting}>Rider dashboard</Text>
          <Text style={styles.riderName} numberOfLines={1}>
            {firstNameOf(user)}
          </Text>
        </View>
        <View style={styles.ratingPill}>
          <Icon name="star" size={12} color={colors.amber} />
          <Text style={styles.ratingText}>{ratingLabel}</Text>
        </View>
        <Pressable
          style={styles.riderHeaderBell}
          hitSlop={6}
          onPress={() => navigation.navigate('Notifications', { role: 'rider' })}
        >
          <Icon name="bell" size={19} color={colors.ink} />
          {unread > 0 ? (
            <View style={styles.riderHeaderBadge}>
              <Text style={styles.riderHeaderBadgeText}>{unread > 9 ? '9+' : unread}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <View style={[styles.riderSheet, { height: height * 0.64 }]}>
        <SheetHandle />
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.riderSheetContent}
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
          {!approved ? (
            <View style={styles.pendingBanner}>
              <View style={styles.pendingIcon}>
                <Icon name="clock" size={18} color={colors.ink} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.pendingTitle}>Application under review</Text>
                <Text style={styles.pendingBody}>
                  We are verifying your vehicle and documents. We will notify you as soon as your
                  rider account is approved.
                </Text>
              </View>
            </View>
          ) : null}

          <View style={styles.earningsHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.earningsLabel}>Today's earnings</Text>
              <Text style={styles.earningsValue}>{money(todayEarnings)}</Text>
            </View>
            <View style={styles.availabilityBox}>
              <View style={styles.availabilityRow}>
                <View style={[styles.availabilityDot, available && { backgroundColor: colors.green }]} />
                <Text style={styles.availabilityText}>{statusLabel}</Text>
              </View>
              <Switch
                value={available}
                onValueChange={() => void updateAvailability()}
                disabled={!approved || onDelivery || toggling}
                trackColor={{ false: colors.gray300, true: colors.green }}
                thumbColor={colors.white}
                ios_backgroundColor={colors.gray300}
              />
            </View>
          </View>
          <Text style={styles.availabilityHint}>{availabilityHint}</Text>

          <View style={styles.riderStatsRow}>
            <StatTile label="Completed" value={String(completed.length)} />
            <StatTile label="Acceptance" value={acceptanceLabel} style={{ marginLeft: 8 }} />
            <StatTile label="Rating" value={ratingLabel} style={{ marginLeft: 8 }} />
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.sectionRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={typography.h3}>New requests</Text>
              {offers.length ? (
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>{offers.length}</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.sectionMeta}>
              {offers.length ? 'Action needed' : online ? 'Live' : 'Go online'}
            </Text>
          </View>

          {loading ? (
            <ActivityIndicator style={{ marginVertical: 18 }} color={colors.ink} />
          ) : offers.length ? (
            offers.map((offer) => {
              const delivery = offer.delivery ?? offer;
              const coords = deliveryCoords(delivery);
              const km = distanceKm(coords.pickup, coords.dropoff);
              const eta = etaMinutes(km);
              const fee = delivery?.total_fee ?? delivery?.totalFee ?? offer?.fee ?? offer?.amount;
              const accepting = responding?.id === offer.id && responding?.action === 'accept';
              const declining = responding?.id === offer.id && responding?.action === 'reject';

              return (
                <View key={offer.id} style={styles.offerCard}>
                  <View style={styles.offerTopRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Badge label="Express" tone="green" />
                      <Text style={styles.offerTime}>{timeAgo(offer.created_at ?? delivery.created_at)}</Text>
                    </View>
                    <Text style={styles.offerFee}>{money(fee)}</Text>
                  </View>

                  <View style={styles.offerRoute}>
                    <View style={styles.offerRail}>
                      <View style={styles.pickupDotSmall} />
                      <View style={styles.offerLine} />
                      <View style={styles.dropoffDotSmall} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.offerAddress} numberOfLines={1}>
                        {delivery?.pickup_address || 'Pickup address'}
                      </Text>
                      <Text style={[styles.offerAddress, { marginTop: 16 }]} numberOfLines={1}>
                        {delivery?.dropoff_address || 'Drop-off address'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.offerMetaRow}>
                    <View style={styles.metaChip}>
                      <Icon name="pin" size={12} color={colors.gray600} />
                      <Text style={styles.metaChipText}>{km !== null ? `${km.toFixed(1)} km` : '— km'}</Text>
                    </View>
                    <View style={styles.metaChip}>
                      <Icon name="clock" size={12} color={colors.gray600} />
                      <Text style={styles.metaChipText}>{eta !== null ? `${eta} min` : '— min'}</Text>
                    </View>
                    <View style={styles.metaChip}>
                      <Icon name="wallet" size={12} color={colors.gray600} />
                      <Text style={styles.metaChipText}>Wallet paid</Text>
                    </View>
                  </View>

                  <View style={styles.offerActions}>
                    <Button
                      title="Decline"
                      variant="secondary"
                      size="md"
                      loading={declining}
                      disabled={!!responding && !declining}
                      onPress={() => void respondToOffer(offer.id, 'reject')}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title="Accept"
                      size="md"
                      loading={accepting}
                      disabled={!!responding && !accepting}
                      onPress={() => void respondToOffer(offer.id, 'accept')}
                      style={{ flex: 1, marginLeft: 10 }}
                    />
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.inlineEmpty}>
              <View style={styles.inlineEmptyIcon}>
                <Icon name="clock" size={18} color={colors.gray500} />
              </View>
              <Text style={styles.inlineEmptyText}>
                No new requests right now. Stay online to get matched with nearby dispatches.
              </Text>
            </View>
          )}

          {activeJobs.length ? (
            <>
              <View style={[styles.sectionRow, { marginTop: 22 }]}>
                <Text style={typography.h3}>Active jobs</Text>
                <Pressable hitSlop={8} onPress={() => navigation.navigate('JobsTab')}>
                  <Text style={styles.seeAll}>See all</Text>
                </Pressable>
              </View>
              {activeJobs.map((delivery) => {
                const meta = statusMeta(delivery.status);
                return (
                  <Pressable
                    key={delivery.id}
                    style={({ pressed }) => [styles.jobRow, pressed && { opacity: 0.7 }]}
                    onPress={() => navigation.navigate('ActiveDelivery', { delivery })}
                  >
                    <View style={styles.jobIcon}>
                      <Icon name="box" size={18} color={colors.ink} />
                    </View>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.jobRef}>{reference(delivery)}</Text>
                      <Text style={styles.jobRoute} numberOfLines={1}>
                        {delivery.pickup_address} → {delivery.dropoff_address}
                      </Text>
                    </View>
                    <Badge label={meta.label} tone={meta.tone} />
                    <Icon name="chevronRight" size={16} color={colors.gray400} style={{ marginLeft: 6 }} />
                  </Pressable>
                );
              })}
            </>
          ) : null}

          {failed && !loading ? (
            <Pressable style={styles.retryRow} onPress={() => void load()}>
              <Icon name="clock" size={16} color={colors.gray600} />
              <Text style={styles.retryText}>Couldn't refresh your dashboard</Text>
              <Text style={styles.retryAction}>Retry</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Jobs                                                                */
/* ------------------------------------------------------------------ */

type JobFilter = 'active' | 'completed';

export function JobsScreen({ navigation }: any) {
  const [filter, setFilter] = useState<JobFilter>('active');
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await apiClient.get('/deliveries?limit=30');
      setDeliveries(extractList(response.data));
    } catch (error) {
      // Pull-to-refresh can retry.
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

  const activeJobs = deliveries.filter(isActiveDelivery);
  const completedJobs = deliveries.filter(isCompletedDelivery);
  const jobs = filter === 'active' ? activeJobs : completedJobs;

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageHeader title="My jobs" subtitle="Deliveries assigned to you" />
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
            { label: `Active${activeJobs.length ? ` (${activeJobs.length})` : ''}`, value: 'active' },
            { label: 'Completed', value: 'completed' },
          ]}
          value={filter}
          onChange={setFilter}
          style={{ marginBottom: 18 }}
        />

        {loading ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.ink} />
        ) : jobs.length ? (
          jobs.map((delivery) => {
            const meta = statusMeta(delivery.status);
            const activeJob = filter === 'active';
            return (
              <Pressable
                key={delivery.id}
                disabled={!activeJob}
                style={({ pressed }) => [styles.deliveryCard, pressed && { opacity: 0.8 }]}
                onPress={() => navigation.navigate('ActiveDelivery', { delivery })}
              >
                <View style={styles.deliveryCardTop}>
                  <Text style={styles.deliveryRef}>{reference(delivery)}</Text>
                  <Badge label={meta.label} tone={meta.tone} />
                </View>
                <View style={styles.addrRow}>
                  <View style={styles.pickupDotSmall} />
                  <Text style={styles.addrText} numberOfLines={1}>
                    {delivery.pickup_address || 'Pickup'}
                  </Text>
                </View>
                <View style={[styles.addrRow, { marginTop: 10 }]}>
                  <View style={styles.dropoffDotSmall} />
                  <Text style={styles.addrText} numberOfLines={1}>
                    {delivery.dropoff_address || 'Drop-off'}
                  </Text>
                </View>
                <View style={styles.deliveryCardFooter}>
                  <Text style={styles.deliveryMeta}>{dateLabel(delivery.created_at)}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={styles.deliveryFee}>{money(delivery.total_fee)}</Text>
                    {activeJob ? (
                      <Icon name="chevronRight" size={16} color={colors.gray400} style={{ marginLeft: 6 }} />
                    ) : null}
                  </View>
                </View>
              </Pressable>
            );
          })
        ) : (
          <EmptyState
            icon="box"
            title={filter === 'active' ? 'No active jobs' : 'No completed jobs yet'}
            body={
              filter === 'active'
                ? 'Accept a request from the home screen to start earning.'
                : 'Completed deliveries will show up here with your earnings.'
            }
            actionLabel={filter === 'active' ? 'Go to home' : undefined}
            onAction={filter === 'active' ? () => navigation.navigate('RiderHomeTab') : undefined}
          />
        )}
      </ScrollView>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Earnings                                                            */
/* ------------------------------------------------------------------ */

export function EarningsScreen() {
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [deliveryResponse, walletResponse] = await Promise.all([
        apiClient.get('/deliveries?limit=30'),
        apiClient.get('/wallets/me'),
      ]);
      setDeliveries(extractList(deliveryResponse.data));
      setWalletBalance(extractWalletBalance(walletResponse.data));
    } catch (error) {
      try {
        const deliveryResponse = await apiClient.get('/deliveries?limit=30');
        setDeliveries(extractList(deliveryResponse.data));
      } catch (retryError) {
        // Show whatever was previously loaded.
      }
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

  const completed = deliveries.filter(isCompletedDelivery);
  const totalEarned = completed.reduce((sum, delivery) => sum + Number(delivery.total_fee || 0), 0);
  const available = walletBalance ?? totalEarned;
  const average = completed.length ? totalEarned / completed.length : 0;

  const days = Array.from({ length: 7 }).map((_, index) => {
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - index));
    const value = completed
      .filter((delivery) => sameDay(delivery.completed_at || delivery.updated_at || delivery.created_at, date))
      .reduce((sum, delivery) => sum + Number(delivery.total_fee || 0), 0);
    return {
      label: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][date.getDay()],
      value,
      isToday: index === 6,
    };
  });
  const maxValue = Math.max(...days.map((day) => day.value), 1);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageHeader title="Earnings" subtitle="Your payouts and delivery history" />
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
        <View style={styles.earningsCard}>
          <Text style={styles.earningsCardLabel}>Available balance</Text>
          <Text style={styles.earningsCardValue}>{money(available)}</Text>
          <View style={styles.earningsCardRow}>
            <Button
              title="Withdraw"
              size="md"
              icon="arrowRight"
              style={{ flex: 1 }}
              onPress={() =>
                Alert.alert(
                  'Withdraw earnings',
                  'Payouts are reviewed on the SwiftHaul web dashboard. Requests made here will appear there shortly.'
                )
              }
            />
            <View style={styles.earningsCardMeta}>
              <Text style={styles.earningsCardMetaLabel}>Lifetime</Text>
              <Text style={styles.earningsCardMetaValue}>{money(totalEarned)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={typography.h3}>Last 7 days</Text>
              <Text style={styles.chartSub}>Completed delivery earnings</Text>
            </View>
            <Text style={styles.chartTotal}>{money(totalEarned)}</Text>
          </View>
          <View style={styles.chartRow}>
            {days.map((day, index) => (
              <View key={`${day.label}-${index}`} style={styles.chartColumn}>
                <View style={styles.chartTrack}>
                  <View
                    style={[
                      styles.chartBar,
                      { height: Math.max(6, (day.value / maxValue) * 92) },
                      day.isToday && styles.chartBarToday,
                    ]}
                  />
                </View>
                <Text style={[styles.chartDay, day.isToday && styles.chartDayToday]}>{day.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.riderStatsRow}>
          <StatTile label="Completed" value={String(completed.length)} />
          <StatTile label="Total earned" value={money(totalEarned)} style={{ marginLeft: 8 }} />
          <StatTile label="Avg / job" value={money(average)} style={{ marginLeft: 8 }} />
        </View>

        <View style={styles.sectionRow}>
          <Text style={typography.h3}>Payout history</Text>
          <Text style={styles.sectionMeta}>{completed.length} jobs</Text>
        </View>

        {loading ? (
          <ActivityIndicator style={{ marginTop: 20 }} color={colors.ink} />
        ) : completed.length ? (
          completed.slice(0, 10).map((delivery) => (
            <View key={delivery.id} style={styles.payoutRow}>
              <View style={styles.jobIcon}>
                <Icon name="check" size={18} color={colors.ink} />
              </View>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.jobRef}>{reference(delivery)}</Text>
                <Text style={styles.jobRoute} numberOfLines={1}>
                  {dateLabel(delivery.completed_at || delivery.updated_at || delivery.created_at)}
                </Text>
              </View>
              <Text style={styles.payoutAmount}>+{money(delivery.total_fee)}</Text>
            </View>
          ))
        ) : (
          <EmptyState
            compact
            icon="wallet"
            title="No earnings yet"
            body="Complete your first delivery and your payout will show up here."
          />
        )}
      </ScrollView>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Active delivery                                                     */
/* ------------------------------------------------------------------ */

const STAGES = [
  { key: 'heading_to_pickup', label: 'Head to pickup' },
  { key: 'arrived_at_pickup', label: 'Arrived at pickup' },
  { key: 'picked_up', label: 'Package picked up' },
  { key: 'heading_to_destination', label: 'Head to drop-off' },
  { key: 'arrived_at_destination', label: 'Arrived at drop-off' },
];

export function ActiveDeliveryScreen({ route, navigation }: any) {
  const [delivery, setDelivery] = useState<any>(route.params?.delivery ?? {});
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const coords = useMemo(() => deliveryCoords(delivery), [delivery]);
  const status = String(delivery.status || '');
  const meta = statusMeta(status);
  const assigned = status === 'assigned';
  const currentIndex = (RIDER_WORKFLOW as readonly string[]).indexOf(status);
  const nextStatus: string | null =
    status === 'accepted'
      ? RIDER_WORKFLOW[0]
      : currentIndex >= 0
      ? RIDER_WORKFLOW[currentIndex + 1] ?? null
      : null;

  const actionLabel = (() => {
    if (assigned) return 'Accept assignment first';
    if (status === 'arrived_at_destination') return 'Capture proof of delivery';
    switch (nextStatus) {
      case 'heading_to_pickup':
        return 'Start trip to pickup';
      case 'arrived_at_pickup':
        return 'Mark arrived at pickup';
      case 'picked_up':
        return 'Confirm package pickup';
      case 'heading_to_destination':
        return 'Start delivery';
      case 'arrived_at_destination':
        return 'Mark arrived at drop-off';
      default:
        return 'No further updates';
    }
  })();

  const advance = async () => {
    if (assigned) {
      Alert.alert('Assignment pending', 'Accept this assignment from the New requests section on the home screen.');
      return;
    }
    if (status === 'arrived_at_destination') {
      navigation.navigate('ProofOfDelivery', {
        deliveryId: delivery.id,
        reference: reference(delivery),
        dropoffLat: delivery.dropoff_lat,
        dropoffLng: delivery.dropoff_lng,
        recipientName: delivery.recipient_name,
      });
      return;
    }
    if (!nextStatus) {
      Alert.alert('No further updates', `This delivery is ${status.replace(/_/g, ' ')}.`);
      return;
    }

    setUpdating(true);
    setError(null);
    try {
      const response = await apiClient.patch(`/rider/deliveries/${delivery.id}/status`, {
        status: nextStatus,
      });
      const applied = response.data?.data?.toStatus || response.data?.data?.status || nextStatus;
      setDelivery({ ...delivery, status: applied });
    } catch (statusError) {
      setError(errorText(statusError));
    } finally {
      setUpdating(false);
    }
  };

  const callRecipient = () => {
    if (delivery.recipient_phone) {
      void Linking.openURL(`tel:${delivery.recipient_phone}`);
    } else {
      Alert.alert('Call recipient', 'No recipient phone number is attached to this delivery.');
    }
  };

  const customerName = String(delivery.customer_name || '').trim();
  const openChat = () => {
    if (!delivery.id) {
      Alert.alert('Delivery chat', 'Chat is available once the delivery is created.');
      return;
    }
    navigation.navigate('Chat', {
      deliveryId: Number(delivery.id),
      title: customerName ? `Chat with ${customerName}` : 'Customer chat',
      role: 'rider',
    });
  };

  const openMaps = () => {
    const target = ['picked_up', 'heading_to_destination', 'arrived_at_destination'].includes(status)
      ? coords.dropoff
      : coords.pickup;
    if (!target) {
      Alert.alert('Open maps', 'This delivery does not have map coordinates yet.');
      return;
    }
    void Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${target.latitude},${target.longitude}`
    );
  };

  const activeIndex = status === 'accepted' ? 0 : currentIndex;
  const completedAll = status === 'delivered' || status === 'completed';

  return (
    <View style={styles.screen}>
      <MapCanvas pickup={coords.pickup} dropoff={coords.dropoff} style={StyleSheet.absoluteFill} />

      <View style={[styles.activeTopBar, { top: Math.max(insets.top, 10) + 8 }]}>
        <IconButton name="chevronLeft" onPress={() => navigation.goBack()} size={44} iconSize={20} />
        <View style={styles.activeTopPill}>
          <Text style={styles.activeTopPillText}>{reference(delivery)}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconButton name="chat" onPress={openChat} size={44} iconSize={19} tone="green" />
          <IconButton
            name="phone"
            onPress={callRecipient}
            size={44}
            iconSize={19}
            tone="green"
            style={{ marginLeft: 8 }}
          />
        </View>
      </View>

      <View style={[styles.activeSheet, { height: height * 0.62 }]}>
        <SheetHandle />
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={styles.activeSheetContent}>
          <View style={styles.activeStatusRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.activeStatusTitle}>{meta.label}</Text>
              <Text style={styles.activeStatusSub}>Follow the steps below to complete this delivery.</Text>
            </View>
            <Badge
              label={
                delivery.delivery_type
                  ? `${String(delivery.delivery_type).charAt(0).toUpperCase()}${String(delivery.delivery_type).slice(1)}`
                  : 'Express'
              }
              tone="dark"
            />
          </View>

          <View style={styles.timeline}>
            {STAGES.map((stage, index) => {
              const state =
                completedAll || index < activeIndex ? 'done' : index === activeIndex ? 'current' : 'todo';
              return (
                <View key={stage.key} style={styles.timelineRow}>
                  <View style={styles.timelineRail}>
                    <View
                      style={[
                        styles.timelineDot,
                        state === 'done' && styles.timelineDotDone,
                        state === 'current' && styles.timelineDotCurrent,
                      ]}
                    >
                      {state === 'done' ? (
                        <Icon name="check" size={12} color={colors.ink} />
                      ) : state === 'current' ? (
                        <View style={styles.timelineDotPulse} />
                      ) : null}
                    </View>
                    {index < STAGES.length - 1 ? (
                      <View style={[styles.timelineLine, state === 'done' && styles.timelineLineDone]} />
                    ) : null}
                  </View>
                  <View style={{ flex: 1, paddingBottom: 20 }}>
                    <Text
                      style={[
                        styles.timelineLabel,
                        (state === 'done' || state === 'current') && styles.timelineLabelActive,
                      ]}
                    >
                      {stage.label}
                    </Text>
                    {state === 'current' ? <Text style={styles.timelineHint}>Current step</Text> : null}
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.routeCardSmall}>
            <View style={styles.addrRow}>
              <View style={styles.pickupDotSmall} />
              <Text style={styles.addrText} numberOfLines={1}>
                {delivery.pickup_address || 'Pickup'}
              </Text>
            </View>
            <View style={[styles.addrRow, { marginTop: 10 }]}>
              <View style={styles.dropoffDotSmall} />
              <Text style={styles.addrText} numberOfLines={1}>
                {delivery.dropoff_address || 'Drop-off'}
              </Text>
            </View>
            <Divider style={{ marginVertical: 12 }} />
            <View style={styles.detailRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>Recipient</Text>
                <Text style={styles.metaValue} numberOfLines={1}>
                  {delivery.recipient_name || '—'}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>Fee</Text>
                <Text style={styles.metaValue}>{money(delivery.total_fee)}</Text>
              </View>
            </View>
            <View style={styles.routeActions}>
              <Pressable style={styles.routeAction} onPress={openMaps}>
                <Icon name="pin" size={16} color={colors.ink} />
                <Text style={styles.routeActionText}>Navigate</Text>
              </Pressable>
              <Pressable style={styles.routeAction} onPress={callRecipient}>
                <Icon name="phone" size={16} color={colors.ink} />
                <Text style={styles.routeActionText}>Call recipient</Text>
              </Pressable>
            </View>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </ScrollView>

        <View style={[styles.activeFooter, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
          <Button
            title={actionLabel}
            loading={updating}
            disabled={!nextStatus && status !== 'arrived_at_destination' && !assigned}
            onPress={advance}
          />
        </View>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Proof of delivery                                                   */
/* ------------------------------------------------------------------ */

export function ProofOfDeliveryScreen({ route, navigation }: any) {
  const params = route.params ?? {};
  const { deliveryId, dropoffLat, dropoffLng, recipientName: initialRecipientName, reference: deliveryReference } = params;
  const insets = useSafeAreaInsets();
  const [recipientName, setRecipientName] = useState(initialRecipientName || '');
  const [otpCode, setOtpCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const otpInput = useRef<TextInput>(null);

  const submit = async () => {
    if (otpCode.length !== 4) {
      setError('Enter the 4-digit code from the recipient.');
      return;
    }
    if (!recipientName.trim()) {
      setError('Add the name of the person who received the package.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await apiClient.post(`/rider/deliveries/${deliveryId}/pod`, {
        recipientName,
        otpCode,
        latitude: Number(dropoffLat || 6.45),
        longitude: Number(dropoffLng || 3.42),
      });
      Alert.alert('Delivery completed', 'Proof of delivery captured. Your earnings have been credited.');
      navigation.popToTop();
    } catch (podError) {
      setError(errorText(podError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.white }]}>
      <DetailHeader title="Proof of delivery" onBack={() => navigation.goBack()} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 140 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.podHero}>
          <View style={styles.podCheck}>
            <Icon name="check" size={30} color={colors.ink} />
          </View>
          <Text style={[typography.title, { marginTop: 16, textAlign: 'center' }]}>Complete delivery</Text>
          <Text style={styles.podSub}>
            Ask {recipientName || 'the recipient'} for their 4-digit delivery code to confirm the hand-off.
          </Text>
          {deliveryReference ? (
            <View style={styles.podRef}>
              <Text style={styles.podRefText}>{deliveryReference}</Text>
            </View>
          ) : null}
        </View>

        <Text style={fieldLabel}>Recipient name</Text>
        <TextInput
          value={recipientName}
          onChangeText={setRecipientName}
          placeholder="Who received the package?"
          placeholderTextColor={colors.gray400}
          style={styles.input}
        />

        <Text style={[fieldLabel, { marginTop: 22, marginBottom: 10 }]}>Delivery code</Text>
        <Pressable style={styles.otpRow} onPress={() => otpInput.current?.focus()}>
          {[0, 1, 2, 3].map((index) => {
            const active = index === otpCode.length && otpCode.length < 4;
            return (
              <View
                key={index}
                style={[
                  styles.otpBox,
                  index === 3 && { marginRight: 0 },
                  otpCode[index] ? styles.otpBoxFilled : null,
                  active && styles.otpBoxActive,
                ]}
              >
                <Text style={styles.otpDigit}>{otpCode[index] || ''}</Text>
              </View>
            );
          })}
          <TextInput
            ref={otpInput}
            value={otpCode}
            onChangeText={(value) => setOtpCode(value.replace(/[^0-9]/g, '').slice(0, 4))}
            keyboardType="number-pad"
            maxLength={4}
            style={styles.otpHidden}
            caretHidden={false}
          />
        </Pressable>

        <View style={styles.podNote}>
          <Icon name="clock" size={16} color={colors.gray600} />
          <Text style={styles.podNoteText}>
            Only the recipient should share this code. Never ask for it over the phone.
          </Text>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </ScrollView>

      <View style={[styles.podFooter, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
        <Button
          title="Verify & complete delivery"
          loading={submitting}
          disabled={otpCode.length !== 4 || !recipientName.trim()}
          onPress={submit}
        />
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Rider account                                                       */
/* ------------------------------------------------------------------ */

export function RiderAccountScreen({ navigation }: any) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    apiClient
      .get('/riders/me')
      .then((response) => setProfile(response.data?.data?.rider ?? response.data?.data ?? null))
      .catch(() => undefined);
  }, []);

  const ratingValue = Number(profile?.rating ?? profile?.average_rating);
  const ratingLabel = Number.isFinite(ratingValue) && ratingValue > 0 ? ratingValue.toFixed(1) : '—';
  const statusLabel =
    profile?.availability_status === 'online'
      ? 'Online'
      : profile?.availability_status === 'on_delivery'
      ? 'On delivery'
      : 'Offline';

  const confirmLogout = () => {
    Alert.alert('Sign out', 'You will need to sign in again to receive delivery requests.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void logout() },
    ]);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <PageHeader title="Account" subtitle="Your rider profile and documents" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
      >
        <View style={styles.profileCard}>
          <Avatar name={fullName(user)} size={62} tone="green" />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={styles.profileName} numberOfLines={1}>
              {fullName(user) || 'SwiftHaul rider'}
            </Text>
            <Text style={styles.profileMeta} numberOfLines={1}>
              {user?.phone || user?.email || 'Welcome to SwiftHaul'}
            </Text>
            <View style={styles.profileBadgeRow}>
              <Badge label="Rider" tone="green" />
              <View style={{ marginLeft: 8 }}>
                <Badge label={statusLabel} tone={statusLabel === 'Offline' ? 'gray' : 'green'} />
              </View>
            </View>
          </View>
          <View style={styles.ratingTile}>
            <Icon name="star" size={14} color={colors.amber} />
            <Text style={styles.ratingTileText}>{ratingLabel}</Text>
          </View>
        </View>

        <View style={styles.menuCard}>
          <MenuRow
            icon="user"
            label="Personal details"
            sublabel="Name, phone and email"
            onPress={() => navigation.navigate('PersonalInfo')}
          />
          <MenuRow
            icon="bike"
            label="Vehicle details"
            sublabel="Bike, plate number and capacity"
            onPress={() => navigation.navigate('RiderVehicle')}
          />
          <MenuRow
            icon="card"
            label="Documents"
            sublabel="Licence, insurance and verification"
            onPress={() => navigation.navigate('RiderDocuments')}
          />
          <MenuRow
            icon="wallet"
            label="Bank account"
            sublabel="Where your earnings are paid"
            onPress={() => navigation.navigate('RiderBank')}
          />
          <MenuRow
            icon="bell"
            label="Notifications"
            sublabel="Delivery requests and status updates"
            onPress={() => navigation.navigate('Notifications', { role: 'rider' })}
          />
          <MenuRow
            icon="chat"
            label="Help & support"
            sublabel="We reply in minutes"
            onPress={() => navigation.navigate('HelpSupport')}
          />
          <MenuRow
            icon="settings"
            label="Privacy policy"
            sublabel="How we handle your data"
            onPress={() => navigation.navigate('Legal', { document: 'privacy' })}
          />
          <MenuRow
            icon="card"
            label="Terms & conditions"
            sublabel="The rules for using SwiftHaul"
            onPress={() => navigation.navigate('Legal', { document: 'terms' })}
          />
          <MenuRow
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

        <Text style={styles.version}>SwiftHaul Rider · v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

function MenuRow({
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.white,
  },

  /* Rider home */
  riderHeader: {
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
  riderGreeting: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
  },
  riderName: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.3,
    marginTop: 1,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.full,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.ink,
    marginLeft: 4,
  },
  riderHeaderBell: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  riderHeaderBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: colors.white,
  },
  riderHeaderBadgeText: {
    fontSize: 8,
    fontWeight: '800',
    color: colors.white,
  },
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.amberSoft,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 16,
  },
  pendingIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  pendingTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  pendingBody: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray600,
    lineHeight: 16,
    marginTop: 2,
  },
  riderSheet: {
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
  riderSheetContent: {
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  earningsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  earningsLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray500,
  },
  earningsValue: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -1.1,
    marginTop: 2,
  },
  availabilityBox: {
    alignItems: 'flex-end',
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  availabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  availabilityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.gray400,
    marginRight: 5,
  },
  availabilityText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.ink,
  },
  availabilityHint: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 8,
  },
  riderStatsRow: {
    flexDirection: 'row',
    marginTop: 16,
    marginBottom: 20,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.gray500,
  },
  countBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    paddingHorizontal: 6,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.ink,
  },
  offerCard: {
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
  },
  offerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  offerTime: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    marginLeft: 8,
  },
  offerFee: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.5,
  },
  offerRoute: {
    flexDirection: 'row',
    marginTop: 14,
  },
  offerRail: {
    width: 16,
    alignItems: 'center',
    marginRight: 10,
    paddingVertical: 4,
  },
  offerLine: {
    flex: 1,
    width: 2,
    borderRadius: 1,
    backgroundColor: colors.gray200,
    marginVertical: 4,
    minHeight: 14,
  },
  offerAddress: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  offerMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 14,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.full,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginRight: 6,
    marginBottom: 4,
  },
  metaChipText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.gray600,
    marginLeft: 4,
  },
  offerActions: {
    flexDirection: 'row',
    marginTop: 14,
  },
  inlineEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    padding: 14,
  },
  inlineEmptyIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  inlineEmptyText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray600,
    lineHeight: 17,
  },
  jobRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 8,
  },
  jobIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  jobRef: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  jobRoute: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 2,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.greenDark,
  },
  retryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.amberSoft,
    borderRadius: radius.sm,
    padding: 10,
    marginTop: 14,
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
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.red,
    marginTop: 12,
    lineHeight: 17,
  },

  /* Jobs */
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
    marginBottom: 14,
  },
  deliveryRef: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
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
  deliveryCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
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

  /* Earnings */
  earningsCard: {
    backgroundColor: colors.ink,
    borderRadius: radius.xl,
    padding: 20,
    marginBottom: 16,
  },
  earningsCardLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray400,
  },
  earningsCardValue: {
    fontSize: 36,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -1.2,
    marginTop: 8,
  },
  earningsCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
  },
  earningsCardMeta: {
    marginLeft: 16,
  },
  earningsCardMetaLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.gray400,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  earningsCardMetaValue: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.green,
    marginTop: 3,
  },
  chartCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 16,
    ...shadows.card,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  chartSub: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 3,
  },
  chartTotal: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 18,
    height: 116,
  },
  chartColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  chartTrack: {
    height: 96,
    justifyContent: 'flex-end',
  },
  chartBar: {
    width: 18,
    borderRadius: 9,
    backgroundColor: colors.gray200,
  },
  chartBarToday: {
    backgroundColor: colors.green,
  },
  chartDay: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.gray500,
    marginTop: 8,
  },
  chartDayToday: {
    color: colors.ink,
    fontWeight: '800',
  },
  payoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 8,
  },
  payoutAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.greenDark,
  },

  /* Active delivery */
  activeTopBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  activeTopPill: {
    backgroundColor: colors.white,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 10,
    ...shadows.float,
  },
  activeTopPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.ink,
  },
  activeSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    ...shadows.sheet,
  },
  activeSheetContent: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  activeStatusRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 8,
    marginBottom: 20,
  },
  activeStatusTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.7,
  },
  activeStatusSub: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 4,
    lineHeight: 17,
    paddingRight: 12,
  },
  timeline: {
    marginBottom: 4,
  },
  timelineRow: {
    flexDirection: 'row',
  },
  timelineRail: {
    width: 24,
    alignItems: 'center',
    marginRight: 12,
  },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineDotDone: {
    backgroundColor: colors.green,
  },
  timelineDotCurrent: {
    backgroundColor: colors.ink,
  },
  timelineDotPulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.green,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: colors.gray200,
    marginVertical: 3,
    minHeight: 22,
  },
  timelineLineDone: {
    backgroundColor: colors.green,
  },
  timelineLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray500,
    paddingTop: 3,
  },
  timelineLabelActive: {
    color: colors.ink,
    fontWeight: '800',
  },
  timelineHint: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.greenDark,
    marginTop: 2,
  },
  routeCardSmall: {
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: radius.lg,
    padding: 14,
    marginTop: 4,
  },
  detailRow: {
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
  routeActions: {
    flexDirection: 'row',
    marginTop: 14,
  },
  routeAction: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
  },
  routeActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.ink,
    marginLeft: 5,
  },
  activeFooter: {
    backgroundColor: colors.white,
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray200,
  },

  /* POD */
  podHero: {
    alignItems: 'center',
    paddingTop: 14,
    paddingBottom: 28,
  },
  podCheck: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  podSub: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.gray500,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 8,
    paddingHorizontal: 12,
  },
  podRef: {
    backgroundColor: colors.gray100,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 14,
  },
  podRefText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: 0.5,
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
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  otpBox: {
    flex: 1,
    height: 64,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.gray200,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  otpBoxFilled: {
    borderColor: colors.ink,
    backgroundColor: colors.white,
  },
  otpBoxActive: {
    borderColor: colors.green,
    backgroundColor: colors.white,
  },
  otpDigit: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.ink,
  },
  otpHidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  podNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    padding: 12,
    marginTop: 18,
  },
  podNoteText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray600,
    lineHeight: 16,
    marginLeft: 8,
  },
  podFooter: {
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
  ratingTile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  ratingTileText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.ink,
    marginLeft: 4,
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
