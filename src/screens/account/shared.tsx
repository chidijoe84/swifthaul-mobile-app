import React from 'react';
import {
  ActivityIndicator,
  KeyboardTypeOptions,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { colors, fieldLabel, radius, shadows, typography } from '../../theme';
import { Icon, IconName } from '../../components/Icon';

export function errorMessage(error: any, fallback = 'Something went wrong. Check your connection and try again.'): string {
  return error?.response?.data?.message || error?.message || fallback;
}

export function AccountField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize = 'sentences',
  autoCorrect = false,
  secureTextEntry,
  multiline,
  optional,
  maxLength,
  editable = true,
  hint,
  right,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
  secureTextEntry?: boolean;
  multiline?: boolean;
  optional?: boolean;
  maxLength?: number;
  editable?: boolean;
  hint?: string;
  right?: React.ReactNode;
}) {
  return (
    <View style={accountStyles.field}>
      <View style={accountStyles.labelRow}>
        <Text style={fieldLabel}>{label}</Text>
        {optional ? <Text style={accountStyles.optional}>Optional</Text> : null}
      </View>
      <View style={[accountStyles.inputWrap, multiline && accountStyles.inputWrapMultiline, !editable && accountStyles.inputWrapDisabled]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.gray400}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          secureTextEntry={secureTextEntry}
          multiline={multiline}
          maxLength={maxLength}
          editable={editable}
          style={[accountStyles.input, multiline && accountStyles.inputMultiline, !editable && { color: colors.gray500 }]}
        />
        {right}
      </View>
      {hint ? <Text style={accountStyles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

export function AccountMessage({
  message,
  tone = 'error',
  style,
}: {
  message?: string | null;
  tone?: 'error' | 'success' | 'info';
  style?: StyleProp<ViewStyle>;
}) {
  if (!message) return null;
  const palette =
    tone === 'success'
      ? { bg: colors.greenSoft, fg: colors.greenDark }
      : tone === 'info'
      ? { bg: colors.blueSoft, fg: colors.blue }
      : { bg: colors.redSoft, fg: colors.red };
  return (
    <View style={[accountStyles.message, { backgroundColor: palette.bg }, style]}>
      <Icon name={tone === 'success' ? 'check' : 'bell'} size={16} color={palette.fg} />
      <Text style={[accountStyles.messageText, { color: palette.fg }]}>{message}</Text>
    </View>
  );
}

export function AccountNotice({
  icon = 'settings',
  title,
  body,
  style,
}: {
  icon?: IconName;
  title: string;
  body?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[accountStyles.notice, style]}>
      <View style={accountStyles.noticeIcon}>
        <Icon name={icon} size={19} color={colors.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={accountStyles.noticeTitle}>{title}</Text>
        {body ? <Text style={accountStyles.noticeBody}>{body}</Text> : null}
      </View>
    </View>
  );
}

export function ChoiceCard({
  icon,
  title,
  subtitle,
  active,
  onPress,
  badge,
  style,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  active?: boolean;
  onPress?: () => void;
  badge?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        accountStyles.choiceCard,
        active && accountStyles.choiceCardActive,
        pressed && onPress ? { opacity: 0.75 } : null,
        style,
      ]}
    >
      <View style={[accountStyles.choiceIcon, active && { backgroundColor: colors.green }]}>
        <Icon name={icon} size={20} color={colors.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={accountStyles.choiceTitleRow}>
          <Text style={accountStyles.choiceTitle}>{title}</Text>
          {badge ? (
            <View style={accountStyles.choiceBadge}>
              <Text style={accountStyles.choiceBadgeText}>{badge}</Text>
            </View>
          ) : null}
        </View>
        {subtitle ? <Text style={accountStyles.choiceSubtitle}>{subtitle}</Text> : null}
      </View>
      <View style={[accountStyles.choiceCheck, active && accountStyles.choiceCheckActive]}>
        {active ? <Icon name="check" size={13} color={colors.ink} /> : null}
      </View>
    </Pressable>
  );
}

export function ScreenLoader({ label }: { label?: string }) {
  return (
    <View style={accountStyles.loader}>
      <ActivityIndicator color={colors.ink} />
      {label ? <Text style={accountStyles.loaderText}>{label}</Text> : null}
    </View>
  );
}

export function SectionHeading({
  title,
  hint,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  hint?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[accountStyles.sectionHeading, style]}>
      <View style={{ flex: 1 }}>
        <Text style={typography.h3}>{title}</Text>
        {hint ? <Text style={accountStyles.sectionHint}>{hint}</Text> : null}
      </View>
      {actionLabel && onAction ? (
        <Text style={accountStyles.sectionAction} onPress={onAction}>
          {actionLabel}
        </Text>
      ) : null}
    </View>
  );
}

export const accountStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.white,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
  contentWithFooter: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 130,
  },
  field: {
    marginBottom: 18,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  optional: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
    color: colors.gray400,
    textTransform: 'uppercase',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    minHeight: 56,
  },
  inputWrapMultiline: {
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  inputWrapDisabled: {
    backgroundColor: colors.gray100,
    opacity: 0.75,
  },
  input: {
    flex: 1,
    paddingVertical: 15,
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
  },
  inputMultiline: {
    minHeight: 104,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
  fieldHint: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 6,
    lineHeight: 16,
  },
  message: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 16,
  },
  messageText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
    marginLeft: 8,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.gray100,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 18,
  },
  noticeIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  noticeTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  noticeBody: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray600,
    lineHeight: 16,
    marginTop: 3,
  },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.gray200,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 10,
  },
  choiceCardActive: {
    borderColor: colors.green,
    backgroundColor: colors.greenSoft,
  },
  choiceIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  choiceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  choiceTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  choiceBadge: {
    backgroundColor: colors.ink,
    borderRadius: radius.full,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginLeft: 8,
  },
  choiceBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: 0.2,
  },
  choiceSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray600,
    marginTop: 2,
    lineHeight: 16,
  },
  choiceCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  choiceCheckActive: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  loader: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loaderText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray500,
    marginTop: 12,
  },
  footer: {
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray200,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  footerNote: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray500,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 15,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 26,
    marginBottom: 12,
  },
  sectionHint: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 3,
  },
  sectionAction: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.greenDark,
    marginLeft: 12,
  },
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: radius.lg,
    padding: 16,
  },
  darkCard: {
    backgroundColor: colors.ink,
    borderRadius: radius.xl,
    padding: 20,
    ...shadows.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.gray200,
    marginVertical: 14,
  },
  helperText: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    lineHeight: 16,
  },
  valueText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
  } as TextStyle,
});
