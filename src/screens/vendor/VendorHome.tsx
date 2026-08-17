import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList, VendorTabParamList } from '../../navigation/types';
import { useAuth } from '../../auth/AuthContext';
import { getOrders } from '../../utils/storage';
import type { Order } from '../../types/payment';
import { formatShortDate } from '../../utils/upi';
import { COLORS } from '../../theme';

type Props = BottomTabScreenProps<VendorTabParamList, 'VendorHome'>;

export function VendorHomeScreen({ navigation }: Props) {
  const { session, logout } = useAuth();
  const rootNavigation = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    const load = () => {
      const all = Object.values(getOrders()).filter((o) => o.vendorId === session?.vendorId);
      setOrders(all.sort((a, b) => b.createdAt - a.createdAt));
    };
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, [session?.vendorId]);

  const paidOrders = orders.filter((o) => o.paymentStatus === 'PAID');
  const revenue = paidOrders.reduce((sum, o) => sum + o.amount, 0);
  const pendingCount = orders.filter(
    (o) => o.paymentStatus === 'PENDING' || o.paymentStatus === 'CUSTOMER_SUBMITTED'
  ).length;
  const recent = paidOrders.slice(0, 3);

  const handleLogout = () => {
    logout();
  };

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarIcon}>🏪</Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.headerName}>{session?.vendorName || 'Vendor'}</Text>
            <Text style={styles.headerId}>ID: {session?.vendorId || '—'}</Text>
          </View>
        </View>
        <Pressable style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>⏻</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <Text style={styles.heroLabel}>Total Revenue</Text>
            <Text style={styles.heroBadge}>{paidOrders.length} payments</Text>
          </View>
          <Text style={styles.heroAmount}>₹{revenue.toFixed(2)}</Text>
          <Text style={styles.heroSub}>Earnings from verified payments</Text>
        </View>

        <View style={styles.stats}>
          <Pressable
            style={({ pressed }) => [styles.stat, pressed && styles.pressed]}
            onPress={() => rootNavigation?.navigate('VendorOrders')}
          >
            <View style={[styles.statIcon, styles.statOrders]}>
              <Text style={styles.statIconText}>📋</Text>
            </View>
            <View style={styles.statBody}>
              <Text style={styles.statValue}>{orders.length}</Text>
              <Text style={styles.statLabel}>Total Orders</Text>
            </View>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.stat, pressed && styles.pressed]}
            onPress={() => rootNavigation?.navigate('VendorOrders')}
          >
            <View style={[styles.statIcon, styles.statPending]}>
              <Text style={styles.statIconText}>⏱</Text>
            </View>
            <View style={styles.statBody}>
              <Text style={styles.statValue}>{pendingCount}</Text>
              <Text style={styles.statLabel}>Awaiting Action</Text>
            </View>
          </Pressable>
        </View>

        {pendingCount > 0 && (
          <Pressable
            style={({ pressed }) => [styles.pendingBanner, pressed && styles.pressed]}
            onPress={() => rootNavigation?.navigate('VendorOrders')}
          >
            <Text style={styles.pendingText}>
              {pendingCount} payment{pendingCount > 1 ? 's' : ''} awaiting verification
            </Text>
            <Text style={styles.pendingArrow}>→</Text>
          </Pressable>
        )}

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Recent Payments</Text>
          <Pressable onPress={() => navigation.navigate('VendorPayments')}>
            <Text style={styles.viewAll}>View All</Text>
          </Pressable>
        </View>

        {recent.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>💳</Text>
            <Text style={styles.emptyText}>No payments received yet</Text>
          </View>
        ) : (
          recent.map((order) => (
            <View key={order.orderId} style={styles.payment}>
              <View style={styles.paymentIcon}>
                <Text style={styles.paymentIconText}>✓</Text>
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.paymentCustomer}>
                  {order.customerName || order.customerId || 'Customer'}
                </Text>
                <Text style={styles.paymentDate}>{formatShortDate(order.createdAt)}</Text>
              </View>
              <Text style={styles.paymentAmount}>+₹{order.amount.toFixed(2)}</Text>
            </View>
          ))
        )}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    paddingTop: 54,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarIcon: {
    fontSize: 20,
  },
  headerInfo: {},
  headerName: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
  },
  headerId: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logoutText: {
    color: COLORS.text,
    fontSize: 18,
  },
  scroll: {
    padding: 16,
  },
  hero: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  heroBadge: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: COLORS.bg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroAmount: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '800',
    marginTop: 8,
  },
  heroSub: {
    color: COLORS.textFaint,
    fontSize: 12,
    marginTop: 4,
  },
  stats: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  stat: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  statOrders: {
    backgroundColor: `${COLORS.info}22`,
  },
  statPending: {
    backgroundColor: `${COLORS.warning}22`,
  },
  statIconText: {
    fontSize: 18,
  },
  statBody: {},
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: `${COLORS.warning}18`,
    borderWidth: 1,
    borderColor: `${COLORS.warning}55`,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  pendingText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.warning,
  },
  pendingArrow: {
    fontSize: 16,
    color: COLORS.warning,
  },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  viewAll: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  empty: {
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingVertical: 32,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  payment: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  paymentIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: `${COLORS.success}22`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  paymentIconText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.success,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentCustomer: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  paymentDate: {
    fontSize: 11,
    color: COLORS.textFaint,
    marginTop: 2,
  },
  paymentAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.success,
  },
  pressed: {
    opacity: 0.85,
  },
});
