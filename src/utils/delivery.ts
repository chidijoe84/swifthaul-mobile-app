export type Tone = 'green' | 'amber' | 'red' | 'blue' | 'gray' | 'dark';

export interface LatLng {
  latitude: number;
  longitude: number;
}

export const ACTIVE_JOB_STATUSES = [
  'assigned',
  'accepted',
  'heading_to_pickup',
  'arrived_at_pickup',
  'picked_up',
  'heading_to_destination',
  'arrived_at_destination',
] as const;

export const RIDER_WORKFLOW = [
  'heading_to_pickup',
  'arrived_at_pickup',
  'picked_up',
  'heading_to_destination',
  'arrived_at_destination',
] as const;

const STATUS_META: Record<string, { label: string; tone: Tone }> = {
  pending: { label: 'Pending', tone: 'amber' },
  searching: { label: 'Finding rider', tone: 'amber' },
  assigned: { label: 'Rider assigned', tone: 'blue' },
  accepted: { label: 'Accepted', tone: 'blue' },
  heading_to_pickup: { label: 'Heading to pickup', tone: 'green' },
  arrived_at_pickup: { label: 'At pickup', tone: 'green' },
  picked_up: { label: 'Picked up', tone: 'green' },
  heading_to_destination: { label: 'On the way', tone: 'green' },
  arrived_at_destination: { label: 'Arriving now', tone: 'green' },
  delivered: { label: 'Delivered', tone: 'green' },
  completed: { label: 'Delivered', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'red' },
  canceled: { label: 'Cancelled', tone: 'red' },
  failed: { label: 'Failed', tone: 'red' },
  rejected: { label: 'Declined', tone: 'gray' },
};

export function statusMeta(status?: string | null): { label: string; tone: Tone } {
  const key = String(status || '').toLowerCase();
  if (STATUS_META[key]) return STATUS_META[key];
  if (!key) return { label: 'Pending', tone: 'amber' };
  const words = key.replace(/_/g, ' ');
  return { label: words.charAt(0).toUpperCase() + words.slice(1), tone: 'gray' };
}

export function isActiveDelivery(delivery: any): boolean {
  if (!delivery) return false;
  return (ACTIVE_JOB_STATUSES as readonly string[]).includes(String(delivery.status || '').toLowerCase());
}

export function isCompletedDelivery(delivery: any): boolean {
  const status = String(delivery?.status || '').toLowerCase();
  return status === 'delivered' || status === 'completed';
}

export function reference(delivery: any): string {
  if (!delivery) return 'SH-—';
  return delivery.reference_number || delivery.referenceNumber || `SH-${delivery.id ?? '—'}`;
}

export function money(value: unknown): string {
  const number = Number(value);
  if (!Number.isFinite(number)) return '₦0';
  return `₦${Math.round(number).toLocaleString()}`;
}

export function initials(name?: string | null): string {
  if (!name) return '?';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function fullName(user: any): string {
  if (!user) return '';
  return `${user.first_name || ''} ${user.last_name || ''}`.trim();
}

export function firstNameOf(user: any): string {
  return user?.first_name || user?.firstName || 'there';
}

export function deliveryCoords(delivery: any): { pickup?: LatLng; dropoff?: LatLng } {
  const pickupLat = Number(delivery?.pickup_lat ?? delivery?.pickupLat);
  const pickupLng = Number(delivery?.pickup_lng ?? delivery?.pickupLng);
  const dropoffLat = Number(delivery?.dropoff_lat ?? delivery?.dropoffLat);
  const dropoffLng = Number(delivery?.dropoff_lng ?? delivery?.dropoffLng);
  const result: { pickup?: LatLng; dropoff?: LatLng } = {};
  if (Number.isFinite(pickupLat) && Number.isFinite(pickupLng) && pickupLat !== 0) {
    result.pickup = { latitude: pickupLat, longitude: pickupLng };
  }
  if (Number.isFinite(dropoffLat) && Number.isFinite(dropoffLng) && dropoffLat !== 0) {
    result.dropoff = { latitude: dropoffLat, longitude: dropoffLng };
  }
  return result;
}

/** Straight-line distance in km with a 1.35 road factor for display estimates. */
export function distanceKm(pickup?: LatLng, dropoff?: LatLng): number | null {
  if (!pickup || !dropoff) return null;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const earth = 6371;
  const dLat = toRad(dropoff.latitude - pickup.latitude);
  const dLng = toRad(dropoff.longitude - pickup.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(pickup.latitude)) * Math.cos(toRad(dropoff.latitude)) * Math.sin(dLng / 2) ** 2;
  const distance = 2 * earth * Math.asin(Math.sqrt(a));
  return distance * 1.35;
}

export function etaMinutes(km: number | null): number | null {
  if (km === null || !Number.isFinite(km)) return null;
  return Math.max(4, Math.round((km / 26) * 60));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseDate(value: unknown): Date | null {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function dateLabel(value?: string | number | null): string {
  const date = parseDate(value);
  if (!date) return 'Recently';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${date.getDate()} ${MONTHS[date.getMonth()]} · ${hours}:${minutes}`;
}

export function timeAgo(value?: string | number | null): string {
  const date = parseDate(value);
  if (!date) return 'Just now';
  const diff = Math.max(0, Date.now() - date.getTime());
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

export function isToday(value?: string | number | null): boolean {
  const date = parseDate(value);
  if (!date) return false;
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

export function sameDay(value: string | number | null | undefined, day: Date): boolean {
  const date = parseDate(value);
  if (!date) return false;
  return (
    date.getFullYear() === day.getFullYear() &&
    date.getMonth() === day.getMonth() &&
    date.getDate() === day.getDate()
  );
}

/** Rounded, slightly curved line between two points for the map. */
/** Pulls a list out of the API's common response envelopes. */
export function extractList(payload: any, key = 'deliveries'): any[] {
  const data = payload?.data?.data ?? payload?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(payload?.[key])) return payload[key];
  return [];
}

/** Reads a wallet balance from the API's common response envelopes. */
export function extractWalletBalance(payload: any): number {
  const data = payload?.data?.data ?? payload?.data;
  const raw =
    data?.wallet?.balance ??
    data?.balance ??
    data?.available_balance ??
    data?.wallet?.available_balance;
  const value = Number(raw);
  return Number.isFinite(value) ? value : 0;
}

export function routeArc(from: LatLng, to: LatLng, segments = 28, curve = 0.16): LatLng[] {
  const midLat = (from.latitude + to.latitude) / 2;
  const midLng = (from.longitude + to.longitude) / 2;
  const dLat = to.latitude - from.latitude;
  const dLng = to.longitude - from.longitude;
  const control: LatLng = {
    latitude: midLat - dLng * curve,
    longitude: midLng + dLat * curve,
  };
  const points: LatLng[] = [];
  for (let index = 0; index <= segments; index += 1) {
    const t = index / segments;
    const inverse = 1 - t;
    points.push({
      latitude: inverse * inverse * from.latitude + 2 * inverse * t * control.latitude + t * t * to.latitude,
      longitude: inverse * inverse * from.longitude + 2 * inverse * t * control.longitude + t * t * to.longitude,
    });
  }
  return points;
}
