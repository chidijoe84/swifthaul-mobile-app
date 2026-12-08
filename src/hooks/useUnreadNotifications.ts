import { useCallback, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useFocusEffect } from '@react-navigation/native';
import { apiClient, API_SOCKET_URL } from '../api/client';
import { useAuthStore } from '../store/useAuthStore';

function rowsFrom(response: any): any[] {
  const data = response?.data?.data ?? response?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.notifications)) return data.notifications;
  return [];
}

/**
 * Unread badge for the notification bell. Only rows addressed to the signed-in
 * user are counted as unread; broadcast announcements are shown in the inbox
 * but do not keep a permanent badge on the bell.
 */
export function useUnreadNotifications() {
  const token = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const response = await apiClient.get('/notifications');
      const rows = rowsFrom(response);
      setUnread(
        rows.filter(
          (row: any) =>
            Number(row.user_id) === Number(user.id) &&
            !row.is_read &&
            Number(row.is_read) !== 1
        ).length
      );
    } catch {
      // Keep the last known count; focus will retry.
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  useEffect(() => {
    if (!token) return;
    const socket = io(API_SOCKET_URL, { auth: { token } });
    const onNew = (notification: any) => {
      if (notification && Number(notification.user_id) === Number(user?.id)) {
        setUnread((count) => count + 1);
      }
    };
    socket.on('notification:new', onNew);
    return () => {
      socket.disconnect();
    };
  }, [token, user?.id]);

  return { unread, refresh };
}
