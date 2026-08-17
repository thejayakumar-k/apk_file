import type { MerchantConfig } from '../types/payment';

export function generateUpiString(
  merchant: MerchantConfig,
  amount?: number,
  orderId?: string,
  note?: string
): string {
  const params: [string, string][] = [
    ['pa', merchant.upiId],
    ['pn', merchant.merchantName],
    ['cu', 'INR'],
  ];

  if (amount && amount > 0) {
    params.push([
      'am',
      Number.isInteger(amount) ? String(amount) : amount.toFixed(2),
    ]);
  }

  if (note) {
    params.push(['tn', note]);
  } else if (orderId) {
    params.push(['tn', orderId]);
  }

  const query = params
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');

  return `upi://pay?${query}`;
}

export function isValidUpiId(upiId: string): boolean {
  const upiRegex = /^[\w.\-]+@[\w]+$/;
  return upiRegex.test(upiId);
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCurrencyExact(amount: number): string {
  return `₹${amount.toFixed(2)}`;
}

export function formatDateTime(date: Date | number | string): string {
  const value = date instanceof Date ? date : new Date(date);
  return value.toLocaleString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatShortDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getPaymentStatusText(status: string): string {
  switch (status) {
    case 'PENDING':
      return 'Awaiting Payment';
    case 'CUSTOMER_SUBMITTED':
      return 'Payment Verification Pending';
    case 'PAID':
      return 'Payment Verified';
    case 'FAILED':
      return 'Payment Failed';
    case 'EXPIRED':
      return 'Payment Session Expired';
    case 'COD_PLACED':
      return 'Order Placed (Cash on Delivery)';
    case 'CANCELLED':
      return 'Payment Cancelled';
    default:
      return 'Unknown Status';
  }
}

export function getPaymentStatusColor(status: string): string {
  switch (status) {
    case 'PENDING':
      return '#f39c12';
    case 'CUSTOMER_SUBMITTED':
      return '#3498db';
    case 'PAID':
      return '#2ecc71';
    case 'FAILED':
      return '#ff6b6b';
    case 'EXPIRED':
      return '#95a5a6';
    case 'COD_PLACED':
      return '#e67e22';
    case 'CANCELLED':
      return '#7f8c8d';
    default:
      return '#f39c12';
  }
}
