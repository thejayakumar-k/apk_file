import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CustomerTabParamList } from '../../navigation/types';
import { useAuth } from '../../auth/AuthContext';
import { getOrders } from '../../utils/storage';
import type { Order } from '../../types/payment';
import { COLORS } from '../../theme';

type Props = BottomTabScreenProps<CustomerTabParamList, 'CustomerHistory'>;

type FilterType = 'today' | '7days' | 'custom';

const STATUS_META: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Not Paid', color: COLORS.warning },
  CUSTOMER_SUBMITTED: { label: 'Payment Verification', color: COLORS.info },
  PAID: { label: 'Paid', color: COLORS.success },
  FAILED: { label: 'Failed', color: COLORS.danger },
  EXPIRED: { label: 'Expired', color: COLORS.expired },
  CANCELLED: { label: 'Cancelled', color: COLORS.cancelled },
  COD_PLACED: { label: 'COD · Not Paid', color: COLORS.cod },
};

function startOfDay(date: Date): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function endOfDay(date: Date): number {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

function formatInputDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}-${month}-${date.getFullYear()}`;
}

function parseInputDate(value: string): Date | null {
  const parts = value.split('-').map((p) => Number(p.trim()));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return new Date(parts[2], parts[1] - 1, parts[0]);
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function CustomerHistoryScreen({ navigation }: Props) {
  const { session } = useAuth();
  const [activeFilter, setActiveFilter] = useState<FilterType>('today');
  const [fromDate, setFromDate] = useState(formatInputDate(new Date()));
  const [toDate, setToDate] = useState(formatInputDate(new Date()));
  const [appliedFrom, setAppliedFrom] = useState(formatInputDate(new Date()));
  const [appliedTo, setAppliedTo] = useState(formatInputDate(new Date()));
  const [transactions, setTransactions] = useState<Order[]>([]);

  useEffect(() => {
    const fetchTransactions = () => {
      const all = Object.values(getOrders());
      setTransactions(
        all
          .filter((o) => o.customerId === session?.customerId)
          .sort((a, b) => b.createdAt - a.createdAt)
      );
    };

    fetchTransactions();
    const interval = setInterval(fetchTransactions, 5000);
    return () => clearInterval(interval);
  }, [session?.customerId]);

  const handleFilterChange = (filter: FilterType) => {
    setActiveFilter(filter);
    const today = new Date();
    if (filter === 'today') {
      const value = formatInputDate(today);
      setFromDate(value);
      setToDate(value);
      setAppliedFrom(value);
      setAppliedTo(value);
    } else if (filter === '7days') {
      const sevenDaysAgo = new Date(today.getTime() - 6 * DAY_MS);
      const from = formatInputDate(sevenDaysAgo);
      const to = formatInputDate(today);
      setFromDate(from);
      setToDate(to);
      setAppliedFrom(from);
      setAppliedTo(to);
    }
  };

  const filtered = useMemo(() => {
    if (activeFilter === 'today') {
      const todayStart = startOfDay(new Date());
      return transactions.filter((o) => o.createdAt >= todayStart);
    }
    if (activeFilter === '7days') {
      const from = startOfDay(new Date()) - 6 * DAY_MS;
      return transactions.filter((o) => o.createdAt >= from);
    }
    const from = parseInputDate(appliedFrom);
    const to = parseInputDate(appliedTo);
    if (!from || !to) return [];
    return transactions.filter(
      (o) => o.createdAt >= startOfDay(from) && o.createdAt <= endOfDay(to)
    );
  }, [transactions, activeFilter, appliedFrom, appliedTo]);

  const totalSpent = filtered
    .filter((o) => o.paymentStatus === 'PAID')
    .reduce((sum, o) => sum + o.amount, 0);
  const paidCount = filtered.filter((o) => o.paymentStatus === 'PAID').length;

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Transaction History</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.filtersCard}>
          <Text style={styles.cardTitle}>Filters</Text>
          <View style={styles.filterButtons}>
            {(
              [
                ['today', 'Today'],
                ['7days', 'Last 7 Days'],
                ['custom', 'Choose Dates'],
              ] as [FilterType, string][]
            ).map(([key, label]) => (
              <Pressable
                key={key}
                style={[styles.filterBtn, activeFilter === key && styles.filterBtnActive]}
                onPress={() => handleFilterChange(key)}
              >
                <Text style={[styles.filterBtnText, activeFilter === key && styles.filterBtnTextActive]}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          {activeFilter === 'custom' && (
            <View style={styles.datePickers}>
              <View style={styles.dateGroup}>
                <Text style={styles.dateLabel}>From (DD-MM-YYYY)</Text>
                <TextInput
                  style={styles.dateInput}
                  value={fromDate}
                  onChangeText={setFromDate}
                  placeholder="DD-MM-YYYY"
                  placeholderTextColor={COLORS.textFaint}
                />
              </View>
              <View style={styles.dateGroup}>
                <Text style={styles.dateLabel}>To (DD-MM-YYYY)</Text>
                <TextInput
                  style={styles.dateInput}
                  value={toDate}
                  onChangeText={setToDate}
                  placeholder="DD-MM-YYYY"
                  placeholderTextColor={COLORS.textFaint}
                />
              </View>
            </View>
          )}

          <Pressable
            style={({ pressed }) => [styles.fetchBtn, pressed && styles.pressed]}
            onPress={() => {
              setAppliedFrom(fromDate);
              setAppliedTo(toDate);
            }}
          >
            <Text style={styles.fetchText}>Fetch</Text>
          </Pressable>
        </View>

        <View style={styles.summary}>
          <Text style={styles.summaryLabel}>Total Spent</Text>
          <Text style={styles.summaryValue}>₹{totalSpent.toFixed(2)}</Text>
          <Text style={styles.summarySub}>
            {filtered.length} transaction(s) · {paidCount} paid
          </Text>
        </View>

        <View style={styles.resultsCard}>
          <Text style={styles.cardTitle}>Results</Text>
          {filtered.length === 0 ? (
            <Text style={styles.placeholder}>No transactions found for the selected period.</Text>
          ) : (
            filtered.map((order) => {
              const meta = STATUS_META[order.paymentStatus] || {
                label: order.paymentStatus,
                color: COLORS.warning,
              };
              const isPaid = order.paymentStatus === 'PAID';
              return (
                <View key={order.orderId} style={styles.item}>
                  <View style={[styles.itemIcon, isPaid && styles.itemIconPaid]}>
                    <Text style={styles.itemIconText}>{isPaid ? '✓' : '⏱'}</Text>
                  </View>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemTitle}>{order.description}</Text>
                    <View style={[styles.statusPill, { borderColor: meta.color }]}>
                      <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
                    </View>
                    <Text style={styles.itemDate}>
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                  <Text style={styles.itemAmount}>₹{order.amount.toFixed(2)}</Text>
                </View>
              );
            })
          )}
        </View>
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
    marginLeft: 4,
  },
  scroll: {
    padding: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
  },
  filtersCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  filterButtons: {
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
  },
  filterBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}12`,
  },
  filterBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  filterBtnTextActive: {
    color: COLORS.primary,
  },
  datePickers: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  dateGroup: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 6,
  },
  dateInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.text,
    backgroundColor: '#ffffff',
  },
  fetchBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 12,
  },
  fetchText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  summary: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  summaryValue: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
    marginTop: 4,
  },
  summarySub: {
    color: COLORS.textFaint,
    fontSize: 12,
    marginTop: 6,
  },
  resultsCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  placeholder: {
    color: COLORS.textFaint,
    textAlign: 'center',
    paddingVertical: 24,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f2f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemIconPaid: {
    backgroundColor: `${COLORS.success}22`,
  },
  itemIconText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textMuted,
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  statusPill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 2,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  itemDate: {
    fontSize: 11,
    color: COLORS.textFaint,
    marginTop: 4,
  },
  itemAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginLeft: 10,
  },
  pressed: {
    opacity: 0.85,
  },
});
