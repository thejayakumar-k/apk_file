import { Linking, Alert } from 'react-native';
import { generateUpiString } from '../utils/upi';
import { SESSION_KEY } from '../utils/storage';

export interface UpiPayConfig {
  vpa: string;
  payeeName: string;
  amount: number;
  transactionRef: string;
  transactionNote?: string;
}

export interface UpiPayResult {
  success: boolean;
  txnId?: string;
  txnRef?: string;
  approvalRefNo?: string;
  responseCode?: string;
  message?: string;
}

export function launchUpiPayment(
  config: UpiPayConfig,
  onSuccess: (result: UpiPayResult) => void,
  onFailure: (result: UpiPayResult) => void
): void {
  const upiString = generateUpiString(
    { upiId: config.vpa, merchantName: config.payeeName },
    config.amount,
    config.transactionRef,
    config.transactionNote
  );

  Linking.canOpenURL(upiString)
    .then((supported) => {
      if (supported) {
        return Linking.openURL(upiString);
      }
      Alert.alert(
        'No UPI App Found',
        'Please install a UPI app like PhonePe, Google Pay, or Paytm.',
        [{ text: 'OK' }]
      );
      onFailure({
        success: false,
        message: 'No UPI app found. Please install a UPI app like PhonePe, Google Pay, or Paytm.',
      });
    })
    .catch(() => {
      Alert.alert(
        'Could Not Open UPI App',
        'Something went wrong. Please try again or install a UPI app.',
        [{ text: 'OK' }]
      );
      onFailure({
        success: false,
        message: 'Could not start the UPI app.',
      });
    });
}

export { SESSION_KEY };
