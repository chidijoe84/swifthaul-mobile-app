import AsyncStorage from '@react-native-async-storage/async-storage';
import { Socket } from 'socket.io-client';
import { apiClient } from '../api/client';

const QUEUE_KEY = 'swifthaul_offline_gps_queue';

export interface GpsPoint {
  deliveryId?: number | null;
  latitude: number;
  longitude: number;
  heading?: number;
  speedKmh?: number;
  accuracyM?: number;
  recordedAt: string;
}

export async function queueLocationPoint(point: GpsPoint): Promise<void> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  const list: GpsPoint[] = raw ? JSON.parse(raw) : [];
  list.push(point);
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(list.slice(-250)));
}

export async function flushQueuedLocations(): Promise<number> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  if (!raw) return 0;
  const points: GpsPoint[] = JSON.parse(raw);
  if (!points.length) return 0;

  await apiClient.post('/rider/location/batch', { points });
  await AsyncStorage.removeItem(QUEUE_KEY);
  return points.length;
}

export async function emitOrQueueLocation(socket: Socket | null, point: GpsPoint): Promise<void> {
  if (socket && socket.connected) {
    socket.emit('rider:location:update', point);
    try {
      await flushQueuedLocations();
    } catch {
      // Keep queue intact until network stabilizes
    }
  } else {
    await queueLocationPoint(point);
  }
}
