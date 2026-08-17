import { StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { generateUpiString, formatCurrency } from '../../utils/upi';
import type { MerchantConfig } from '../../types/payment';
import { COLORS } from '../../theme';

interface QRCodeDisplayProps {
  merchant: MerchantConfig;
  amount: number;
  orderId: string;
  disabled?: boolean;
  timer?: React.ReactNode;
}

export function QRCodeDisplay({ merchant, amount, orderId, disabled = false, timer }: QRCodeDisplayProps) {
  const upiString = generateUpiString(merchant, amount, orderId);

  return (
    <View style={[styles.container, disabled && styles.disabled]}>
      <View style={styles.header}>
        <Text style={styles.title}>Scan &amp; Pay</Text>
        {timer && <View style={styles.timer}>{timer}</View>}
      </View>

      <View style={styles.qrBox}>
        <View style={styles.qrPad}>
          <QRCode value={upiString} size={180} color="#1a1a2e" backgroundColor="#ffffff" ecl="H" />
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.merchant}>
          <Text style={styles.upiLabel}>Merchant UPI ID</Text>
          <Text style={styles.upiId}>{merchant.upiId}</Text>
        </View>
        <Text style={styles.amount}>{formatCurrency(amount)}</Text>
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
  },
  disabled: {
    opacity: 0.5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  timer: {
    alignSelf: 'flex-start',
  },
  qrBox: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  qrPad: {
    padding: 10,
    backgroundColor: '#ffffff',
    borderRadius: 12,
  },
  details: {
    alignItems: 'center',
    marginTop: 12,
  },
  merchant: {
    alignItems: 'center',
  },
  upiLabel: {
    fontSize: 11,
    color: COLORS.textFaint,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  upiId: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '600',
    marginTop: 2,
  },
  amount: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 6,
  },
});
