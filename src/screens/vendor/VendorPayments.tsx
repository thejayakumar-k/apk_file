import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { VendorTabParamList } from '../../navigation/types';
import { useAuth } from '../../auth/AuthContext';
import { getOrders, updateOrderStatus } from '../../utils/storage';
import type { Order, PaymentStatus } from '../../types/payment';
import { COLORS } from '../../theme';

type Props = BottomTabScreenProps<VendorTabParamList, 'VendorPayments'>;

type Filter = 'all' | 'notpaid' | 'paid' | 'failed';

const statusLabel: Record<string, string> = {
  PENDING: 'Not Paid',
  CUSTOMER_SUBMITTED: 'Payment Verification',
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

function statusIcon(status: PaymentStatus): string {
  if (status === 'PAID') return '✓';
  if (status === 'COD_PLACED') return '₹';
  if (status === 'FAILED' || status === 'EXPIRED' || status === 'CANCELLED') return '✕';
  return '⏱';
}

export function VendorPaymentsScreen({}: Props) {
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

  const handleMarkPaid = (orderId: string) => {
    Alert.alert('Mark as Paid', 'Confirm this transaction has been received?', [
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

  const totalPaid = orders
    .filter((o) => o.paymentStatus === 'PAID')
    .reduce((sum, o) => sum + o.amount, 0);
  const paidCount = orders.filter((o) => o.paymentStatus === 'PAID').length;
  const pendingCount = orders.filter((o) => isUnpaid(o.paymentStatus)).length;
  const failedCount = orders.filter((o) => isFailed(o.paymentStatus)).length;

  const filteredOrders = orders.filter((o) => {
    if (filter === 'all') return true;
    if (filter === 'notpaid') return isUnpaid(o.paymentStatus);
    if (filter === 'paid') return o.paymentStatus === 'PAID';
    if (filter === 'failed') return isFailed(o.paymentStatus);
    return true;
  });

  const filters: [Filter, string, number][] = [
    ['all', 'All', orders.length],
    ['notpaid', 'Not Paid', pendingCount],
    ['paid', 'Paid', paidCount],
    ['failed', 'Failed', failedCount],
  ];

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Transaction History</Text>
        <Text style={styles.headerSub}>All store transactions</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.summary}>
          <View style={styles.summaryTop}>
            <Text style={styles.summaryLabel}>Total Received</Text>
            <Text style={styles.summaryBadge}>{orders.length} transactions</Text>
          </View>
          <Text style={styles.summaryValue}>₹{totalPaid.toFixed(2)}</Text>
          <Text style={styles.summarySub}>
            {paidCount} verified · {pendingCount} awaiting action
          </Text>
        </View>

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

        <Text style={styles.listTitle}>Transactions</Text>

        {loading ? (
          <Text style={styles.placeholder}>Loading transactions...</Text>
        ) : filteredOrders.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>💳</Text>
            <Text style={styles.emptyText}>No transactions found</Text>
          </View>
        ) : (
          filteredOrders.map((order) => {
            const color = statusColor[order.paymentStatus] || COLORS.warning;
            const label = statusLabel[order.paymentStatus] || order.paymentStatus;
            const unpaid = isUnpaid(order.paymentStatus);
            return (
              <View key={order.orderId} style={styles.card}>
                <View style={[styles.icon, { backgroundColor: `${color}22` }]}>
                  <Text style={[styles.iconText, { color }]}>
                    {statusIcon(order.paymentStatus)}
                  </Text>
                </View>

                <View style={styles.info}>
                  <Text style={styles.customer}>
                    {order.customerName || order.customerId || 'Customer'}
                  </Text>
                  <Text style={styles.orderId}>Order #{order.orderId}</Text>
                  <View style={[styles.statusPill, { borderColor: color }]}>
                    <Text style={[styles.statusText, { color }]}>{label}</Text>
                  </View>
                  <Text style={styles.date}>
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>

                <View style={styles.amountCol}>
                  <Text style={styles.amount}>₹{order.amount.toFixed(2)}</Text>
                  {unpaid && (
                    <View style={styles.inlineActions}>
                      <Pressable
                        style={({ pressed }) => [styles.paidBtn, pressed && styles.pressed]}
                        onPress={() => handleMarkPaid(order.orderId)}
                      >
                        <Text style={styles.paidBtnText}>Mark Paid</Text>
                      </Pressable>
                      <Pressable
                        style={({ pressed }) => [styles.failedBtn, pressed && styles.pressed]}
                        onPress={() => handleMarkFailed(order.orderId)}
                      >
                        <Text style={styles.failedBtnText}>Mark Failed</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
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
  summary: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  summaryBadge: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: COLORS.bg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  summaryValue: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '800',
    marginTop: 8,
  },
  summarySub: {
    color: COLORS.textFaint,
    fontSize: 12,
    marginTop: 4,
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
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
  listTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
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
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 15,
    fontWeight: '800',
  },
  info: {
    flex: 1,
  },
  customer: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  orderId: {
    fontSize: 11,
    color: COLORS.textFaint,
    marginTop: 2,
  },
  statusPill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  date: {
    fontSize: 11,
    color: COLORS.textFaint,
    marginTop: 6,
  },
  amountCol: {
    alignItems: 'flex-end',
    marginLeft: 10,
  },
  amount: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  inlineActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  paidBtn: {
    backgroundColor: COLORS.success,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paidBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  failedBtn: {
    backgroundColor: `${COLORS.danger}15`,
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  failedBtnText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
