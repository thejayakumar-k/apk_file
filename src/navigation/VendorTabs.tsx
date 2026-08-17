import { StyleSheet, Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { VendorTabParamList } from './types';
import { VendorHomeScreen } from '../screens/vendor/VendorHome';
import { VendorPaymentsScreen } from '../screens/vendor/VendorPayments';
import { VendorSettingsScreen } from '../screens/vendor/VendorSettings';
import { COLORS } from '../theme';

const Tab = createBottomTabNavigator<VendorTabParamList>();

const icons: Record<keyof VendorTabParamList, string> = {
  VendorHome: '🏠',
  VendorPayments: '💳',
  VendorSettings: '⚙️',
};

export function VendorTabs() {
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
      <Tab.Screen name="VendorHome" component={VendorHomeScreen} options={{ title: 'Home' }} />
      <Tab.Screen name="VendorPayments" component={VendorPaymentsScreen} options={{ title: 'History' }} />
      <Tab.Screen name="VendorSettings" component={VendorSettingsScreen} options={{ title: 'Settings' }} />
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
});
