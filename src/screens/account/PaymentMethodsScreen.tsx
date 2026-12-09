import React, { useCallback, useState } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiClient } from '../../api/client';
import { colors, radius, shadows, typography } from '../../theme';
import { Icon } from '../../components/Icon';
import { DetailHeader } from '../../components/ui';
import { money } from '../../utils/delivery';
import {
  AccountMessage,
  accountStyles,
  ChoiceCard,
  errorMessage,
  ScreenLoader,
  SectionHeading,
} from './shared';

type PaymentData = {
  defaultPaymentMethod: 'wallet' | 'cod';
  wallet: { balance: number; currency: string; is_frozen: boolean };
  methods: Array<{ id: string; label: string; description: string; available: boolean }>;
};

export function PaymentMethodsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<PaymentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await apiClient.get('/account/payment-methods');
      setData(response.data?.data ?? null);
      setError(null);
    } catch (loadError: any) {
      setError(errorMessage(loadError, 'We could not load your payment methods.'));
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

  const chooseMethod = async (methodId: 'wallet' | 'cod') => {
    if (!data || data.defaultPaymentMethod === methodId || savingId) return;
    setSavingId(methodId);
    setError(null);
    setSuccess(null);
    try {
      const response = await apiClient.patch('/account/payment-methods', {
        defaultPaymentMethod: methodId,
      });
      setData(response.data?.data ?? { ...data, defaultPaymentMethod: methodId });
      setSuccess(
        methodId === 'wallet'
          ? 'Your wallet is now the default payment method.'
          : 'Cash on delivery is now the default payment method.'
      );
    } catch (saveError: any) {
      setError(errorMessage(saveError, 'We could not update your payment preference.'));
    } finally {
      setSavingId(null);
    }
  };

  const balance = data?.wallet?.balance ?? 0;

  return (
    <View style={accountStyles.screen}>
      <DetailHeader
        title="Payment methods"
        subtitle="Wallet and delivery payments"
        onBack={() => navigation.goBack()}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[accountStyles.content, { paddingBottom: Math.max(insets.bottom, 20) + 30 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.ink}
            colors={[colors.ink]}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
          />
        }
      >
        {loading ? (
          <ScreenLoader label="Loading payment options…" />
        ) : (
          <>
            <View style={styles.walletCard}>
              <View style={styles.walletTop}>
                <View>
                  <Text style={styles.walletLabel}>SwiftHaul wallet</Text>
                  <Text style={styles.walletBalance}>{money(balance)}</Text>
                </View>
                <View style={styles.walletIcon}>
                  <Icon name="wallet" size={22} color={colors.ink} />
                </View>
              </View>
              <View style={styles.walletBottom}>
                <Text style={styles.walletHint}>
                  {data?.wallet?.is_frozen
                    ? 'Your wallet is temporarily frozen. Contact support.'
                    : 'Top up with card or bank transfer. Deliveries can be paid instantly from this balance.'}
                </Text>
                <Pressable
                  onPress={() => navigation.navigate('WalletTopUp', { balance })}
                  style={({ pressed }) => [styles.topUpButton, pressed && { opacity: 0.85 }]}
                >
                  <Text style={styles.topUpText}>Top up</Text>
                  <Icon name="arrowRight" size={15} color={colors.ink} />
                </Pressable>
              </View>
            </View>

            <AccountMessage message={error} style={{ marginTop: 18 }} />
            <AccountMessage message={success} tone="success" style={{ marginTop: error ? 0 : 18 }} />

            <SectionHeading
              title="Default payment method"
              hint="Used automatically when you book a delivery."
              style={{ marginTop: 24 }}
            />

            <ChoiceCard
              icon="wallet"
              title="SwiftHaul wallet"
              subtitle={
                balance > 0
                  ? `${money(balance)} available · charged instantly`
                  : 'Add money to pay for deliveries instantly'
              }
              active={data?.defaultPaymentMethod === 'wallet'}
              badge={data?.defaultPaymentMethod === 'wallet' ? 'Default' : undefined}
              onPress={() => void chooseMethod('wallet')}
            />
            {savingId === 'wallet' ? <ActivityIndicator color={colors.ink} style={{ marginBottom: 10 }} /> : null}

            <ChoiceCard
              icon="card"
              title="Cash on delivery"
              subtitle="Pay the rider in cash when your package arrives"
              active={data?.defaultPaymentMethod === 'cod'}
              badge={data?.defaultPaymentMethod === 'cod' ? 'Default' : undefined}
              onPress={() => void chooseMethod('cod')}
            />
            {savingId === 'cod' ? <ActivityIndicator color={colors.ink} style={{ marginBottom: 10 }} /> : null}

            <SectionHeading
              title="Funding"
              hint="Card and bank transfer top up your wallet through Paystack."
              style={{ marginTop: 16 }}
            />
            <Pressable
              onPress={() => navigation.navigate('WalletTopUp', { balance })}
              style={({ pressed }) => [styles.fundingCard, pressed && { opacity: 0.75 }]}
            >
              <View style={styles.fundingIcon}>
                <Icon name="card" size={20} color={colors.ink} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fundingTitle}>Card, USSD or bank transfer</Text>
                <Text style={styles.fundingBody}>Securely powered by Paystack · instant wallet credit</Text>
              </View>
              <Icon name="chevronRight" size={18} color={colors.gray400} />
            </Pressable>

            <View style={styles.note}>
              <Icon name="settings" size={16} color={colors.gray500} />
              <Text style={styles.noteText}>
                SwiftHaul never stores your card details. Paystack handles every card payment securely.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  walletCard: {
    backgroundColor: colors.ink,
    borderRadius: radius.xl,
    padding: 20,
    ...shadows.card,
  },
  walletTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  walletLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray400,
  },
  walletBalance: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -1.2,
    marginTop: 6,
  },
  walletIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 18,
  },
  walletHint: {
    flex: 1,
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray400,
    lineHeight: 15,
    paddingRight: 12,
  },
  topUpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.green,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    height: 38,
  },
  topUpText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.ink,
    marginRight: 6,
  },
  fundingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: radius.lg,
    padding: 14,
  },
  fundingIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  fundingTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  fundingBody: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.gray500,
    marginTop: 2,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 20,
    paddingHorizontal: 4,
  },
  noteText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '500',
    color: colors.gray500,
    lineHeight: 15,
    marginLeft: 8,
  },
});
