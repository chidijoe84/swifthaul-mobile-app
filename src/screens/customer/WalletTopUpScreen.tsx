import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiClient } from '../../api/client';
import { colors, fieldLabel, radius, shadows, typography } from '../../theme';
import { Icon } from '../../components/Icon';
import { Button, DetailHeader } from '../../components/ui';
import { extractWalletBalance, money } from '../../utils/delivery';

const PRESETS = [1000, 2000, 5000, 10000, 20000];

type Stage = 'form' | 'checkout' | 'verifying' | 'success';

function errorText(error: any): string {
  return error?.response?.data?.message || 'We could not start this top-up. Check your connection and try again.';
}

export function WalletTopUpScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const initialBalance = Number(route?.params?.balance ?? 0);
  const [amount, setAmount] = useState('2000');
  const [stage, setStage] = useState<Stage>('form');
  const [reference, setReference] = useState<string | null>(null);
  const [authorizationUrl, setAuthorizationUrl] = useState<string | null>(null);
  const [balance, setBalance] = useState(initialBalance);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const verifyingRef = useRef(false);

  const amountValue = Number(amount.replace(/[^0-9]/g, '')) || 0;
  const canContinue = amountValue >= 100 && !busy;

  const loadBalance = useCallback(async () => {
    try {
      const response = await apiClient.get('/wallets/me');
      const next = extractWalletBalance(response.data);
      setBalance(next);
      return next;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    void loadBalance();
  }, [loadBalance]);

  const verify = useCallback(
    async (targetReference?: string) => {
      const ref = targetReference || reference;
      if (!ref || verifyingRef.current) return;
      verifyingRef.current = true;
      setBusy(true);
      setStage('verifying');
      setError(null);
      try {
        await apiClient.get(`/payments/verify/${ref}`);
        await loadBalance();
        setStage('success');
      } catch (verifyError: any) {
        setError(
          verifyError?.response?.data?.message ||
            'We have not received the payment yet. Finish the checkout, then try again.'
        );
        setStage('checkout');
      } finally {
        verifyingRef.current = false;
        setBusy(false);
      }
    },
    [reference, loadBalance]
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && stage === 'checkout' && reference) {
        void verify();
      }
    });
    return () => subscription.remove();
  }, [stage, reference, verify]);

  const startTopUp = async () => {
    if (!canContinue) return;
    setBusy(true);
    setError(null);
    try {
      const response = await apiClient.post('/payments/initialize', {
        purpose: 'wallet_topup',
        provider: 'paystack',
        amount: amountValue,
      });
      const data = response.data?.data;
      if (!data?.reference) throw new Error('The payment provider did not return a reference.');
      setReference(data.reference);
      setAuthorizationUrl(data.authorizationUrl || null);

      if (data.authorizationUrl) {
        setStage('checkout');
        const supported = await Linking.canOpenURL(data.authorizationUrl).catch(() => false);
        if (!supported) {
          setError('Open this checkout link from your browser to finish the top-up.');
        } else {
          await Linking.openURL(data.authorizationUrl);
        }
      } else {
        // Local/demo backend mode has no Paystack secret configured. The
        // backend still verifies the stored transaction amount, so complete
        // the top-up immediately through the same verification endpoint.
        await verify(data.reference);
      }
    } catch (startError: any) {
      setError(startError?.response?.data?.message || startError?.message || errorText(startError));
    } finally {
      setBusy(false);
    }
  };

  const openCheckoutAgain = async () => {
    if (!authorizationUrl) {
      await verify();
      return;
    }
    const supported = await Linking.canOpenURL(authorizationUrl).catch(() => false);
    if (supported) {
      await Linking.openURL(authorizationUrl);
    } else {
      setError('This checkout link cannot be opened on your device.');
    }
  };

  if (stage === 'success') {
    return (
      <View style={styles.screen}>
        <DetailHeader title="Top up" onBack={() => navigation.goBack()} />
        <ScrollView
          contentContainerStyle={[styles.successContent, { paddingBottom: Math.max(insets.bottom, 20) + 30 }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.successIcon}>
            <Icon name="check" size={36} color={colors.ink} />
          </View>
          <Text style={[typography.title, { textAlign: 'center', marginTop: 20 }]}>Wallet topped up</Text>
          <Text style={styles.successBody}>
            {money(amountValue)} was added to your SwiftHaul wallet. You can use it for your next
            dispatch right away.
          </Text>
          <View style={styles.successBalance}>
            <Text style={styles.successBalanceLabel}>New balance</Text>
            <Text style={styles.successBalanceValue}>{money(balance)}</Text>
          </View>
          <Button
            title="Back to wallet"
            onPress={() => navigation.goBack()}
            style={{ marginTop: 26 }}
          />
          <Button
            title="Send a package"
            variant="secondary"
            onPress={() => navigation.navigate('BookDispatch')}
            style={{ marginTop: 10 }}
          />
        </ScrollView>
      </View>
    );
  }

  if (stage === 'checkout' || stage === 'verifying') {
    return (
      <View style={styles.screen}>
        <DetailHeader title="Complete top-up" onBack={() => navigation.goBack()} />
        <ScrollView
          contentContainerStyle={[styles.checkoutContent, { paddingBottom: Math.max(insets.bottom, 20) + 30 }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.checkoutIcon}>
            {stage === 'verifying' ? (
              <ActivityIndicator color={colors.ink} />
            ) : (
              <Icon name="wallet" size={30} color={colors.ink} />
            )}
          </View>
          <Text style={[typography.title, { textAlign: 'center', marginTop: 18 }]}>
            {stage === 'verifying' ? 'Confirming payment' : 'Finish in your browser'}
          </Text>
          <Text style={styles.checkoutBody}>
            {stage === 'verifying'
              ? 'We are checking with Paystack. This usually takes a few seconds.'
              : 'Complete the payment in the Paystack checkout, then return to SwiftHaul. We will verify it automatically.'}
          </Text>

          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Top-up amount</Text>
              <Text style={styles.summaryValue}>{money(amountValue)}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Reference</Text>
              <Text style={styles.summaryReference} numberOfLines={1}>
                {reference || '—'}
              </Text>
            </View>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {stage === 'checkout' ? (
            <>
              <Button
                title="I've completed payment"
                loading={busy}
                onPress={() => void verify()}
                style={{ marginTop: 22 }}
              />
              <Button
                title="Open checkout again"
                variant="secondary"
                onPress={() => void openCheckoutAgain()}
                style={{ marginTop: 10 }}
              />
            </>
          ) : null}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <DetailHeader title="Top up wallet" subtitle="Add money with Paystack" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.formContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>Current balance</Text>
            <Text style={styles.balanceValue}>{money(balance)}</Text>
            <View style={styles.balanceNote}>
              <View style={styles.balanceDot} />
              <Text style={styles.balanceNoteText}>SwiftHaul wallet · NGN</Text>
            </View>
          </View>

          <Text style={[typography.h3, { marginTop: 24, marginBottom: 4 }]}>How much are you adding?</Text>
          <Text style={styles.sectionHint}>Top up any amount from {money(100)}.</Text>

          <View style={styles.amountRow}>
            <Text style={styles.currency}>₦</Text>
            <TextInput
              value={amount}
              onChangeText={(value) => setAmount(value.replace(/[^0-9]/g, '').slice(0, 7))}
              keyboardType="number-pad"
              style={styles.amountInput}
              placeholder="0"
              placeholderTextColor={colors.gray300}
              maxLength={7}
            />
          </View>

          <View style={styles.presetRow}>
            {PRESETS.map((preset) => {
              const active = amountValue === preset;
              return (
                <Pressable
                  key={preset}
                  onPress={() => setAmount(String(preset))}
                  style={[styles.presetChip, active && styles.presetChipActive]}
                >
                  <Text style={[styles.presetText, active && styles.presetTextActive]}>
                    {preset >= 1000 ? `₦${preset / 1000}k` : money(preset)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.infoCard}>
            <View style={styles.infoIcon}>
              <Icon name="card" size={18} color={colors.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoTitle}>Secure Paystack checkout</Text>
              <Text style={styles.infoBody}>
                Pay with your card, bank transfer or USSD. Your wallet is credited as soon as the
                payment is verified.
              </Text>
            </View>
          </View>

          <View style={styles.feeCard}>
            <View style={styles.feeRow}>
              <Text style={styles.feeLabel}>Top-up amount</Text>
              <Text style={styles.feeValue}>{money(amountValue)}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.feeRow}>
              <Text style={[styles.feeLabel, { fontWeight: '700', color: colors.ink }]}>You pay</Text>
              <Text style={[styles.feeValue, { color: colors.greenDark }]}>{money(amountValue)}</Text>
            </View>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <View style={{ height: 130 }} />
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
          <Button
            title={amountValue >= 100 ? `Top up ${money(amountValue)}` : 'Enter an amount'}
            loading={busy}
            disabled={!canContinue}
            onPress={() => void startTopUp()}
          />
          <Text style={styles.footerNote}>Powered by Paystack · Instant wallet credit</Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.white,
  },
  formContent: {
    padding: 20,
    paddingBottom: 40,
  },
  balanceCard: {
    backgroundColor: colors.ink,
    borderRadius: radius.xl,
    padding: 20,
  },
  balanceLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray400,
  },
  balanceValue: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -1.2,
    marginTop: 6,
  },
  balanceNote: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  balanceDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.green,
    marginRight: 6,
  },
  balanceNoteText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.gray400,
  },
  sectionHint: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
    marginBottom: 18,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: colors.gray200,
    paddingBottom: 10,
  },
  currency: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.gray400,
    marginRight: 8,
    letterSpacing: -1,
  },
  amountInput: {
    flex: 1,
    fontSize: 46,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -2,
    padding: 0,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 18,
  },
  presetChip: {
    borderWidth: 1.5,
    borderColor: colors.gray200,
    borderRadius: radius.full,
    paddingHorizontal: 16,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginBottom: 8,
  },
  presetChipActive: {
    borderColor: colors.green,
    backgroundColor: colors.greenSoft,
  },
  presetText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gray600,
  },
  presetTextActive: {
    color: colors.ink,
    fontWeight: '800',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: radius.lg,
    padding: 14,
    marginTop: 18,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  infoBody: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray600,
    lineHeight: 16,
    marginTop: 2,
  },
  feeCard: {
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: radius.lg,
    padding: 16,
    marginTop: 18,
  },
  feeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  feeLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
  },
  feeValue: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  summaryDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.gray200,
    marginVertical: 12,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.red,
    marginTop: 14,
    lineHeight: 17,
  },
  footer: {
    backgroundColor: colors.white,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray200,
  },
  footerNote: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray500,
    textAlign: 'center',
    marginTop: 8,
  },
  checkoutContent: {
    paddingHorizontal: 24,
    paddingTop: 30,
  },
  checkoutIcon: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: colors.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  checkoutBody: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.gray500,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 10,
  },
  summaryCard: {
    backgroundColor: colors.gray100,
    borderRadius: radius.lg,
    padding: 16,
    marginTop: 24,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray500,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
  },
  summaryReference: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: colors.ink,
    textAlign: 'right',
    marginLeft: 16,
  },
  successContent: {
    paddingHorizontal: 24,
    paddingTop: 36,
  },
  successIcon: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  successBody: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.gray500,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
  },
  successBalance: {
    backgroundColor: colors.ink,
    borderRadius: radius.xl,
    padding: 20,
    marginTop: 24,
  },
  successBalanceLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray400,
  },
  successBalanceValue: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -1.2,
    marginTop: 6,
  },
});
