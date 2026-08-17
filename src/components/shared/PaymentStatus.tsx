import { StyleSheet, Text, View } from 'react-native';
import type { PaymentStatus as PaymentStatusType } from '../../types/payment';
import { getPaymentStatusColor, getPaymentStatusText } from '../../utils/upi';
import { AppButton } from '../ui';
import { COLORS } from '../../theme';

interface PaymentStatusProps {
  status: PaymentStatusType;
  onRestartPayment?: () => void;
  onCancelPayment?: () => void;
  onReturnHome?: () => void;
  canRestart?: boolean;
}

export function PaymentStatus({
  status,
  onRestartPayment,
  onCancelPayment,
  onReturnHome,
  canRestart = false,
}: PaymentStatusProps) {
  const statusColor = getPaymentStatusColor(status);
  const statusText = getPaymentStatusText(status);

  return (
    <View style={[styles.section, { borderColor: `${statusColor}55` }]}>
      <View style={styles.badge}>
        <View style={[styles.indicator, { backgroundColor: statusColor }]} />
        <Text style={[styles.statusText, { color: statusColor }]}>{statusText}</Text>
      </View>

      {status === 'PENDING' && (
        <View style={styles.actions}>
          <Text style={styles.message}>
            Scan the QR code or tap "Pay via UPI App" to complete payment.
          </Text>
          {onCancelPayment && (
            <AppButton variant="danger" label="Cancel Payment" onPress={onCancelPayment} />
          )}
        </View>
      )}

      {status === 'CUSTOMER_SUBMITTED' && (
        <View style={styles.actions}>
          <View style={[styles.notice, { borderColor: `${COLORS.info}44` }]}>
            <Text style={styles.noticeIcon}>✅</Text>
            <View style={styles.noticeContent}>
              <Text style={styles.noticeTitle}>Order Placed!</Text>
              <Text style={styles.noticeText}>
                Your order is confirmed. Payment verification is pending - the vendor will approve it
                shortly.
              </Text>
            </View>
          </View>
          {onReturnHome && (
            <AppButton variant="secondary" label="Return to Home" onPress={onReturnHome} />
          )}
        </View>
      )}

      {status === 'COD_PLACED' && (
        <View style={styles.actions}>
          <View style={[styles.notice, { borderColor: `${COLORS.cod}44` }]}>
            <Text style={styles.noticeIcon}>💵</Text>
            <View style={styles.noticeContent}>
              <Text style={styles.noticeTitle}>Order Placed!</Text>
              <Text style={styles.noticeText}>
                Your order has been confirmed. Please keep the cash ready to pay on delivery.
              </Text>
            </View>
          </View>
          {onReturnHome && (
            <AppButton variant="secondary" label="Return to Home" onPress={onReturnHome} />
          )}
        </View>
      )}

      {status === 'PAID' && (
        <View style={styles.actions}>
          <View style={[styles.notice, { borderColor: `${COLORS.success}44` }]}>
            <Text style={styles.noticeIcon}>✅</Text>
            <View style={styles.noticeContent}>
              <Text style={styles.noticeTitle}>Payment Successful!</Text>
              <Text style={styles.noticeText}>
                Your payment has been confirmed. Thank you for your order!
              </Text>
            </View>
          </View>
        </View>
      )}

      {status === 'CANCELLED' && (
        <View style={styles.actions}>
          <View style={[styles.notice, { borderColor: `${COLORS.cancelled}44` }]}>
            <Text style={styles.noticeIcon}>✋</Text>
            <View style={styles.noticeContent}>
              <Text style={styles.noticeTitle}>Payment Cancelled</Text>
              <Text style={styles.noticeText}>
                Your payment has been cancelled. You can restart the payment anytime.
              </Text>
            </View>
          </View>
          {canRestart && (
            <AppButton variant="primary" label="Restart Payment" onPress={onRestartPayment!} />
          )}
          {onReturnHome && (
            <AppButton variant="outline" label="Return to Home" onPress={onReturnHome} />
          )}
        </View>
      )}

      {status === 'FAILED' && (
        <View style={styles.actions}>
          <View style={[styles.notice, { borderColor: `${COLORS.danger}44` }]}>
            <Text style={styles.noticeIcon}>❌</Text>
            <View style={styles.noticeContent}>
              <Text style={styles.noticeTitle}>Payment Failed</Text>
              <Text style={styles.noticeText}>
                Your payment could not be verified. Please contact support or try again.
              </Text>
            </View>
          </View>
          {canRestart && (
            <AppButton variant="primary" label="Restart Payment" onPress={onRestartPayment!} />
          )}
          {onReturnHome && (
            <AppButton variant="outline" label="Return to Home" onPress={onReturnHome} />
          )}
        </View>
      )}

      {status === 'EXPIRED' && (
        <View style={styles.actions}>
          <View style={[styles.notice, { borderColor: `${COLORS.expired}44` }]}>
            <Text style={styles.noticeIcon}>⏰</Text>
            <View style={styles.noticeContent}>
              <Text style={styles.noticeTitle}>Session Expired</Text>
              <Text style={styles.noticeText}>
                The payment session has expired. If you have already made a payment, please contact
                support with your UPI transaction reference.
              </Text>
            </View>
          </View>
          {canRestart && (
            <AppButton variant="primary" label="Restart Payment" onPress={onRestartPayment!} />
          )}
          {onReturnHome && (
            <AppButton variant="outline" label="Return to Home" onPress={onReturnHome} />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginTop: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  indicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    fontSize: 15,
    fontWeight: '700',
  },
  actions: {
    gap: 10,
  },
  message: {
    color: '#6b7280',
    fontSize: 13,
    marginBottom: 4,
  },
  notice: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#fafbfc',
    marginBottom: 4,
  },
  noticeIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  noticeContent: {
    flex: 1,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a1a2e',
  },
  noticeText: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
    lineHeight: 18,
  },
});
