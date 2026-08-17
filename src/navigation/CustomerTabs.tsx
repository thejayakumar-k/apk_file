import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { CustomerTabParamList } from './types';
import { CustomerHomeScreen } from '../screens/customer/CustomerHome';
import { CustomerCartScreen } from '../screens/customer/CustomerCart';
import { CustomerOrdersScreen } from '../screens/customer/CustomerOrders';
import { CustomerHistoryScreen } from '../screens/customer/CustomerHistory';
import { CustomerSettingsScreen } from '../screens/customer/CustomerSettings';
import { getCartCount, subscribeCart } from '../utils/storage';
import { COLORS } from '../theme';

const Tab = createBottomTabNavigator<CustomerTabParamList>();

const icons: Record<keyof CustomerTabParamList, string> = {
  CustomerHome: '🏠',
  CustomerCart: '🛒',
  CustomerOrders: '📋',
  CustomerHistory: '💳',
  CustomerSettings: '⚙️',
};

export function CustomerTabs() {
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const update = () => setCartCount(getCartCount());
    update();
    const unsubscribe = subscribeCart(update);
    const interval = setInterval(update, 1000);
    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textFaint,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ color }) => (
          <Text style={[styles.icon, { color }]}>{icons[route.name]}</Text>
        ),
      })}
    >
      <Tab.Screen name="CustomerHome" component={CustomerHomeScreen} options={{ title: 'Home' }} />
      <Tab.Screen
        name="CustomerCart"
        component={CustomerCartScreen}
        options={{
          title: 'Cart',
          tabBarBadge: cartCount > 0 ? cartCount : undefined,
          tabBarBadgeStyle: styles.badge,
        }}
      />
      <Tab.Screen name="CustomerOrders" component={CustomerOrdersScreen} options={{ title: 'Orders' }} />
      <Tab.Screen name="CustomerHistory" component={CustomerHistoryScreen} options={{ title: 'History' }} />
      <Tab.Screen name="CustomerSettings" component={CustomerSettingsScreen} options={{ title: 'Settings' }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#ffffff',
    borderTopColor: COLORS.border,
    borderTopWidth: 1,
    height: 62,
    paddingBottom: 6,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  icon: {
    fontSize: 20,
  },
  badge: {
    backgroundColor: COLORS.primary,
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
});
