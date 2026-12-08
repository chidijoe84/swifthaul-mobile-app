import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';

export type IconName =
  | 'home'
  | 'box'
  | 'bike'
  | 'wallet'
  | 'user'
  | 'bell'
  | 'pin'
  | 'arrowRight'
  | 'chevronLeft'
  | 'chevronRight'
  | 'plus'
  | 'close'
  | 'check'
  | 'clock'
  | 'star'
  | 'phone'
  | 'chat'
  | 'settings'
  | 'calendar'
  | 'card'
  | 'dots'
  | 'search';

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  /** Fill used to "cut out" details such as the map-pin hole. */
  holeColor?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Small geometric icon set drawn with plain Views so the app does not need
 * native icon-font dependencies. Arrows and checks use universally available
 * glyphs; everything else is composed from rounded rectangles and circles.
 */
export function Icon({ name, size = 24, color = colors.ink, holeColor = colors.white, style }: IconProps) {
  const s = size;
  const t = Math.max(1.6, s * 0.08);
  const base: ViewStyle = { width: s, height: s, alignItems: 'center', justifyContent: 'center' };

  switch (name) {
    case 'home':
      return (
        <View style={[base, style]}>
          <View
            style={{
              position: 'absolute',
              top: s * 0.16,
              width: 0,
              height: 0,
              borderLeftWidth: s * 0.34,
              borderRightWidth: s * 0.34,
              borderBottomWidth: s * 0.32,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderBottomColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              bottom: s * 0.14,
              width: s * 0.52,
              height: s * 0.38,
              backgroundColor: color,
              borderBottomLeftRadius: s * 0.06,
              borderBottomRightRadius: s * 0.06,
            }}
          />
        </View>
      );

    case 'box':
      return (
        <View style={[base, style]}>
          <View
            style={{
              width: s * 0.66,
              height: s * 0.56,
              borderWidth: t,
              borderColor: color,
              borderRadius: s * 0.12,
            }}
          />
          <View
            style={{
              position: 'absolute',
              top: s * 0.36,
              width: s * 0.66,
              height: t,
              backgroundColor: color,
            }}
          />
        </View>
      );

    case 'bike': {
      const wheel = s * 0.34;
      const wheelBottom = s * 0.1;
      const frame = Math.max(1.4, s * 0.07);
      const bar = (x1: number, y1: number, x2: number, y2: number) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const length = Math.sqrt(dx * dx + dy * dy);
        return (
          <View
            style={{
              position: 'absolute',
              left: (x1 + x2) / 2 - length / 2,
              bottom: (y1 + y2) / 2 - frame / 2,
              width: length,
              height: frame,
              borderRadius: frame / 2,
              backgroundColor: color,
              transform: [{ rotate: `${(-Math.atan2(dy, dx) * 180) / Math.PI}deg` }],
            }}
          />
        );
      };
      return (
        <View style={[base, style]}>
          <View
            style={{
              position: 'absolute',
              left: s * 0.01,
              bottom: wheelBottom,
              width: wheel,
              height: wheel,
              borderRadius: wheel / 2,
              borderWidth: frame,
              borderColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              right: s * 0.01,
              bottom: wheelBottom,
              width: wheel,
              height: wheel,
              borderRadius: wheel / 2,
              borderWidth: frame,
              borderColor: color,
            }}
          />
          {bar(s * 0.18, s * 0.27, s * 0.4, s * 0.62)}
          {bar(s * 0.4, s * 0.62, s * 0.49, s * 0.24)}
          {bar(s * 0.49, s * 0.24, s * 0.82, s * 0.27)}
          {bar(s * 0.4, s * 0.62, s * 0.77, s * 0.66)}
          {bar(s * 0.77, s * 0.66, s * 0.82, s * 0.27)}
          <View
            style={{
              position: 'absolute',
              left: s * 0.35,
              bottom: s * 0.63,
              width: s * 0.18,
              height: frame * 1.8,
              borderRadius: frame,
              backgroundColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.68,
              bottom: s * 0.66,
              width: s * 0.2,
              height: frame * 1.8,
              borderRadius: frame,
              backgroundColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.44,
              bottom: s * 0.19,
              width: s * 0.1,
              height: s * 0.1,
              borderRadius: s * 0.05,
              backgroundColor: color,
            }}
          />
        </View>
      );
    }

    case 'wallet':
      return (
        <View style={[base, style]}>
          <View
            style={{
              width: s * 0.68,
              height: s * 0.5,
              borderRadius: s * 0.13,
              borderWidth: t,
              borderColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              right: s * 0.17,
              width: s * 0.15,
              height: s * 0.15,
              borderRadius: s * 0.075,
              backgroundColor: color,
            }}
          />
        </View>
      );

    case 'user':
      return (
        <View style={[base, style]}>
          <View
            style={{
              position: 'absolute',
              top: s * 0.13,
              width: s * 0.32,
              height: s * 0.32,
              borderRadius: s * 0.16,
              borderWidth: t,
              borderColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              bottom: s * 0.13,
              width: s * 0.6,
              height: s * 0.3,
              borderTopLeftRadius: s * 0.3,
              borderTopRightRadius: s * 0.3,
              borderBottomLeftRadius: s * 0.08,
              borderBottomRightRadius: s * 0.08,
              backgroundColor: color,
            }}
          />
        </View>
      );

    case 'bell':
      return (
        <View style={[base, style]}>
          <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
            <Path
              d="M18 8.4c0-3.3-2.7-6-6-6s-6 2.7-6 6c0 6.4-2.7 8.1-2.7 8.1h17.4S18 14.8 18 8.4Z"
              stroke={color}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M13.7 20.5a2 2 0 0 1-3.4 0"
              stroke={color}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </View>
      );

    case 'pin':
      return (
        <View style={[base, style]}>
          <View
            style={{
              position: 'absolute',
              bottom: s * 0.06,
              width: s * 0.26,
              height: s * 0.26,
              backgroundColor: color,
              transform: [{ rotate: '45deg' }],
              borderBottomRightRadius: s * 0.05,
            }}
          />
          <View
            style={{
              position: 'absolute',
              top: s * 0.12,
              width: s * 0.54,
              height: s * 0.54,
              borderRadius: s * 0.27,
              backgroundColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              top: s * 0.3,
              width: s * 0.18,
              height: s * 0.18,
              borderRadius: s * 0.09,
              backgroundColor: holeColor,
            }}
          />
        </View>
      );

    case 'arrowRight':
      return (
        <View style={[base, style]}>
          <View style={{ width: s * 0.66, height: t, borderRadius: t, backgroundColor: color }} />
          <View
            style={{
              position: 'absolute',
              right: s * 0.1,
              width: s * 0.3,
              height: s * 0.3,
              borderTopWidth: t,
              borderRightWidth: t,
              borderColor: color,
              transform: [{ rotate: '45deg' }],
            }}
          />
        </View>
      );

    case 'chevronRight':
      return (
        <View style={[base, style]}>
          <View
            style={{
              width: s * 0.28,
              height: s * 0.28,
              borderTopWidth: t,
              borderRightWidth: t,
              borderColor: color,
              transform: [{ rotate: '45deg' }],
              marginLeft: -s * 0.06,
            }}
          />
        </View>
      );

    case 'chevronLeft':
      return (
        <View style={[base, style]}>
          <View
            style={{
              width: s * 0.28,
              height: s * 0.28,
              borderTopWidth: t,
              borderLeftWidth: t,
              borderColor: color,
              transform: [{ rotate: '-45deg' }],
              marginRight: -s * 0.06,
            }}
          />
        </View>
      );

    case 'plus':
      return (
        <View style={[base, style]}>
          <View
            style={{
              position: 'absolute',
              width: s * 0.5,
              height: t,
              borderRadius: t,
              backgroundColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: t,
              height: s * 0.5,
              borderRadius: t,
              backgroundColor: color,
            }}
          />
        </View>
      );

    case 'close':
      return (
        <View style={[base, style]}>
          <View
            style={{
              position: 'absolute',
              width: s * 0.52,
              height: t,
              borderRadius: t,
              backgroundColor: color,
              transform: [{ rotate: '45deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: s * 0.52,
              height: t,
              borderRadius: t,
              backgroundColor: color,
              transform: [{ rotate: '-45deg' }],
            }}
          />
        </View>
      );

    case 'check':
      return (
        <View style={[base, style]}>
          <View
            style={{
              width: s * 0.5,
              height: s * 0.26,
              borderLeftWidth: t,
              borderBottomWidth: t,
              borderColor: color,
              transform: [{ rotate: '-45deg' }],
              marginTop: -s * 0.08,
            }}
          />
        </View>
      );

    case 'clock':
      return (
        <View style={[base, style]}>
          <View
            style={{
              width: s * 0.7,
              height: s * 0.7,
              borderRadius: s * 0.35,
              borderWidth: t,
              borderColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.5 - t / 2,
              top: s * 0.29,
              width: t,
              height: s * 0.21,
              borderRadius: t,
              backgroundColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: s * 0.5,
              top: s * 0.5 - t / 2,
              width: s * 0.16,
              height: t,
              borderRadius: t,
              backgroundColor: color,
            }}
          />
        </View>
      );

    case 'star':
      return (
        <View style={[base, style]}>
          <Text
            style={{
              color,
              fontSize: s * 0.92,
              fontWeight: '700',
              lineHeight: s,
              includeFontPadding: false,
            }}
          >
            ★
          </Text>
        </View>
      );

    case 'phone':
      return (
        <View style={[base, style]}>
          <View
            style={{
              width: s,
              height: s,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ rotate: '-40deg' }],
            }}
          >
            <View
              style={{
                width: s * 0.52,
                height: s * 0.2,
                borderRadius: s * 0.1,
                backgroundColor: color,
              }}
            />
            <View
              style={{
                position: 'absolute',
                right: s * 0.24,
                top: s * 0.32,
                width: s * 0.2,
                height: s * 0.34,
                borderRadius: s * 0.1,
                backgroundColor: color,
              }}
            />
          </View>
        </View>
      );

    case 'chat':
      return (
        <View style={[base, style]}>
          <View
            style={{
              width: s * 0.68,
              height: s * 0.52,
              borderRadius: s * 0.16,
              borderWidth: t,
              borderColor: color,
            }}
          />
          <View style={{ position: 'absolute', flexDirection: 'row' }}>
            <View style={{ width: s * 0.07, height: s * 0.07, borderRadius: s * 0.04, backgroundColor: color, marginRight: s * 0.05 }} />
            <View style={{ width: s * 0.07, height: s * 0.07, borderRadius: s * 0.04, backgroundColor: color, marginRight: s * 0.05 }} />
            <View style={{ width: s * 0.07, height: s * 0.07, borderRadius: s * 0.04, backgroundColor: color }} />
          </View>
        </View>
      );

    case 'settings':
      return (
        <View style={[base, style]}>
          {[0.28, 0.5, 0.72].map((y) => (
            <View
              key={`line-${y}`}
              style={{
                position: 'absolute',
                top: s * y - t / 2,
                left: s * 0.14,
                width: s * 0.72,
                height: t,
                borderRadius: t,
                backgroundColor: color,
              }}
            />
          ))}
          {[0.32, 0.54, 0.4].map((x, index) => {
            const knob = s * 0.17;
            return (
              <View
                key={`knob-${index}`}
                style={{
                  position: 'absolute',
                  top: s * [0.28, 0.5, 0.72][index] - knob / 2,
                  left: s * x - knob / 2,
                  width: knob,
                  height: knob,
                  borderRadius: knob / 2,
                  backgroundColor: holeColor,
                  borderWidth: t,
                  borderColor: color,
                }}
              />
            );
          })}
        </View>
      );

    case 'calendar':
      return (
        <View style={[base, style]}>
          <View
            style={{
              width: s * 0.64,
              height: s * 0.58,
              borderWidth: t,
              borderColor: color,
              borderRadius: s * 0.1,
            }}
          />
          <View
            style={{
              position: 'absolute',
              top: s * 0.36,
              width: s * 0.64,
              height: t,
              backgroundColor: color,
            }}
          />
          <View style={{ position: 'absolute', top: s * 0.19, left: s * 0.33, width: 2, height: s * 0.1, borderRadius: 2, backgroundColor: color }} />
          <View style={{ position: 'absolute', top: s * 0.19, right: s * 0.33, width: 2, height: s * 0.1, borderRadius: 2, backgroundColor: color }} />
        </View>
      );

    case 'card':
      return (
        <View style={[base, style]}>
          <View
            style={{
              width: s * 0.68,
              height: s * 0.48,
              borderRadius: s * 0.1,
              borderWidth: t,
              borderColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              top: s * 0.35,
              width: s * 0.68,
              height: t,
              backgroundColor: color,
            }}
          />
        </View>
      );

    case 'dots':
      return (
        <View style={[base, { flexDirection: 'row' }, style]}>
          <View style={{ width: s * 0.14, height: s * 0.14, borderRadius: s * 0.07, backgroundColor: color, marginRight: s * 0.08 }} />
          <View style={{ width: s * 0.14, height: s * 0.14, borderRadius: s * 0.07, backgroundColor: color, marginRight: s * 0.08 }} />
          <View style={{ width: s * 0.14, height: s * 0.14, borderRadius: s * 0.07, backgroundColor: color }} />
        </View>
      );

    case 'search':
      return (
        <View style={[base, style]}>
          <View
            style={{
              width: s * 0.5,
              height: s * 0.5,
              borderRadius: s * 0.25,
              borderWidth: t,
              borderColor: color,
              marginRight: s * 0.12,
              marginBottom: s * 0.12,
            }}
          />
          <View
            style={{
              position: 'absolute',
              right: s * 0.16,
              bottom: s * 0.14,
              width: s * 0.27,
              height: t,
              borderRadius: t,
              backgroundColor: color,
              transform: [{ rotate: '45deg' }],
            }}
          />
        </View>
      );

    default:
      return <View style={[base, style]} />;
  }
}
