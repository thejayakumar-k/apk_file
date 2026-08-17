import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';
import { useAuth } from '../auth/AuthContext';
import { HomeScreen } from '../screens/Home';
import { LoginScreen } from '../screens/Login';
import { CustomerTabs } from './CustomerTabs';
import { VendorTabs } from './VendorTabs';
import { CustomerAddMoneyScreen } from '../screens/customer/CustomerAddMoney';
import { PaymentVerificationScreen } from '../screens/customer/PaymentVerification';
import { PayScreen } from '../screens/Pay';
import { VendorOrdersScreen } from '../screens/vendor/VendorOrders';
import { COLORS } from '../theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const { session } = useAuth();

  return (
    <Stack.Navigator
      key={session === null ? 'logged-out' : session.role}
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.card },
        headerTintColor: COLORS.text,
        contentStyle: { backgroundColor: COLORS.bg },
      }}
    >
      {session === null ? (
        <>
          <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        </>
      ) : session.role === 'customer' ? (
        <>
          <Stack.Screen name="CustomerTabs" component={CustomerTabs} options={{ headerShown: false }} />
          <Stack.Screen name="AddMoney" component={CustomerAddMoneyScreen} options={{ headerShown: false }} />
          <Stack.Screen
            name="PaymentVerification"
            component={PaymentVerificationScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen name="Pay" component={PayScreen} options={{ headerShown: false }} />
        </>
      ) : (
        <>
          <Stack.Screen name="VendorTabs" component={VendorTabs} options={{ headerShown: false }} />
          <Stack.Screen
            name="VendorOrders"
            component={VendorOrdersScreen}
            options={{ title: 'Orders', headerBackTitle: 'Back' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
