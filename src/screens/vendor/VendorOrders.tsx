import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../auth/AuthContext';
import { getOrders, updateOrderStatus } from '../../utils/storage';
import type { Order, PaymentStatus } from '../../types/payment';
import { COLORS } from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'VendorOrders'>;

type Filter = 'all' | 'notpaid' | 'paid' | 'failed';

const statusLabel: Record<string, string> = {
  PENDING: 'Not Paid',
  CUSTOMER_SUBMITTED: 'Not Paid',
  PAID: 'Paid',
  FAILED: 'Failed',
  EXPIRED: 'Expired',
  COD_PLACED: 'COD · Not Paid',
  CANCELLED: 'Cancelled',
};

const statusColor: Record<string, string> = {
  PENDING: COLORS.warning,
  CUSTOMER_SUBMITTED: COLORS.info,
  PAID: COLORS.success,
  FAILED: COLORS.danger,
  EXPIRED: COLORS.expired,
  COD_PLACED: COLORS.cod,
  CANCELLED: COLORS.cancelled,
};

const isUnpaid = (s: PaymentStatus) =>
  s === 'PENDING' || s === 'CUSTOMER_SUBMITTED' || s === 'COD_PLACED';
const isFailed = (s: PaymentStatus) =>
  s === 'FAILED' || s === 'EXPIRED' || s === 'CANCELLED';

export function VendorOrdersScreen({ navigation }: Props) {
  const { session } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    const fetchOrders = () => {
      const all = Object.values(getOrders());
      const vendorOrders = all.filter((o) => o.vendorId === session?.vendorId);
      setOrders(vendorOrders.sort((a, b) => b.createdAt - a.createdAt));
      setLoading(false);
    };
    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, [session?.vendorId]);

  const filteredOrders = orders.filter((o) => {
    if (filter === 'all') return true;
    if (filter === 'notpaid') return isUnpaid(o.paymentStatus);
    if (filter === 'paid') return o.paymentStatus === 'PAID';
    if (filter === 'failed') return isFailed(o.paymentStatus);
    return true;
  });

  const handleMarkPaid = (orderId: string) => {
    Alert.alert('Mark as Paid', 'Confirm this order has been paid?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Mark Paid',
        style: 'destructive',
        onPress: () => {
          updateOrderStatus(orderId, 'PAID');
          setOrders((prev) =>
            prev.map((o) =>
              o.orderId === orderId ? { ...o, paymentStatus: 'PAID' as PaymentStatus } : o
            )
          );
        },
      },
    ]);
  };

  const handleMarkFailed = (orderId: string) => {
    updateOrderStatus(orderId, 'FAILED');
    setOrders((prev) =>
      prev.map((o) =>
        o.orderId === orderId ? { ...o, paymentStatus: 'FAILED' as PaymentStatus } : o
      )
    );
  };

  const pendingCount = orders.filter((o) => isUnpaid(o.paymentStatus)).length;
  const paidCount = orders.filter((o) => o.paymentStatus === 'PAID').length;
  const failedCount = orders.filter((o) => isFailed(o.paymentStatus)).length;

  const filters: [Filter, string, number][] = [
    ['all', 'All', orders.length],
    ['notpaid', 'Not Paid', pendingCount],
    ['paid', 'Paid', paidCount],
    ['failed', 'Failed', failedCount],
  ];

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Orders</Text>
          <Text style={styles.headerSub}>{orders.length} total orders</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.filters}>
          {filters.map(([key, label, count]) => (
            <Pressable
              key={key}
              style={[styles.filterBtn, filter === key && styles.filterBtnActive]}
              onPress={() => setFilter(key)}
            >
              <Text style={[styles.filterText, filter === key && styles.filterTextActive]}>
                {label} ({count})
              </Text>
            </Pressable>
          ))}
        </View>

        {loading ? (
          <Text style={styles.placeholder}>Loading orders...</Text>
        ) : filteredOrders.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyText}>No orders found</Text>
          </View>
        ) : (
          filteredOrders.map((order) => {
            const color = statusColor[order.paymentStatus] || COLORS.warning;
            const label = statusLabel[order.paymentStatus] || order.paymentStatus;
            return (
              <View key={order.orderId} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.orderId}>#{order.orderId.slice(-8)}</Text>
                  <View style={[styles.statusPill, { borderColor: color }]}>
                    <Text style={[styles.statusText, { color }]}>{label}</Text>
                  </View>
                </View>

                <View style={styles.cardMain}>
                  <Text style={styles.amount}>₹{order.amount.toFixed(2)}</Text>
                  <Text style={styles.customer}>
                    {order.customerName || order.customerId || 'Customer'}
                  </Text>
                </View>

                <View style={styles.cardMeta}>
                  <Text style={styles.metaText}>
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                  <Text style={styles.metaText}>
                    {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'UPI'}
                  </Text>
                </View>

                {order.paymentStatus === 'PENDING' && (
                  <View style={styles.actions}>
                    <Pressable
                      style={({ pressed }) => [styles.paidBtn, pressed && styles.pressed]}
                      onPress={() => handleMarkPaid(order.orderId)}
                    >
                      <Text style={styles.paidBtnText}>✓ Mark Paid</Text>
                    </Pressable>
                    <Pressable
                      style={({ pressed }) => [styles.failedBtn, pressed && styles.pressed]}
                      onPress={() => handleMarkFailed(order.orderId)}
                    >
                      <Text style={styles.failedBtnText}>✕ Mark Failed</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })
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
    backgroundColor: COLORS.card,
    paddingTop: 54,
    paddingBottom: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 40,
    alignItems: 'center',
  },
  backText: {
    color: COLORS.text,
    fontSize: 30,
    lineHeight: 32,
    marginTop: -4,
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
  filters: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterBtn: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    paddingVertical: 9,
    backgroundColor: COLORS.card,
  },
  filterBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}12`,
  },
  filterText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  filterTextActive: {
    color: COLORS.primary,
  },
  placeholder: {
    textAlign: 'center',
    color: COLORS.textFaint,
    paddingVertical: 32,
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
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderId: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textFaint,
  },
  statusPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cardMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  amount: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  customer: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  cardMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.textFaint,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  paidBtn: {
    flex: 1,
    backgroundColor: COLORS.success,
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 12,
  },
  paidBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  failedBtn: {
    flex: 1,
    backgroundColor: `${COLORS.danger}15`,
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 12,
  },
  failedBtnText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
