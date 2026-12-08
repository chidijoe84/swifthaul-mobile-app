import React from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius } from '../theme';

const googleLogo = require('../assets/google-g.png');

export function GoogleButton({
  label = 'Continue with Google',
  onPress,
  loading = false,
  disabled = false,
}: {
  label?: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        pressed && !disabled && styles.pressed,
        (disabled || loading) && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.ink} />
      ) : (
        <Image source={googleLogo} style={styles.logo} resizeMode="contain" />
      )}
      <Text style={styles.label}>{loading ? 'Signing in…' : label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 54,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.gray200,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    backgroundColor: colors.gray100,
  },
  disabled: {
    opacity: 0.6,
  },
  logo: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
});
