import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../auth/AuthContext';
import { useCountdown } from '../hooks/useCountdown';
import { useOrderStatus } from '../hooks/useOrderStatus';
import { getActiveUpiId, getOrder, linkItemOrderToPayment, saveOrder } from '../utils/storage';
import { formatCurrency } from '../utils/upi';
import { getAddFundsOrder, getDemoOrder, sessionMinutes } from '../data/demo';
import { MERCHANT_NAME } from '../config';
import { launchUpiPayment } from '../lib/upiPay';
import { OrderSummary } from '../components/shared/OrderSummary';
import { PaymentTimer } from '../components/shared/PaymentTimer';
import { PaymentStatus } from '../components/shared/PaymentStatus';
import { QRCodeDisplay } from '../components/shared/QRCodeDisplay';
import type { Order } from '../types/payment';
import { COLORS } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Pay'>;

export function PayScreen({ navigation, route }: Props) {
  const { session } = useAuth();
  const countdown = useCountdown();
  const merchantUpiId = getActiveUpiId();

  const merchant = useMemo(
    () => ({ upiId: merchantUpiId, merchantName: MERCHANT_NAME }),
    [merchantUpiId]
  );

  const initialOrder = useMemo(() => {
    if (route.params?.mode === 'addfunds') {
      const parsed = parseFloat(route.params?.amount || '');
      const amount = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
      const order = getAddFundsOrder(
        { id: session?.customerId ?? 'CUST001', name: session?.customerName ?? 'Customer' },
        amount
      );
      const io = route.params?.io;
      if (io) {
        linkItemOrderToPayment(io, order.orderId);
      }
      return order;
    }
    if (route.params?.amount) {
      const amount = parseFloat(route.params.amount);
      if (Number.isFinite(amount) && amount > 0) {
        return getAddFundsOrder(
          { id: session?.customerId ?? 'CUST001', name: session?.customerName ?? 'Customer' },
          amount
        );
      }
    }
    return getDemoOrder(route.params?.orderId || undefined);
  }, [route.params, session?.customerId, session?.customerName]);

  const isAddFunds = initialOrder.description === 'Wallet Add Funds';

  const [order, setOrder] = useState<Order>(initialOrder);
  const [amountInput, setAmountInput] = useState(() => String(initialOrder.amount || ''));
  const [paymentRequestSent, setPaymentRequestSent] = useState(false);
  const [payTab, setPayTab] = useState<'upi' | 'qr'>('upi');
  const hasInitiatedRef = useRef(false);

  const { order: storedOrder } = useOrderStatus(initialOrder.orderId, 3000);

  // Load order from storage on mount; refresh if the saved session already expired.
  useEffect(() => {
    const existing = getOrder(initialOrder.orderId);
    if (existing) {
      if (existing.paymentStatus === 'EXPIRED' || existing.expiresAt <= Date.now()) {
        const refreshed: Order = {
          ...existing,
          paymentStatus: 'PENDING',
          expiresAt: Date.now() + sessionMinutes * 60 * 1000,
        };
        setOrder(refreshed);
        saveOrder(refreshed);
      } else {
        setOrder(existing);
      }
    } else {
      saveOrder(initialOrder);
    }
  }, [initialOrder]);

  // Update when the vendor verifies the order (PAID / FAILED / CANCELLED).
  useEffect(() => {
    if (
      storedOrder &&
      (storedOrder.paymentStatus === 'PAID' ||
        storedOrder.paymentStatus === 'FAILED' ||
        storedOrder.paymentStatus === 'CANCELLED') &&
      storedOrder.paymentStatus !== order.paymentStatus
    ) {
      setOrder(storedOrder);
      countdown.stop();
    }
  }, [storedOrder, order.paymentStatus, countdown]);

  // Initialize countdown on mount.
  useEffect(() => {
    const now = Date.now();
    const remaining = Math.max(0, Math.ceil((order.expiresAt - now) / 1000));

    if (remaining > 0 && order.paymentStatus === 'PENDING') {
      countdown.start(remaining);
    } else if (remaining <= 0 && order.paymentStatus === 'PENDING') {
      const updated = { ...order, paymentStatus: 'EXPIRED' as const };
      setOrder(updated);
      saveOrder(updated);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle timer expiry.
  useEffect(() => {
    if (countdown.isExpired && order.paymentStatus === 'PENDING') {
      const updated = { ...order, paymentStatus: 'EXPIRED' as const };
      setOrder(updated);
      saveOrder(updated);
    }
  }, [countdown.isExpired, order.paymentStatus, order]);

  const handleAutoSubmit = useCallback(() => {
    const now = Date.now();
    const updated: Order = {
      ...order,
      paymentStatus: 'CUSTOMER_SUBMITTED',
      paymentSubmittedAt: now,
      orderPlacedAt: order.orderPlacedAt || now,
    };
    setOrder(updated);
    saveOrder(updated);
    countdown.stop();
  }, [order, countdown]);

  const handleCancelPayment = useCallback(() => {
    const updated: Order = { ...order, paymentStatus: 'CANCELLED' };
    setOrder(updated);
    saveOrder(updated);
    countdown.stop();
  }, [order, countdown]);

  const handlePlaceCodOrder = useCallback(() => {
    const now = Date.now();
    const updated: Order = {
      ...order,
      paymentStatus: 'COD_PLACED',
      paymentMethod: 'COD',
      codPlacedAt: now,
      orderPlacedAt: order.orderPlacedAt || now,
    };
    setOrder(updated);
    saveOrder(updated);
    countdown.stop();
  }, [order, countdown]);

  const handleRestartPayment = useCallback(() => {
    const newExpiresAt = Date.now() + sessionMinutes * 60 * 1000;
    const updated: Order = {
      ...order,
      paymentStatus: 'PENDING',
      expiresAt: newExpiresAt,
      paymentSubmittedAt: undefined,
      orderPlacedAt: undefined,
    };
    setOrder(updated);
    saveOrder(updated);
    setPaymentRequestSent(false);
    hasInitiatedRef.current = false;
    countdown.reset(sessionMinutes * 60);
  }, [order, countdown]);

  const canRestart =
    order.paymentStatus === 'EXPIRED' ||
    order.paymentStatus === 'FAILED' ||
    order.paymentStatus === 'CANCELLED';

  const payAmount = useMemo(() => {
    const parsed = parseFloat(amountInput);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : order.amount;
  }, [amountInput, order.amount]);

  const amountValid = payAmount > 0;

  const handleAmountChange = (value: string) => {
    setAmountInput(value);
    const parsed = parseFloat(value);
    if (Number.isFinite(parsed) && parsed > 0) {
      setOrder((prev) => ({ ...prev, amount: parsed }));
    }
  };

  const handleOpenUpiApp = useCallback(() => {
    hasInitiatedRef.current = true;
    launchUpiPayment(
      {
        vpa: merchant.upiId,
        payeeName: merchant.merchantName,
        amount: payAmount,
        transactionRef: order.orderId,
        transactionNote: `${order.customerName || 'Customer'} ${order.orderId}`,
      },
      () => {
        // Payment completed in the UPI app - mark as submitted for verification.
        if (order.paymentStatus === 'PENDING') {
          handleAutoSubmit();
        }
      },
      (result) => {
        if (order.paymentStatus !== 'PENDING') return;
        if (result.success) {
          handleAutoSubmit();
          return;
        }
        setPaymentRequestSent(false);
        hasInitiatedRef.current = false;
        Alert.alert(
          'Payment not completed',
          result.message || 'The payment was not completed. Please try again.',
          [{ text: 'OK' }]
        );
      }
    );
  }, [merchant, payAmount, order, handleAutoSubmit]);

  const timer = (
    <PaymentTimer
      timeLeft={countdown.timeLeft}
      formattedTime={countdown.formattedTime}
      isExpired={countdown.isExpired}
      sessionMinutes={sessionMinutes}
      compact
    />
  );

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={styles.brandTitle}>OORUNII</Text>
          <Text style={styles.brandSubtitle}>Secure UPI Payment</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <OrderSummary order={{ ...order, amount: payAmount }} />

        {order.paymentStatus === 'PENDING' && (
          <>
            <View style={styles.amountSection}>
              <Text style={styles.amountLabel}>Enter Amount</Text>
              <View style={styles.amountInputWrap}>
                <Text style={styles.currency}>₹</Text>
                <TextInput
                  style={styles.amountInput}
                  placeholder="0"
                  placeholderTextColor={COLORS.textFaint}
                  keyboardType="numeric"
                  value={amountInput}
                  onChangeText={handleAmountChange}
                  aria-label="Amount to add funds"
                />
              </View>
            </View>

            {!isAddFunds && (
              <View style={styles.tabs}>
                {(
                  [
                    ['upi', 'UPI App'],
                    ['qr', 'QR Code'],
                  ] as ['upi' | 'qr', string][]
                ).map(([key, label]) => (
                  <Pressable
                    key={key}
                    style={[styles.tab, payTab === key && styles.tabActive]}
                    onPress={() => setPayTab(key)}
                  >
                    <Text style={[styles.tabText, payTab === key && styles.tabTextActive]}>
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {amountValid ? (
              isAddFunds ? (
                !paymentRequestSent ? (
                  <Pressable
                    style={({ pressed }) => [
                      styles.sendRequestBtn,
                      countdown.isExpired && styles.btnDisabled,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => {
                      handleOpenUpiApp();
                      setPaymentRequestSent(true);
                    }}
                    disabled={countdown.isExpired}
                  >
                    <Text style={styles.sendRequestText}>📱 Send Payment Request</Text>
                  </Pressable>
                ) : (
                  <View style={styles.requestSent}>
                    <Text style={styles.requestSentTitle}>Payment Request Sent</Text>
                    <View style={styles.requestDetails}>
                      <View style={styles.requestRow}>
                        <Text style={styles.requestLabel}>Amount:</Text>
                        <Text style={styles.requestValue}>{formatCurrency(payAmount)}</Text>
                      </View>
                      <View style={styles.requestRow}>
                        <Text style={styles.requestLabel}>Sent to:</Text>
                        <Text style={styles.requestValue}>UPI intent link</Text>
                      </View>
                      <View style={styles.requestRow}>
                        <Text style={styles.requestLabel}>Order ID:</Text>
                        <Text style={styles.requestValue}>{order.orderId}</Text>
                      </View>
                    </View>
                    <View style={styles.requestStatus}>
                      <Text style={styles.requestStatusText}>
                        Please accept the request in your UPI app.
                      </Text>
                      <View style={styles.requestTimer}>{timer}</View>
                      <Text style={styles.checkingText}>Checking for payment status...</Text>
                    </View>
                  </View>
                )
              ) : (
                <>
                  {payTab === 'upi' && (
                    <View style={styles.paySection}>
                      <View style={styles.scanHeader}>
                        <Text style={styles.scanTitle}>Pay with UPI</Text>
                        <View style={styles.scanTimer}>{timer}</View>
                      </View>

                      <Pressable
                        style={({ pressed }) => [
                          styles.upiBtn,
                          countdown.isExpired && styles.btnDisabled,
                          pressed && styles.pressed,
                        ]}
                        onPress={handleOpenUpiApp}
                        disabled={countdown.isExpired}
                      >
                        <Text style={styles.upiBtnText}>📱 Pay via UPI App</Text>
                      </Pressable>

                      <View style={styles.instructions}>
                        <Text style={styles.instructionStep}>
                          <Text style={styles.stepNumber}>1. </Text>
                          Tap "Pay via UPI App"
                        </Text>
                        <Text style={styles.instructionStep}>
                          <Text style={styles.stepNumber}>2. </Text>
                          Select your UPI app (PhonePe, GPay, Paytm)
                        </Text>
                        <Text style={styles.instructionStep}>
                          <Text style={styles.stepNumber}>3. </Text>
                          Enter amount: <Text style={styles.strong}>{formatCurrency(payAmount)}</Text>
                        </Text>
                        <Text style={styles.instructionStep}>
                          <Text style={styles.stepNumber}>4. </Text>
                          Complete the payment
                        </Text>
                      </View>
                    </View>
                  )}

                  {payTab === 'qr' && (
                    <View style={styles.paySection}>
                      <View style={styles.scanHeader}>
                        <Text style={styles.scanTitle}>Scan &amp; Pay</Text>
                        <View style={styles.scanTimer}>{timer}</View>
                      </View>

                      <QRCodeDisplay merchant={merchant} amount={payAmount} orderId={order.orderId} />

                      <Pressable
                        style={({ pressed }) => [
                          styles.upiBtn,
                          countdown.isExpired && styles.btnDisabled,
                          pressed && styles.pressed,
                        ]}
                        onPress={handleOpenUpiApp}
                        disabled={countdown.isExpired}
                      >
                        <Text style={styles.upiBtnText}>📱 Pay via UPI App</Text>
                      </Pressable>
                    </View>
                  )}

                  <Pressable style={styles.codLink} onPress={handlePlaceCodOrder}>
                    <Text style={styles.codLinkText}>Pay via Cash on Delivery</Text>
                  </Pressable>
                </>
              )
            ) : (
              <Text style={styles.amountHint}>Enter a valid amount to see payment options</Text>
            )}
          </>
        )}

        <PaymentStatus
          status={order.paymentStatus}
          onRestartPayment={handleRestartPayment}
          onCancelPayment={handleCancelPayment}
          onReturnHome={() => navigation.popToTop()}
          canRestart={canRestart}
        />

        <Text style={styles.footerText}>Need help? Contact us at support@oorunii.com</Text>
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
  headerInfo: {
    marginLeft: 4,
  },
  brandTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1,
  },
  brandSubtitle: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 1,
  },
  scroll: {
    padding: 16,
  },
  amountSection: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  amountLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 8,
  },
  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  currency: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    paddingVertical: 10,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  tab: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    paddingVertical: 11,
  },
  tabActive: {
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}12`,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  tabTextActive: {
    color: COLORS.primary,
  },
  paySection: {
    marginBottom: 4,
  },
  scanHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  scanTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  scanTimer: {
    alignSelf: 'flex-start',
  },
  upiBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 14,
    marginBottom: 12,
  },
  upiBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.4,
  },
  instructions: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  instructionStep: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 4,
    lineHeight: 18,
  },
  stepNumber: {
    fontWeight: '800',
    color: COLORS.primary,
  },
  strong: {
    fontWeight: '700',
    color: COLORS.text,
  },
  codLink: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  codLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  sendRequestBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 14,
  },
  sendRequestText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  requestSent: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  requestSentTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  requestDetails: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 4,
  },
  requestRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  requestLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  requestValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  requestStatus: {
    alignItems: 'center',
    marginTop: 14,
  },
  requestStatusText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  requestTimer: {
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  checkingText: {
    fontSize: 12,
    color: COLORS.textFaint,
    marginTop: 10,
    textAlign: 'center',
  },
  amountHint: {
    textAlign: 'center',
    color: COLORS.textFaint,
    fontSize: 13,
    paddingVertical: 16,
  },
  footerText: {
    textAlign: 'center',
    color: COLORS.textFaint,
    fontSize: 12,
    marginTop: 20,
  },
  pressed: {
    opacity: 0.85,
  },
});
