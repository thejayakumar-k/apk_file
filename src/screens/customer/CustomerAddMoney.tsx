import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../auth/AuthContext';
import { getActiveUpiId } from '../../utils/storage';
import { MERCHANT_NAME } from '../../config';
import { QRCodeDisplay } from '../../components/shared/QRCodeDisplay';
import { COLORS } from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'AddMoney'>;

type PaymentMethod = 'upi' | 'qr' | 'virtual';

const virtualAccount = {
  accountNumber: '12345678901234',
  ifsc: 'ORUN0001234',
  accountName: MERCHANT_NAME,
  bankName: 'HDFC Bank',
};

export function CustomerAddMoneyScreen({ navigation }: Props) {
  const { session } = useAuth();
  const merchantUpiId = getActiveUpiId();
  const [amount, setAmount] = useState('');
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>('upi');
  const [copied, setCopied] = useState('');

  const amountValue = parseFloat(amount);
  const minAmount = selectedPayment === 'upi' ? 1000 : 50;

  const amountError = amount
    ? amountValue < minAmount
      ? `Minimum amount is ₹${minAmount}`
      : amountValue > 10000
        ? 'Maximum amount is ₹10,000'
        : ''
    : '';

  const handleCopy = (text: string, field: string) => {
    Clipboard.setStringAsync(text);
    setCopied(field);
    setTimeout(() => setCopied(''), 2000);
  };

  const handleSendRequest = () => {
    if (!amount || amountValue < minAmount) return;
    navigation.navigate('Pay', {
      mode: 'addfunds',
      amount: String(amountValue),
    });
  };

  const qrOrderId = `QR${Date.now()}`;

  const handleQrCompleted = () => {
    navigation.navigate('PaymentVerification', {
      orderId: qrOrderId,
      amount: String(amountValue),
    });
  };

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Add Money</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.amountSection}>
          <Text style={styles.label}>Enter Amount</Text>
          <View style={styles.amountInputWrap}>
            <Text style={styles.currency}>₹</Text>
            <TextInput
              style={styles.amountInput}
              placeholder="100"
              placeholderTextColor={COLORS.textFaint}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              autoFocus
            />
          </View>
          {amountError ? (
            <Text style={styles.errorText}>{amountError}</Text>
          ) : (
            <Text style={styles.hintText}>Min: ₹{minAmount} - Max: ₹10,000</Text>
          )}
        </View>

        <Text style={styles.methodsTitle}>Select Payment Method</Text>
        <View style={styles.methodsGrid}>
          {(
            [
              ['upi', 'UPI'],
              ['qr', 'QR Code'],
              ['virtual', 'Virtual Account'],
            ] as [PaymentMethod, string][]
          ).map(([key, label]) => (
            <Pressable
              key={key}
              style={[styles.methodOption, selectedPayment === key && styles.methodActive]}
              onPress={() => setSelectedPayment(key)}
            >
              <Text style={[styles.methodName, selectedPayment === key && styles.methodNameActive]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        {selectedPayment === 'upi' && (
          <View style={styles.detailSection}>
            <Text style={styles.detailTitle}>Payment Method</Text>
            <Text style={styles.upiDesc}>Pay using UPI App</Text>
            <Text style={styles.upiHint}>
              We will open your UPI app directly with the amount pre-filled (no UPI id needed).
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.sendBtn,
                (!amount || amountValue < minAmount) && styles.sendBtnDisabled,
                pressed && styles.pressed,
              ]}
              onPress={handleSendRequest}
              disabled={!amount || amountValue < minAmount}
            >
              <Text style={styles.sendBtnText}>📤 Send Payment Request</Text>
            </Pressable>
          </View>
        )}

        {selectedPayment === 'qr' && (
          <View style={styles.detailSection}>
            {amount && amountValue >= 50 ? (
              <>
                <QRCodeDisplay
                  merchant={{ upiId: merchantUpiId, merchantName: MERCHANT_NAME }}
                  amount={amountValue}
                  orderId={qrOrderId}
                />
                <View style={styles.qrUpiId}>
                  <Text style={styles.qrUpiLabel}>UPI ID</Text>
                  <Text style={styles.qrUpiValue}>{merchantUpiId}</Text>
                </View>
                <Text style={styles.qrInstruction}>Scan this QR code with any UPI app</Text>
                <Pressable
                  style={({ pressed }) => [styles.paymentCompletedBtn, pressed && styles.pressed]}
                  onPress={handleQrCompleted}
                >
                  <Text style={styles.paymentCompletedText}>✅ Payment Completed</Text>
                </Pressable>
              </>
            ) : (
              <Text style={styles.qrPlaceholder}>Enter amount to generate QR code</Text>
            )}
          </View>
        )}

        {selectedPayment === 'virtual' && (
          <View style={styles.detailSection}>
            <View style={styles.virtualCard}>
              <VirtualRow
                label="Account Name"
                value={virtualAccount.accountName}
                copied={copied === 'name'}
                onCopy={() => handleCopy(virtualAccount.accountName, 'name')}
              />
              <VirtualRow
                label="Account Number"
                value={virtualAccount.accountNumber}
                copied={copied === 'account'}
                onCopy={() => handleCopy(virtualAccount.accountNumber, 'account')}
              />
              <VirtualRow
                label="IFSC Code"
                value={virtualAccount.ifsc}
                copied={copied === 'ifsc'}
                onCopy={() => handleCopy(virtualAccount.ifsc, 'ifsc')}
              />
              <View style={styles.virtualRow}>
                <Text style={styles.virtualLabel}>Bank Name</Text>
                <Text style={styles.virtualValue}>{virtualAccount.bankName}</Text>
              </View>
            </View>
            <Text style={styles.virtualNote}>
              Transfer the amount to this account. It will be credited within 2-4 hours.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function VirtualRow({
  label,
  value,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <View style={styles.virtualRow}>
      <View style={styles.virtualInfo}>
        <Text style={styles.virtualLabel}>{label}</Text>
        <Text style={styles.virtualValue}>{value}</Text>
      </View>
      <Pressable style={styles.copyBtn} onPress={onCopy}>
        <Text style={styles.copyText}>{copied ? '✓' : '📋'}</Text>
      </Pressable>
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
  amountSection: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  label: {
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
    paddingVertical: 12,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    marginTop: 8,
  },
  hintText: {
    color: COLORS.textFaint,
    fontSize: 12,
    marginTop: 8,
  },
  methodsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
  },
  methodsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  methodOption: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    paddingVertical: 12,
  },
  methodActive: {
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}12`,
  },
  methodName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  methodNameActive: {
    color: COLORS.primary,
  },
  detailSection: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  upiDesc: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 10,
  },
  upiHint: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
    marginBottom: 16,
  },
  sendBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 14,
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
  sendBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  qrUpiId: {
    alignItems: 'center',
    marginTop: 4,
  },
  qrUpiLabel: {
    fontSize: 11,
    color: COLORS.textFaint,
  },
  qrUpiValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 2,
  },
  qrInstruction: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  paymentCompletedBtn: {
    backgroundColor: COLORS.success,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 14,
  },
  paymentCompletedText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  qrPlaceholder: {
    textAlign: 'center',
    color: COLORS.textFaint,
    paddingVertical: 24,
  },
  virtualCard: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  virtualRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  virtualInfo: {
    flex: 1,
    paddingRight: 12,
  },
  virtualLabel: {
    fontSize: 12,
    color: COLORS.textFaint,
  },
  virtualValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 2,
  },
  copyBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#f1f2f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyText: {
    fontSize: 14,
  },
  virtualNote: {
    fontSize: 12,
    color: COLORS.textFaint,
    textAlign: 'center',
    marginTop: 14,
  },
  pressed: {
    opacity: 0.85,
  },
});
