import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { CustomerTabParamList, RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../auth/AuthContext';
import { getMargin } from '../../utils/storage';
import {
  getNotificationPreference,
  enableNotifications,
  disableNotifications,
} from '../../services/notifications';
import { COLORS } from '../../theme';

type Props = BottomTabScreenProps<CustomerTabParamList, 'CustomerSettings'>;

export function CustomerSettingsScreen({ navigation }: Props) {
  const { session, logout } = useAuth();
  const rootNavigation = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
  const [margin, setMargin] = useState(() => getMargin(session?.customerId));
  const [notificationsEnabled, setNotificationsEnabled] = useState(() =>
    getNotificationPreference()
  );

  useEffect(() => {
    setMargin(getMargin(session?.customerId));
    const interval = setInterval(() => {
      setMargin(getMargin(session?.customerId));
    }, 1000);
    return () => clearInterval(interval);
  }, [session?.customerId]);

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
    logout();
  };

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{session?.customerName?.charAt(0) || 'C'}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{session?.customerName || 'Customer'}</Text>
            <Text style={styles.profileId}>{session?.customerId || 'CUST001'}</Text>
          </View>
        </View>

        <View style={styles.walletCard}>
          <View style={styles.walletHeader}>
            <Text style={styles.walletIcon}>👛</Text>
            <Text style={styles.walletTitle}>OORUNII Wallet</Text>
          </View>
          <Text style={styles.walletBalanceLabel}>Available Balance</Text>
          <Text style={styles.walletBalanceAmount}>₹{margin.toFixed(2)}</Text>
          <View style={styles.walletActions}>
            <Pressable
              style={({ pressed }) => [styles.walletBtn, styles.walletAdd, pressed && styles.pressed]}
              onPress={() => rootNavigation?.navigate('AddMoney')}
            >
              <Text style={styles.walletBtnText}>＋ Add Money</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.walletBtn, styles.walletWithdraw, pressed && styles.pressed]}
              onPress={() => Alert.alert('Withdraw coming soon!')}
            >
              <Text style={[styles.walletBtnText, styles.walletWithdrawText]}>↓ Withdraw</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <View style={styles.card}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleInfo}>
                <Text style={styles.toggleIcon}>🔔</Text>
                <View>
                  <Text style={styles.toggleLabel}>Push Notifications</Text>
                  <Text style={styles.toggleDesc}>Order & payment updates</Text>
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
              onPress={() => Alert.alert('Edit Profile coming soon!')}
            >
              <Text style={styles.menuIcon}>✏️</Text>
              <Text style={styles.menuLabel}>Edit Profile</Text>
              <Text style={styles.menuArrow}>›</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
              onPress={() => navigation.navigate('CustomerOrders')}
            >
              <Text style={styles.menuIcon}>📋</Text>
              <Text style={styles.menuLabel}>My Orders</Text>
              <Text style={styles.menuArrow}>›</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
              onPress={() => navigation.navigate('CustomerHistory')}
            >
              <Text style={styles.menuIcon}>💳</Text>
              <Text style={styles.menuLabel}>Transaction History</Text>
              <Text style={styles.menuArrow}>›</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
              onPress={() => Alert.alert('Help & Support coming soon!')}
            >
              <Text style={styles.menuIcon}>❓</Text>
              <Text style={styles.menuLabel}>Help &amp; Support</Text>
              <Text style={styles.menuArrow}>›</Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.logoutBtn, pressed && styles.pressed]}
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>Logout</Text>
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
  scroll: {
    padding: 16,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  profileId: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  walletCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  walletTitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  walletBalanceLabel: {
    color: COLORS.textFaint,
    fontSize: 12,
    marginTop: 12,
  },
  walletBalanceAmount: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '800',
    marginTop: 2,
  },
  walletActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  walletBtn: {
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  walletAdd: {
    backgroundColor: COLORS.primary,
  },
  walletWithdraw: {
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  walletBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  walletWithdrawText: {
    color: COLORS.text,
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
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuIcon: {
    fontSize: 16,
    marginRight: 12,
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '600',
  },
  menuArrow: {
    fontSize: 18,
    color: COLORS.textFaint,
  },
  logoutBtn: {
    backgroundColor: COLORS.danger,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 15,
    marginTop: 4,
  },
  logoutText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
