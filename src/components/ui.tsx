import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadows, typography } from '../theme';
import { initials, Tone } from '../utils/delivery';
import { Icon, IconName } from './Icon';

type ButtonVariant = 'primary' | 'dark' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'onDark';
type ButtonSize = 'lg' | 'md' | 'sm';

export interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

const buttonTextColors: Record<ButtonVariant, string> = {
  primary: colors.ink,
  dark: colors.white,
  secondary: colors.ink,
  ghost: colors.ink,
  outline: colors.ink,
  danger: colors.white,
  onDark: colors.white,
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  loading,
  disabled,
  style,
  textStyle,
}: ButtonProps) {
  const height = size === 'lg' ? 56 : size === 'md' ? 48 : 42;
  const fontSize = size === 'lg' ? 16 : size === 'md' ? 14 : 13;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        { height },
        variant === 'primary' && { backgroundColor: colors.green },
        variant === 'dark' && { backgroundColor: colors.ink },
        variant === 'secondary' && { backgroundColor: colors.gray100 },
        variant === 'ghost' && { backgroundColor: 'transparent' },
        variant === 'outline' && { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.gray200 },
        variant === 'danger' && { backgroundColor: colors.red },
        variant === 'onDark' && {
          backgroundColor: 'rgba(255,255,255,0.12)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.16)',
        },
        (disabled || loading) && { opacity: 0.45 },
        pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={buttonTextColors[variant]} />
      ) : (
        <>
          {icon ? (
            <Icon
              name={icon}
              size={size === 'lg' ? 19 : 17}
              color={buttonTextColors[variant]}
              style={{ marginRight: 8 }}
            />
          ) : null}
          <Text
            numberOfLines={1}
            style={[
              styles.buttonText,
              { fontSize, color: buttonTextColors[variant] },
              textStyle,
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  name,
  onPress,
  tone = 'light',
  size = 44,
  iconSize = 20,
  style,
}: {
  name: IconName;
  onPress?: () => void;
  tone?: 'light' | 'dark' | 'green';
  size?: number;
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const background = tone === 'dark' ? colors.ink : tone === 'green' ? colors.green : colors.white;
  const foreground = tone === 'light' ? colors.ink : tone === 'dark' ? colors.white : colors.ink;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: background },
        tone === 'light' && shadows.float,
        pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
        style,
      ]}
    >
      <Icon name={name} size={iconSize} color={foreground} />
    </Pressable>
  );
}

const badgeTones: Record<Tone, { bg: string; fg: string }> = {
  green: { bg: colors.greenSoft, fg: colors.greenDark },
  amber: { bg: colors.amberSoft, fg: colors.amber },
  red: { bg: colors.redSoft, fg: colors.red },
  blue: { bg: colors.blueSoft, fg: colors.blue },
  gray: { bg: colors.gray100, fg: colors.gray600 },
  dark: { bg: colors.ink, fg: colors.white },
};

export function Badge({ label, tone = 'gray' }: { label: string; tone?: Tone }) {
  const palette = badgeTones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <View style={[styles.badgeDot, { backgroundColor: palette.fg }]} />
      <Text style={[styles.badgeText, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function Avatar({
  name,
  size = 44,
  tone = 'green',
  style,
}: {
  name?: string | null;
  size?: number;
  tone?: 'green' | 'dark' | 'gray';
  style?: StyleProp<ViewStyle>;
}) {
  const background = tone === 'dark' ? colors.ink : tone === 'gray' ? colors.gray200 : colors.greenSoft;
  const foreground = tone === 'dark' ? colors.white : colors.ink;

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: background,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Text style={{ color: foreground, fontWeight: '800', fontSize: size * 0.36, letterSpacing: -0.3 }}>
        {initials(name)}
      </Text>
    </View>
  );
}

export function BrandMark({
  size = 48,
  variant = 'green',
}: {
  size?: number;
  variant?: 'green' | 'dark';
}) {
  const background = variant === 'green' ? colors.green : colors.ink;
  const foreground = variant === 'green' ? colors.ink : colors.green;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name="arrowRight" size={size * 0.52} color={foreground} />
    </View>
  );
}

export function PageHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.pageHeader, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={typography.title}>{title}</Text>
        {subtitle ? <Text style={[typography.caption, { marginTop: 4 }]}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function DetailHeader({
  title,
  subtitle,
  onBack,
  right,
  transparent,
}: {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  transparent?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.detailHeader,
        { paddingTop: Math.max(insets.top, 12) + 6 },
        transparent && { backgroundColor: 'transparent' },
      ]}
    >
      {onBack ? <IconButton name="chevronLeft" onPress={onBack} size={42} iconSize={20} /> : <View style={{ width: 42 }} />}
      <View style={{ flex: 1, paddingHorizontal: 12 }}>
        {title ? (
          <Text style={styles.detailTitle} numberOfLines={1}>
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text style={styles.detailSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ?? <View style={{ width: 42 }} />}
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: Array<{ label: string; value: T }>;
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.segmented, style]}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.segmentItem, active && styles.segmentActive]}
          >
            <Text style={[styles.segmentText, active && styles.segmentTextActive]} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SectionTitle({
  title,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.sectionRow, style]}>
      <Text style={typography.h3}>{title}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.link}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function SheetHandle() {
  return <View style={styles.handle} />;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

export function EmptyState({
  icon = 'box',
  title,
  body,
  actionLabel,
  onAction,
  compact,
}: {
  icon?: IconName;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}) {
  return (
    <View style={[styles.empty, compact && { paddingVertical: 20 }]}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={26} color={colors.gray500} />
      </View>
      <Text style={[typography.h3, { marginTop: 12, textAlign: 'center' }]}>{title}</Text>
      {body ? (
        <Text style={[typography.caption, { marginTop: 6, textAlign: 'center', lineHeight: 18 }]}>{body}</Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} size="sm" style={{ marginTop: 16, alignSelf: 'center', paddingHorizontal: 26 }} />
      ) : null}
    </View>
  );
}

export function StatTile({
  label,
  value,
  dark,
  style,
}: {
  label: string;
  value: string;
  dark?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.statTile, dark && { backgroundColor: colors.ink }, style]}>
      <Text style={[styles.statValue, dark && { color: colors.white }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={[styles.statLabel, dark && { color: colors.gray400 }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function MenuItem({
  icon,
  label,
  sublabel,
  onPress,
  last,
  danger,
}: {
  icon: IconName;
  label: string;
  sublabel?: string;
  onPress?: () => void;
  last?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.menuItem, !last && styles.menuItemBorder, pressed && { opacity: 0.6 }]}
    >
      <View style={[styles.menuIcon, danger && { backgroundColor: colors.redSoft }]}>
        <Icon name={icon} size={19} color={danger ? colors.red : colors.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuLabel, danger && { color: colors.red }]}>{label}</Text>
        {sublabel ? <Text style={styles.menuSublabel}>{sublabel}</Text> : null}
      </View>
      <Icon name="chevronRight" size={18} color={colors.gray400} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.md,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  buttonText: {
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  badgeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginRight: 5,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  pageHeader: {
    backgroundColor: colors.white,
    paddingHorizontal: 20,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  detailHeader: {
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.2,
  },
  detailSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 2,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.gray100,
    borderRadius: radius.full,
    padding: 4,
  },
  segmentItem: {
    flex: 1,
    height: 38,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: colors.white,
    ...shadows.card,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.gray600,
  },
  segmentTextActive: {
    color: colors.ink,
    fontWeight: '800',
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  link: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.greenDark,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.gray300,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 6,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.gray200,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statTile: {
    flex: 1,
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.4,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.gray500,
    marginTop: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  menuItemBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.gray200,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
  },
  menuSublabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 2,
  },
});
