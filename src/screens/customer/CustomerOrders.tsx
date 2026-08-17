import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CustomerTabParamList } from '../../navigation/types';
import { useAuth } from '../../auth/AuthContext';
import { getItemOrders } from '../../utils/storage';
import type { ItemOrder, ItemOrderStatus } from '../../types/payment';
import { formatShortDate } from '../../utils/upi';
import { COLORS } from '../../theme';

type Props = BottomTabScreenProps<CustomerTabParamList, 'CustomerOrders'>;

type OrderFilter = 'all' | 'paid' | 'unpaid';

const STATUS_META: Record<string, { label: string; color: string }> = {
  PAID: { label: 'Paid', color: COLORS.success },
  PENDING: { label: 'Payment Pending', color: COLORS.info },
  NOT_PAID: { label: 'Not Paid', color: COLORS.danger },
  CANCELLED: { label: 'Cancelled', color: COLORS.cancelled },
};

const isPaid = (status: ItemOrderStatus) => status === 'PAID';

export function CustomerOrdersScreen({ navigation }: Props) {
  const { session } = useAuth();
  const [orders, setOrders] = useState<ItemOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<OrderFilter>('all');

  useEffect(() => {
    const fetchOrders = () => {
      const all = Object.values(getItemOrders());
      const customerOrders = all.filter((order) => order.customerId === session?.customerId);
      setOrders(customerOrders.sort((a, b) => b.createdAt - a.createdAt));
      setLoading(false);
    };

    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, [session?.customerId]);

  const paidCount = orders.filter((o) => isPaid(o.status)).length;
  const unpaidCount = orders.length - paidCount;

  const filteredOrders = orders.filter((order) => {
    if (filter === 'paid') return isPaid(order.status);
    if (filter === 'unpaid') return !isPaid(order.status);
    return true;
  });

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Orders</Text>
      </View>

      <View style={styles.tabs}>
        {(
          [
            ['all', `All (${orders.length})`],
            ['paid', `Paid (${paidCount})`],
            ['unpaid', `Not Paid (${unpaidCount})`],
          ] as [OrderFilter, string][]
        ).map(([key, label]) => (
          <Pressable
            key={key}
            style={[styles.tab, filter === key && styles.tabActive]}
            onPress={() => setFilter(key)}
          >
            <Text style={[styles.tabText, filter === key && styles.tabTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {loading ? (
          <Text style={styles.loading}>Loading orders...</Text>
        ) : filteredOrders.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyTitle}>No orders yet</Text>
            <Text style={styles.emptySubtitle}>Your orders will appear here</Text>
          </View>
        ) : (
          filteredOrders.map((order) => {
            const meta = STATUS_META[order.status] || STATUS_META.NOT_PAID;
            return (
              <View key={order.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.orderId}>{order.id}</Text>
                  <View style={[styles.statusPill, { borderColor: meta.color }]}>
                    <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
                  </View>
                </View>

                <Text style={styles.vendor}>{order.vendorName || 'OORUNII Store'}</Text>

                <View style={styles.items}>
                  {order.items.map((item, idx) => (
                    <View key={idx} style={styles.itemRow}>
                      <Text style={styles.itemName}>
                        {item.image ? `${item.image} ` : ''}
                        {item.name}
                        <Text style={styles.itemQty}> × {item.qty}</Text>
                      </Text>
                      <Text style={styles.itemTotal}>₹{(item.price * item.qty).toFixed(2)}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalValue}>₹{order.total.toFixed(2)}</Text>
                </View>
                <Text style={styles.date}>{formatShortDate(order.createdAt)}</Text>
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
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 16,
  },
  tab: {
    paddingVertical: 12,
    marginRight: 20,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: 14,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  scroll: {
    padding: 16,
  },
  loading: {
    textAlign: 'center',
    color: COLORS.textMuted,
    marginTop: 40,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textFaint,
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orderId: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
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
  vendor: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 6,
  },
  items: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 6,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  itemName: {
    fontSize: 13,
    color: COLORS.text,
    flex: 1,
    paddingRight: 8,
  },
  itemQty: {
    color: COLORS.textFaint,
  },
  itemTotal: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '600',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 8,
    paddingTop: 8,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  totalValue: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  date: {
    fontSize: 11,
    color: COLORS.textFaint,
    marginTop: 8,
  },
});
