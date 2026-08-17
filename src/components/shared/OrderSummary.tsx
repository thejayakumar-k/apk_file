import { StyleSheet, Text, View } from 'react-native';
import type { Order } from '../../types/payment';
import { formatCurrencyExact, formatDateTime } from '../../utils/upi';
import { COLORS } from '../../theme';

export function OrderSummary({ order }: { order: Order }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Order Summary</Text>

      <View style={styles.details}>
        <View style={styles.row}>
          <Text style={styles.label}>Order ID</Text>
          <Text style={[styles.value, styles.orderId]}>{order.orderId}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Date &amp; Time</Text>
          <Text style={styles.value}>{formatDateTime(order.createdAt)}</Text>
        </View>

        <View style={[styles.row, styles.amountRow]}>
          <Text style={styles.label}>Amount</Text>
          <Text style={[styles.value, styles.amount]}>{formatCurrencyExact(order.amount)}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Currency</Text>
          <Text style={styles.value}>{order.currency}</Text>
        </View>

        {order.paymentMethod && order.paymentStatus !== 'PENDING' && (
          <View style={styles.row}>
            <Text style={styles.label}>Payment Method</Text>
            <Text style={styles.value}>
              {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'UPI / Online'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  details: {
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  label: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  value: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '600',
  },
  orderId: {
    color: COLORS.primary,
  },
  amountRow: {
    borderBottomWidth: 0,
  },
  amount: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
  },
});
