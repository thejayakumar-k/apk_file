import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList, VendorTabParamList } from '../../navigation/types';
import { useAuth } from '../../auth/AuthContext';
import { getOrders } from '../../utils/storage';
import {
  getNotificationPreference,
  enableNotifications,
  disableNotifications,
} from '../../services/notifications';
import { COLORS } from '../../theme';

type Props = BottomTabScreenProps<VendorTabParamList, 'VendorSettings'>;

export function VendorSettingsScreen({ navigation }: Props) {
  const { session, logout } = useAuth();
  const rootNavigation = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
  const [revenue, setRevenue] = useState(0);
  const [notificationsEnabled, setNotificationsEnabled] = useState(() =>
    getNotificationPreference()
  );

  useEffect(() => {
    const paid = Object.values(getOrders()).filter(
      (o) => o.vendorId === session?.vendorId && o.paymentStatus === 'PAID'
    );
    setRevenue(paid.reduce((sum, o) => sum + o.amount, 0));
  }, [session?.vendorId]);

  const handleToggleNotifications = async (value: boolean) => {
    if (value) {
      const token = await enableNotifications();
      if (token) {
        setNotificationsEnabled(true);
      } else {
        Alert.alert(
          'Permission Required',
          'Please enable notification permissions in your device settings to receive alerts.',
          [{ text: 'OK' }]
        );
        setNotificationsEnabled(false);
      }
    } else {
      disableNotifications();
      setNotificationsEnabled(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => logout() },
    ]);
  };

  const showComingSoon = (label: string) => Alert.alert(label, `${label} coming soon!`);

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
        <Text style={styles.headerSub}>Manage your store account</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.profile}>
          <View style={styles.avatar}>
            <Text style={styles.avatarIcon}>🏪</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.name}>{session?.vendorName || 'Demo Vendor'}</Text>
            <Text style={styles.sub}>{session?.vendorId || session?.username || ''}</Text>
          </View>
        </View>

        <View style={styles.wallet}>
          <View style={styles.walletTop}>
            <Text style={styles.walletLabel}>Total Revenue</Text>
            <Text style={styles.walletIcon}>💼</Text>
          </View>
          <Text style={styles.walletAmount}>₹{revenue.toFixed(2)}</Text>
          <Text style={styles.walletSub}>Accumulated from verified payments</Text>
          <Pressable
            style={({ pressed }) => [styles.withdrawBtn, pressed && styles.pressed]}
            onPress={() => showComingSoon('Withdraw')}
          >
            <Text style={styles.withdrawText}>Withdraw</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <View style={styles.card}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleInfo}>
                <Text style={styles.toggleIcon}>🔔</Text>
                <View>
                  <Text style={styles.toggleLabel}>Push Notifications</Text>
                  <Text style={styles.toggleDesc}>Order & payment alerts</Text>
                </View>
              </View>
              <Switch
                value={notificationsEnabled}
                onValueChange={handleToggleNotifications}
                trackColor={{ false: COLORS.border, true: `${COLORS.primary}55` }}
                thumbColor={notificationsEnabled ? COLORS.primary : COLORS.textFaint}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.menu}>
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
              onPress={() => rootNavigation?.navigate('VendorOrders')}
            >
              <Text style={styles.menuIcon}>📋</Text>
              <Text style={styles.menuLabel}>Orders</Text>
              <Text style={styles.menuArrow}>›</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
              onPress={() => navigation.navigate('VendorPayments')}
            >
              <Text style={styles.menuIcon}>💳</Text>
              <Text style={styles.menuLabel}>Transaction History</Text>
              <Text style={styles.menuArrow}>›</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
              onPress={() => showComingSoon('Edit Profile')}
            >
              <Text style={styles.menuIcon}>👤</Text>
              <Text style={styles.menuLabel}>Edit Profile</Text>
              <Text style={styles.menuArrow}>›</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
              onPress={() => showComingSoon('Help & Support')}
            >
              <Text style={styles.menuIcon}>❓</Text>
              <Text style={styles.menuLabel}>Help & Support</Text>
              <Text style={styles.menuArrow}>›</Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.logoutBtn, pressed && styles.pressed]}
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>⏻ Logout</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    backgroundColor: COLORS.card,
    paddingTop: 54,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '700',
  },
  headerSub: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  scroll: {
    padding: 16,
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: `${COLORS.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarIcon: {
    fontSize: 22,
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  sub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  wallet: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  walletTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  walletLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  walletIcon: {
    fontSize: 18,
  },
  walletAmount: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '800',
    marginTop: 8,
  },
  walletSub: {
    color: COLORS.textFaint,
    fontSize: 12,
    marginTop: 4,
  },
  withdrawBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 14,
  },
  withdrawText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  section: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginBottom: 8,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  toggleIcon: {
    fontSize: 18,
    marginRight: 12,
  },
  toggleLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  toggleDesc: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  menu: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuIcon: {
    fontSize: 18,
    width: 28,
  },
  menuLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  menuArrow: {
    fontSize: 20,
    color: COLORS.textFaint,
  },
  logoutBtn: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.danger,
    alignItems: 'center',
    paddingVertical: 14,
  },
  logoutText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
