import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../auth/AuthContext';
import { getOrder, saveOrder } from '../../utils/storage';
import type { Order } from '../../types/payment';
import { COLORS } from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'PaymentVerification'>;

export function PaymentVerificationScreen({ navigation, route }: Props) {
  const { orderId, amount } = route.params;
  const { session } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (orderId) {
      const existing = getOrder(orderId);
      if (existing) {
        setOrder(existing);
      } else {
        const newOrder: Order = {
          orderId,
          vendorId: 'VENDOR001',
          vendorName: 'OORUNII Store',
          customerId: session?.customerId,
          customerName: session?.customerName,
          amount: parseFloat(amount || '0'),
          currency: 'INR',
          description: 'QR Payment',
          createdAt: Date.now(),
          expiresAt: Date.now() + 30 * 60 * 1000,
          paymentStatus: 'CUSTOMER_SUBMITTED',
          paymentMethod: 'UPI',
          paymentSubmittedAt: Date.now(),
        };
        saveOrder(newOrder);
        setOrder(newOrder);
      }
    }
  }, [orderId, session, amount]);

  useEffect(() => {
    if (!orderId) return;
    const fetchStatus = () => {
      const updated = getOrder(orderId);
      if (updated) setOrder(updated);
    };
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, [orderId]);

  if (!order) {
    return (
      <View style={styles.page}>
        <View style={styles.center}>
          <Text style={styles.centerText}>Order not found</Text>
          <Pressable
            style={({ pressed }) => [styles.btnPrimary, pressed && styles.pressed]}
            onPress={() => navigation.popToTop()}
          >
            <Text style={styles.btnPrimaryText}>Return to Home</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const isPending = order.paymentStatus === 'CUSTOMER_SUBMITTED';
  const isPaid = order.paymentStatus === 'PAID';
  const isFailed = order.paymentStatus === 'FAILED';

  const cardBg = isPaid ? COLORS.success : isFailed ? COLORS.danger : COLORS.warning;

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Payment Verification</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.card, { borderColor: `${cardBg}66` }]}>
          <Text style={styles.icon}>{isPaid ? '✅' : isFailed ? '❌' : '⏳'}</Text>
          <Text style={styles.title}>
            {isPaid
              ? 'Payment Successful!'
              : isFailed
                ? 'Payment Failed'
                : 'Payment Pending Verification'}
          </Text>
          <Text style={styles.message}>
            {isPaid
              ? `Your payment of ₹${order.amount.toFixed(2)} has been verified.`
              : isFailed
                ? 'Your payment could not be verified. Please try again.'
                : `Your payment of ₹${order.amount.toFixed(2)} is being verified.`}
          </Text>

          <View style={styles.details}>
            <View style={styles.row}>
              <Text style={styles.label}>Order ID</Text>
              <Text style={styles.value}>{order.orderId}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Amount</Text>
              <Text style={styles.value}>₹{order.amount.toFixed(2)}</Text>
            </View>
            {isPending && (
              <View style={styles.row}>
                <Text style={styles.label}>Status</Text>
                <Text style={[styles.value, { color: COLORS.warning }]}>Pending</Text>
              </View>
            )}
          </View>

          {isPending && (
            <Text style={styles.note}>
              Please wait while we verify your payment. This may take a few minutes.
            </Text>
          )}

          {isPaid && (
            <Pressable
              style={({ pressed }) => [styles.btnPrimary, pressed && styles.pressed]}
              onPress={() => navigation.popToTop()}
            >
              <Text style={styles.btnPrimaryText}>Return to Home</Text>
            </Pressable>
          )}

          {isFailed && (
            <>
              <Pressable
                style={({ pressed }) => [styles.btnPrimary, pressed && styles.pressed]}
                onPress={() => navigation.goBack()}
              >
                <Text style={styles.btnPrimaryText}>Try Again</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.btnOutline, pressed && styles.pressed]}
                onPress={() => navigation.popToTop()}
              >
                <Text style={styles.btnOutlineText}>Return to Home</Text>
              </Pressable>
            </>
          )}

          {isPending && (
            <Pressable
              style={({ pressed }) => [styles.btnPrimary, pressed && styles.pressed]}
              onPress={() => navigation.popToTop()}
            >
              <Text style={styles.btnPrimaryText}>Return to Home</Text>
            </Pressable>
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  centerText: {
    fontSize: 16,
    color: COLORS.textMuted,
    marginBottom: 16,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  icon: {
    fontSize: 44,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 10,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 6,
    textAlign: 'center',
  },
  details: {
    width: '100%',
    marginTop: 18,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  label: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  value: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  note: {
    fontSize: 13,
    color: COLORS.textFaint,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  btnPrimary: {
    width: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 16,
  },
  btnPrimaryText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  btnOutline: {
    width: '100%',
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 10,
  },
  btnOutlineText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
