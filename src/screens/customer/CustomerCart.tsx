import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { CustomerTabParamList, RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../auth/AuthContext';
import { getCart, getMargin, saveCart, saveItemOrder, subtractMargin, clearCart } from '../../utils/storage';
import { COLORS } from '../../theme';

type Props = BottomTabScreenProps<CustomerTabParamList, 'CustomerCart'>;

const PRODUCTS = [
  { id: 1, name: 'Aquafina', price: 20.0, unit: 'PACK (LITER)', image: '💧' },
  { id: 2, name: 'Bisleri', price: 40.0, unit: 'CAN (LITER)', image: '🧊' },
  { id: 3, name: 'Kinley', price: 25.0, unit: 'PACK (LITER)', image: '💧' },
];

type CartPaymentMethod = 'upi' | 'qr' | 'wallet' | 'cod';

export function CustomerCartScreen({ navigation }: Props) {
  const { session } = useAuth();
  const rootNavigation = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
  const [cart, setCart] = useState(() => getCart());
  const [selectedPayment, setSelectedPayment] = useState<CartPaymentMethod>('upi');
  const [paymentSuccess, setPaymentSuccess] = useState<{ amount: number; balance: number } | null>(null);
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const getProduct = (id: number) => PRODUCTS.find((p) => p.id === id);

  const totalAmount = cart.reduce((sum, item) => {
    const product = getProduct(item.id);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const walletBalance = getMargin(session?.customerId);

  useEffect(() => {
    return () => {
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
    };
  }, []);

  const buildItemOrder = (
    status: 'PENDING' | 'PAID' | 'NOT_PAID',
    method?: 'UPI' | 'COD'
  ) => ({
    id: `IO${Date.now()}`,
    customerId: session?.customerId || 'CUST001',
    customerName: session?.customerName,
    vendorId: 'VENDOR001',
    vendorName: 'OORUNII Store',
    items: cart
      .map((item) => {
        const product = getProduct(item.id);
        return product
          ? { name: product.name, qty: item.qty, price: product.price, unit: product.unit, image: product.image }
          : null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null),
    total: totalAmount,
    status,
    paymentMethod: method,
    createdAt: Date.now(),
  });

  const handleAdd = (productId: number) => {
    setCart((prev) => {
      const exists = prev.find((item) => item.id === productId);
      const next = exists
        ? prev.map((item) => (item.id === productId ? { ...item, qty: item.qty + 1 } : item))
        : [...prev, { id: productId, qty: 1 }];
      saveCart(next);
      return next;
    });
  };

  const handleRemove = (productId: number) => {
    setCart((prev) => {
      const exists = prev.find((item) => item.id === productId);
      if (exists && exists.qty > 1) {
        const next = prev.map((item) => (item.id === productId ? { ...item, qty: item.qty - 1 } : item));
        saveCart(next);
        return next;
      }
      const next = prev.filter((item) => item.id !== productId);
      saveCart(next);
      return next;
    });
  };

  const handleCheckout = () => {
    if (selectedPayment === 'wallet') {
      if (walletBalance < totalAmount) {
        Alert.alert('Insufficient wallet balance!');
        return;
      }
      const newBalance = session?.customerId
        ? subtractMargin(session.customerId, totalAmount)
        : walletBalance;
      saveItemOrder(buildItemOrder('PAID'));
      clearCart();
      setCart([]);
      setPaymentSuccess({ amount: totalAmount, balance: newBalance });
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
      redirectTimer.current = setTimeout(() => {
        navigation.navigate('CustomerOrders');
      }, 1800);
    } else if (selectedPayment === 'qr') {
      if (session?.customerId) {
        subtractMargin(session.customerId, totalAmount);
      }
      const itemOrder = buildItemOrder('PENDING', 'UPI');
      saveItemOrder(itemOrder);
      clearCart();
      setCart([]);
      rootNavigation?.navigate('Pay', {
        mode: 'addfunds',
        amount: String(totalAmount),
        io: itemOrder.id,
      });
    } else if (selectedPayment === 'cod') {
      if (session?.customerId) {
        subtractMargin(session.customerId, totalAmount);
      }
      saveItemOrder(buildItemOrder('NOT_PAID', 'COD'));
      clearCart();
      setCart([]);
      Alert.alert('Order placed with Cash on Delivery!');
      navigation.navigate('CustomerOrders');
    }
  };

  if (cart.length === 0) {
    return (
      <View style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Cart</Text>
        </View>
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🛒</Text>
          <Text style={styles.emptyText}>Your cart is empty</Text>
          <Pressable
            style={({ pressed }) => [styles.browseBtn, pressed && styles.pressed]}
            onPress={() => navigation.navigate('CustomerHome')}
          >
            <Text style={styles.browseText}>Browse Products</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const insufficientWallet = walletBalance < totalAmount;

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Cart</Text>
        <Text style={styles.headerBadge}>
          {totalItems} item{totalItems > 1 ? 's' : ''}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.items}>
          {cart.map((item) => {
            const product = getProduct(item.id);
            if (!product) return null;
            return (
              <View key={item.id} style={styles.itemCard}>
                <View style={styles.itemImage}>
                  <Text style={styles.itemEmoji}>{product.image}</Text>
                </View>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName}>{product.name}</Text>
                  <Text style={styles.itemUnit}>{product.unit}</Text>
                  <Text style={styles.itemPrice}>₹{product.price.toFixed(2)}</Text>
                </View>
                <View style={styles.itemActions}>
                  <View style={styles.qtySelector}>
                    <Pressable style={styles.qtyBtn} onPress={() => handleRemove(item.id)}>
                      <Text style={styles.qtyBtnText}>−</Text>
                    </Pressable>
                    <Text style={styles.qtyValue}>{item.qty}</Text>
                    <Pressable style={styles.qtyBtn} onPress={() => handleAdd(item.id)}>
                      <Text style={styles.qtyBtnText}>+</Text>
                    </Pressable>
                  </View>
                  <Text style={styles.itemTotal}>₹{(product.price * item.qty).toFixed(2)}</Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.summary}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Items ({totalItems})</Text>
            <Text style={styles.summaryValue}>₹{totalAmount.toFixed(2)}</Text>
          </View>
          <View style={[styles.summaryRow, styles.summaryTotal]}>
            <Text style={styles.summaryLabel}>Total</Text>
            <Text style={styles.summaryValue}>₹{totalAmount.toFixed(2)}</Text>
          </View>

          <Text style={styles.payTitle}>Select Payment Method</Text>

          <Pressable style={styles.payOption} disabled>
            <Text style={styles.payIcon}>📱</Text>
            <View style={styles.payDetails}>
              <Text style={styles.payName}>Pay by UPI</Text>
              <Text style={styles.payDesc}>Coming soon</Text>
            </View>
            <Text style={styles.comingSoon}>Coming Soon</Text>
          </Pressable>

          <Pressable
            style={[styles.payOption, selectedPayment === 'qr' && styles.payOptionActive]}
            onPress={() => setSelectedPayment('qr')}
          >
            <Text style={styles.payIcon}>📷</Text>
            <View style={styles.payDetails}>
              <Text style={styles.payName}>Pay via QR Code</Text>
              <Text style={styles.payDesc}>Scan &amp; pay with any UPI app</Text>
            </View>
            <Text style={styles.payCheck}>{selectedPayment === 'qr' ? '✓' : ''}</Text>
          </Pressable>

          <Pressable
            style={[
              styles.payOption,
              selectedPayment === 'wallet' && styles.payOptionActive,
              insufficientWallet && styles.payOptionInsufficient,
            ]}
            onPress={() => setSelectedPayment('wallet')}
          >
            <Text style={styles.payIcon}>💰</Text>
            <View style={styles.payDetails}>
              <Text style={styles.payName}>OORUNII Wallet</Text>
              <Text style={styles.payDesc}>
                Balance: ₹{walletBalance.toFixed(2)}
                {insufficientWallet ? ' - Insufficient balance' : ''}
              </Text>
            </View>
            <Text style={styles.payCheck}>{selectedPayment === 'wallet' ? '✓' : ''}</Text>
          </Pressable>

          <Pressable
            style={[styles.payOption, selectedPayment === 'cod' && styles.payOptionActive]}
            onPress={() => setSelectedPayment('cod')}
          >
            <Text style={styles.payIcon}>💵</Text>
            <View style={styles.payDetails}>
              <Text style={styles.payName}>Cash on Delivery</Text>
              <Text style={styles.payDesc}>Pay when you receive</Text>
            </View>
            <Text style={styles.payCheck}>{selectedPayment === 'cod' ? '✓' : ''}</Text>
          </Pressable>
        </View>
      </ScrollView>

      <View style={styles.checkoutBar}>
        <Pressable
          style={({ pressed }) => [styles.checkoutBtn, pressed && styles.pressed]}
          onPress={handleCheckout}
        >
          <Text style={styles.checkoutIcon}>{selectedPayment === 'cod' ? '💵' : '💳'}</Text>
          <Text style={styles.checkoutText}>
            {selectedPayment === 'cod' ? 'Place Order' : 'Click to Pay'}
          </Text>
        </Pressable>
      </View>

      {paymentSuccess && (
        <View style={styles.overlay}>
          <View style={styles.successCard}>
            <View style={styles.successIcon}>
              <Text style={styles.successCheck}>✓</Text>
            </View>
            <Text style={styles.successTitle}>Payment Successful</Text>
            <Text style={styles.successMessage}>
              ₹{paymentSuccess.amount.toFixed(2)} deducted from OORUNII Wallet
            </Text>
            <View style={styles.successBalance}>
              <Text style={styles.psbLabel}>New Balance</Text>
              <Text style={styles.psbValue}>₹{paymentSuccess.balance.toFixed(2)}</Text>
            </View>
            <Text style={styles.successHint}>Redirecting to your orders...</Text>
          </View>
        </View>
      )}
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
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    paddingTop: 54,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '700',
  },
  headerBadge: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  scroll: {
    padding: 16,
  },
  items: {
    gap: 12,
    marginBottom: 16,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemImage: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#eef0fb',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemEmoji: {
    fontSize: 26,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  itemUnit: {
    fontSize: 11,
    color: COLORS.textFaint,
    marginTop: 1,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 4,
  },
  itemActions: {
    alignItems: 'flex-end',
  },
  qtySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${COLORS.primary}12`,
    borderRadius: 10,
  },
  qtyBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  qtyValue: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    minWidth: 22,
    textAlign: 'center',
  },
  itemTotal: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 6,
  },
  summary: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  summaryTotal: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 4,
    paddingTop: 10,
  },
  summaryLabel: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  payTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 16,
    marginBottom: 10,
  },
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
    backgroundColor: '#ffffff',
  },
  payOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}0d`,
  },
  payOptionInsufficient: {
    opacity: 0.8,
  },
  payIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  payDetails: {
    flex: 1,
  },
  payName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  payDesc: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  comingSoon: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textFaint,
    backgroundColor: '#f1f2f6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  payCheck: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
  },
  checkoutBar: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 24,
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
  },
  checkoutIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  checkoutText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIcon: {
    fontSize: 44,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    color: COLORS.textMuted,
    marginBottom: 18,
  },
  browseBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  browseText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000000aa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    width: '80%',
  },
  successIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  successCheck: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '800',
  },
  successTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
  },
  successMessage: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 6,
    textAlign: 'center',
  },
  successBalance: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    backgroundColor: '#f6f7fb',
    borderRadius: 10,
    padding: 12,
    marginTop: 16,
  },
  psbLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  psbValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.success,
  },
  successHint: {
    fontSize: 12,
    color: COLORS.textFaint,
    marginTop: 14,
  },
  pressed: {
    opacity: 0.85,
  },
});
