export type Role = 'vendor' | 'customer';

export interface Session {
  role: Role;
  username: string;
  vendorId?: string;
  vendorName?: string;
  customerId?: string;
  customerName?: string;
}

export type PaymentStatus =
  | 'PENDING'
  | 'CUSTOMER_SUBMITTED'
  | 'PAID'
  | 'FAILED'
  | 'EXPIRED'
  | 'COD_PLACED'
  | 'CANCELLED';

export type PaymentMethod = 'UPI' | 'COD';

export type ItemOrderStatus = 'PENDING' | 'PAID' | 'NOT_PAID' | 'CANCELLED';

export interface ItemOrderItem {
  name: string;
  qty: number;
  price: number;
  unit?: string;
  image?: string;
}

export interface ItemOrder {
  id: string;
  customerId: string;
  customerName?: string;
  vendorId?: string;
  vendorName?: string;
  items: ItemOrderItem[];
  total: number;
  status: ItemOrderStatus;
  paymentMethod?: PaymentMethod;
  paymentOrderId?: string;
  createdAt: number;
}

export interface Vendor {
  id: string;
  name: string;
}

export interface Customer {
  id: string;
  name: string;
}

export interface Order {
  orderId: string;
  amount: number;
  currency: string;
  description: string;
  createdAt: number;
  expiresAt: number;
  paymentStatus: PaymentStatus;
  vendorId?: string;
  vendorName?: string;
  customerId?: string;
  customerName?: string;
  paymentMethod?: PaymentMethod;
  paymentSubmittedAt?: number;
  paymentVerifiedAt?: number;
  transactionId?: string;
  orderPlacedAt?: number;
  codPlacedAt?: number;
}

export interface MerchantConfig {
  upiId: string;
  merchantName: string;
}

export interface CartItem {
  id: number;
  qty: number;
}
