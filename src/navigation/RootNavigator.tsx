import React, { useEffect } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../store/useAuthStore';
import { colors } from '../theme';
import { Icon, IconName } from '../components/Icon';
import {
  ActivityScreen,
  BookDispatchScreen,
  CustomerAccountScreen,
  CustomerHomeScreen,
  LiveTrackScreen,
  WalletScreen,
} from '../screens/customer/CustomerScreens';
import {
  ActiveDeliveryScreen,
  EarningsScreen,
  JobsScreen,
  ProofOfDeliveryScreen,
  RiderAccountScreen,
  RiderDashboardScreen,
} from '../screens/rider/RiderScreens';
import { AuthLoginScreen } from '../screens/auth/AuthLoginScreen';
import { AuthRoleSelectScreen } from '../screens/auth/AuthRoleSelectScreen';
import { AuthRegisterScreen } from '../screens/auth/AuthRegisterScreen';
import { ForgotPasswordScreen, ResetPasswordScreen } from '../screens/auth/PasswordResetScreens';
import { NotificationsScreen } from '../screens/common/NotificationsScreen';
import { ChatScreen } from '../screens/common/ChatScreen';
import { WalletTopUpScreen } from '../screens/customer/WalletTopUpScreen';
import { ChangePasswordScreen, PersonalInfoScreen } from '../screens/account/PersonalInfoScreen';
import { AddressFormScreen, SavedAddressesScreen } from '../screens/account/AddressScreens';
import { PaymentMethodsScreen } from '../screens/account/PaymentMethodsScreen';
import { HelpSupportScreen, SupportTicketScreen } from '../screens/account/SupportScreens';
import { LegalScreen } from '../screens/account/LegalScreen';
import { DeleteAccountScreen } from '../screens/account/DeleteAccountScreen';
import {
  RiderBankScreen,
  RiderDocumentsScreen,
  RiderVehicleScreen,
} from '../screens/account/RiderAccountScreens';
import { googleAuthErrorMessage, parseGoogleRedirect } from '../utils/googleAuth';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TabIcon({ name, focused }: { name: IconName; focused: boolean }) {
  return (
    <View style={[styles.tabIconWrap, focused && styles.tabIconWrapActive]}>
      <Icon name={name} size={20} color={focused ? colors.ink : colors.gray500} />
    </View>
  );
}

function useTabOptions() {
  const insets = useSafeAreaInsets();
  return {
    headerShown: false,
    tabBarShowLabel: true,
    tabBarHideOnKeyboard: true,
    tabBarActiveTintColor: colors.ink,
    tabBarInactiveTintColor: colors.gray500,
    tabBarLabelStyle: styles.tabLabel,
    tabBarStyle: {
      height: 62 + insets.bottom,
      paddingTop: 8,
      paddingBottom: Math.max(insets.bottom, 8),
      backgroundColor: colors.white,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.gray200,
      elevation: 12,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -6 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
  } as const;
}

function CustomerTabs() {
  const options = useTabOptions();
  return (
    <Tab.Navigator screenOptions={options}>
      <Tab.Screen
        name="HomeTab"
        component={CustomerHomeScreen}
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="ActivityTab"
        component={ActivityScreen}
        options={{
          title: 'Deliveries',
          tabBarIcon: ({ focused }) => <TabIcon name="box" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="WalletTab"
        component={WalletScreen}
        options={{
          title: 'Wallet',
          tabBarIcon: ({ focused }) => <TabIcon name="wallet" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="AccountTab"
        component={CustomerAccountScreen}
        options={{
          title: 'Account',
          tabBarIcon: ({ focused }) => <TabIcon name="user" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
}

function RiderTabs() {
  const options = useTabOptions();
  return (
    <Tab.Navigator screenOptions={options}>
      <Tab.Screen
        name="RiderHomeTab"
        component={RiderDashboardScreen}
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="JobsTab"
        component={JobsScreen}
        options={{
          title: 'Jobs',
          tabBarIcon: ({ focused }) => <TabIcon name="box" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="EarningsTab"
        component={EarningsScreen}
        options={{
          title: 'Earnings',
          tabBarIcon: ({ focused }) => <TabIcon name="wallet" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="RiderAccountTab"
        component={RiderAccountScreen}
        options={{
          title: 'Account',
          tabBarIcon: ({ focused }) => <TabIcon name="user" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const initialize = useAuthStore((s) => s.initialize);
  const completeGoogleAuth = useAuthStore((s) => s.completeGoogleAuth);
  const setGoogleAuthError = useAuthStore((s) => s.setGoogleAuthError);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    let lastCode: string | null = null;

    const handleUrl = (url: string | null) => {
      if (!url) return;
      const redirect = parseGoogleRedirect(url);
      if (!redirect) return;
      if (useAuthStore.getState().user) return;

      if (redirect.code) {
        if (redirect.code === lastCode) return;
        lastCode = redirect.code;
        void completeGoogleAuth(redirect.code);
      } else {
        setGoogleAuthError(googleAuthErrorMessage(redirect.error));
      }
    };

    void Linking.getInitialURL().then(handleUrl).catch(() => undefined);
    const subscription = Linking.addEventListener('url', (event) => handleUrl(event.url));
    return () => subscription.remove();
  }, [completeGoogleAuth, setGoogleAuthError]);

  if (!initialized) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: colors.white },
        }}
      >
        {!user ? (
          <>
            <Stack.Screen name="Login" component={AuthLoginScreen} />
            <Stack.Screen name="RegisterRole" component={AuthRoleSelectScreen} />
            <Stack.Screen name="Register" component={AuthRegisterScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
            <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
          </>
        ) : user.user_type === 'customer' ? (
          <>
            <Stack.Screen name="CustomerTabs" component={CustomerTabs} />
            <Stack.Screen name="BookDispatch" component={BookDispatchScreen} />
            <Stack.Screen name="LiveTrack" component={LiveTrackScreen} />
            <Stack.Screen name="WalletTopUp" component={WalletTopUpScreen} />
            <Stack.Screen name="PersonalInfo" component={PersonalInfoScreen} />
            <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
            <Stack.Screen name="SavedAddresses" component={SavedAddressesScreen} />
            <Stack.Screen name="AddressForm" component={AddressFormScreen} />
            <Stack.Screen name="PaymentMethods" component={PaymentMethodsScreen} />
            <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />
            <Stack.Screen name="SupportTicket" component={SupportTicketScreen} />
            <Stack.Screen name="Legal" component={LegalScreen} />
            <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="Chat" component={ChatScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="RiderTabs" component={RiderTabs} />
            <Stack.Screen name="ActiveDelivery" component={ActiveDeliveryScreen} />
            <Stack.Screen name="ProofOfDelivery" component={ProofOfDeliveryScreen} />
            <Stack.Screen name="PersonalInfo" component={PersonalInfoScreen} />
            <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
            <Stack.Screen name="RiderVehicle" component={RiderVehicleScreen} />
            <Stack.Screen name="RiderDocuments" component={RiderDocumentsScreen} />
            <Stack.Screen name="RiderBank" component={RiderBankScreen} />
            <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />
            <Stack.Screen name="SupportTicket" component={SupportTicketScreen} />
            <Stack.Screen name="Legal" component={LegalScreen} />
            <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="Chat" component={ChatScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  tabIconWrap: {
    width: 46,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconWrapActive: {
    backgroundColor: colors.greenSoft,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
});
