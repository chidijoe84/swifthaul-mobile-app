import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { io } from 'socket.io-client';
import { apiClient, API_SOCKET_URL } from '../../api/client';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, radius, shadows, typography } from '../../theme';
import { Icon, IconName } from '../../components/Icon';
import { DetailHeader, EmptyState } from '../../components/ui';
import { timeAgo } from '../../utils/delivery';

function parseData(value: any): any {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

function notificationIcon(notification: any): IconName {
  const data = parseData(notification?.data);
  if (data.type === 'delivery_chat') return 'chat';
  if (data.type === 'wallet_topup' || data.type === 'delivery_payment') return 'wallet';
  if (data.type === 'delivery' || data.type === 'delivery_assignment' || data.type === 'delivery_completed') {
    return 'box';
  }
  return 'bell';
}

function isUnread(notification: any): boolean {
  return !notification?.is_read && Number(notification?.is_read) !== 1;
}

export function NotificationsScreen({ navigation, route }: any) {
  const role: 'customer' | 'rider' = route?.params?.role === 'rider' ? 'rider' : 'customer';
  const token = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [marking, setMarking] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await apiClient.get('/notifications');
      const rows: any[] = response.data?.data ?? [];
      setNotifications(Array.isArray(rows) ? rows : []);
    } catch {
      // Keep whatever is already on screen.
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
    const onNew = (notification: any) => {
      if (!notification) return;
      if (notification.user_id && Number(notification.user_id) !== Number(user?.id)) return;
      setNotifications((previous) => {
        if (previous.some((row) => Number(row.id) === Number(notification.id))) return previous;
        return [notification, ...previous];
      });
    };
    const onBroadcast = (notification: any) => {
      if (!notification) return;
      const audience = notification.target_audience;
      if (role === 'customer' && audience === 'all_riders') return;
      if (role === 'rider' && audience === 'all_customers') return;
      setNotifications((previous) => {
        if (previous.some((row) => Number(row.id) === Number(notification.id))) return previous;
        return [notification, ...previous];
      });
    };
    socket.on('notification:new', onNew);
    socket.on('notification:broadcast', onBroadcast);
    return () => {
      socket.disconnect();
    };
  }, [token, user?.id, role]);

  const markAllRead = async () => {
    setMarking(true);
    try {
      await apiClient.post('/notifications/read-all');
      setNotifications((previous) => previous.map((row) => ({ ...row, is_read: 1 })));
    } catch {
      // The list still shows the items if the server cannot be reached.
    } finally {
      setMarking(false);
    }
  };

  const openNotification = async (notification: any) => {
    if (isUnread(notification) && notification.user_id) {
      setNotifications((previous) =>
        previous.map((row) => (Number(row.id) === Number(notification.id) ? { ...row, is_read: 1 } : row))
      );
      apiClient.patch(`/notifications/${notification.id}/read`).catch(() => undefined);
    }

    const data = parseData(notification.data);
    if (data.type === 'delivery_chat' && data.deliveryId) {
      navigation.navigate('Chat', {
        deliveryId: Number(data.deliveryId),
        title: role === 'rider' ? 'Customer chat' : 'Rider chat',
        role,
      });
      return;
    }
    if (data.deliveryId) {
      if (role === 'customer') {
        navigation.navigate('LiveTrack', { deliveryId: Number(data.deliveryId) });
      } else {
        try {
          const response = await apiClient.get(`/deliveries/${data.deliveryId}`);
          const delivery = response.data?.data;
          if (delivery) {
            navigation.navigate('ActiveDelivery', { delivery });
            return;
          }
        } catch {
          // Fall back to the jobs list below.
        }
        navigation.navigate('RiderTabs', { screen: 'JobsTab' });
      }
      return;
    }
    if (data.type === 'wallet_topup') {
      navigation.navigate(role === 'customer' ? 'CustomerTabs' : 'RiderTabs', {
        screen: role === 'customer' ? 'WalletTab' : 'EarningsTab',
      });
    }
  };

  const unreadCount = notifications.filter(isUnread).length;
  const subtitle = unreadCount
    ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}`
    : 'Delivery updates and announcements';

  return (
    <View style={styles.screen}>
      <DetailHeader
        title="Notifications"
        subtitle={subtitle}
        onBack={() => navigation.goBack()}
        right={
          unreadCount ? (
            <Pressable onPress={() => void markAllRead()} hitSlop={8} disabled={marking}>
              <Text style={styles.markAll}>{marking ? 'Marking…' : 'Read all'}</Text>
            </Pressable>
          ) : (
            <View style={{ width: 42 }} />
          )
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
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
        {loading ? (
          <ActivityIndicator color={colors.ink} style={{ marginTop: 48 }} />
        ) : notifications.length ? (
          notifications.map((notification) => {
            const unread = isUnread(notification);
            return (
              <Pressable
                key={notification.id}
                onPress={() => void openNotification(notification)}
                style={({ pressed }) => [
                  styles.notificationCard,
                  unread && styles.notificationCardUnread,
                  pressed && { opacity: 0.75 },
                ]}
              >
                <View style={[styles.iconWrap, unread && styles.iconWrapUnread]}>
                  <Icon name={notificationIcon(notification)} size={18} color={colors.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.title} numberOfLines={2}>
                      {notification.title}
                    </Text>
                    {unread ? <View style={styles.unreadDot} /> : null}
                  </View>
                  <Text style={styles.body} numberOfLines={3}>
                    {notification.body}
                  </Text>
                  <Text style={styles.time}>{timeAgo(notification.created_at)}</Text>
                </View>
              </Pressable>
            );
          })
        ) : (
          <EmptyState
            icon="bell"
            title="No notifications yet"
            body="New delivery requests, rider updates and wallet alerts will appear here."
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 20,
    paddingBottom: 60,
  },
  markAll: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.greenDark,
  },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 10,
    ...shadows.card,
  },
  notificationCardUnread: {
    borderWidth: 1.5,
    borderColor: colors.green,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconWrapUnread: {
    backgroundColor: colors.greenSoft,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  title: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
    lineHeight: 19,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.green,
    marginLeft: 8,
    marginTop: 5,
  },
  body: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray600,
    lineHeight: 17,
    marginTop: 3,
  },
  time: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.gray400,
    marginTop: 6,
  },
});
