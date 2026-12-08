import React, { useEffect, useRef } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { colors, shadows } from '../theme';
import { LatLng, routeArc } from '../utils/delivery';
import { Icon } from './Icon';

export const LAGOS_CENTER: LatLng = { latitude: 6.5244, longitude: 3.3792 };

const MAP_STYLE: any[] = [
  { elementType: 'geometry', stylers: [{ color: '#F1F3EF' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8A9089' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#F1F3EF' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#E3E7DF' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#E7F1E5' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#DCEEDC' }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#FDFDFB' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#E9ECE4' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9AA097' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#CFE6E1' }] },
];

interface MapCanvasProps {
  pickup?: LatLng;
  dropoff?: LatLng;
  rider?: LatLng | null;
  showRoute?: boolean;
  interactive?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function MapCanvas({ pickup, dropoff, rider, showRoute = true, interactive = true, style }: MapCanvasProps) {
  const mapRef = useRef<MapView | null>(null);

  const from = pickup ?? LAGOS_CENTER;
  const to = dropoff ?? {
    latitude: LAGOS_CENTER.latitude + 0.022,
    longitude: LAGOS_CENTER.longitude + 0.018,
  };

  const latitudeDelta = Math.max(Math.abs(to.latitude - from.latitude) * 2.4, 0.035);
  const longitudeDelta = Math.max(Math.abs(to.longitude - from.longitude) * 2.4, 0.035);
  const region = {
    latitude: pickup && dropoff ? (pickup.latitude + dropoff.latitude) / 2 : from.latitude,
    longitude: pickup && dropoff ? (pickup.longitude + dropoff.longitude) / 2 : from.longitude,
    latitudeDelta,
    longitudeDelta,
  };

  useEffect(() => {
    if (!pickup) return;
    mapRef.current?.animateToRegion(region, 350);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup?.latitude, pickup?.longitude, dropoff?.latitude, dropoff?.longitude]);

  const route = pickup && dropoff && showRoute ? routeArc(pickup, dropoff) : [];

  return (
    <View style={[styles.container, style]}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        customMapStyle={MAP_STYLE}
        toolbarEnabled={false}
        showsCompass={false}
        showsMyLocationButton={false}
        showsPointsOfInterest={false}
        pitchEnabled={false}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        rotateEnabled={false}
      >
        {route.length > 1 ? (
          <>
            <Polyline coordinates={route} strokeColor="rgba(255,255,255,0.95)" strokeWidth={9} lineCap="round" lineJoin="round" />
            <Polyline coordinates={route} strokeColor={colors.green} strokeWidth={5} lineCap="round" lineJoin="round" />
          </>
        ) : null}

        {pickup ? (
          <Marker coordinate={pickup} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.pickupRing}>
              <View style={styles.pickupDot} />
            </View>
          </Marker>
        ) : null}

        {dropoff ? (
          <Marker coordinate={dropoff} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.dropoffMarker}>
              <View style={styles.dropoffDot} />
            </View>
          </Marker>
        ) : null}

        {rider ? (
          <Marker coordinate={rider} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.riderMarker}>
              <Icon name="arrowRight" size={16} color={colors.green} />
            </View>
          </Marker>
        ) : null}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F3EF',
    overflow: 'hidden',
  },
  pickupRing: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  pickupDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.green,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  dropoffMarker: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  dropoffDot: {
    width: 12,
    height: 12,
    borderRadius: 3,
    backgroundColor: colors.ink,
  },
  riderMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.ink,
    borderWidth: 2.5,
    borderColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.float,
  },
});
