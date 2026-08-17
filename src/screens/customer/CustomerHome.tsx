import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CustomerTabParamList } from '../../navigation/types';
import { useAuth } from '../../auth/AuthContext';
import { getCart, saveCart } from '../../utils/storage';
import { COLORS } from '../../theme';

type Props = BottomTabScreenProps<CustomerTabParamList, 'CustomerHome'>;

const PRODUCTS = [
  { id: 1, name: 'Aquafina', rating: 4.8, price: 20.0, unit: 'PACK (LITER)', image: '💧' },
  { id: 2, name: 'Bisleri', rating: 4.0, price: 40.0, unit: 'CAN (LITER)', image: '🧊' },
  { id: 3, name: 'Kinley', rating: 4.5, price: 25.0, unit: 'PACK (LITER)', image: '💧' },
];

export function CustomerHomeScreen({ navigation }: Props) {
  const { session } = useAuth();
  const [cart, setCart] = useState(() => getCart());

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

  const getQty = (productId: number) => cart.find((item) => item.id === productId)?.qty || 0;
  const totalCartItems = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <View style={styles.vendorInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarIcon}>🏪</Text>
          </View>
          <Text style={styles.vendorName}>{session?.customerName || 'Demo Vendor'}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.banner}>
          <Text style={styles.bannerTag}>FRESH &amp; PURE</Text>
          <Text style={styles.bannerTitle}>HYDRATION STATION</Text>
          <Text style={styles.bannerSubtitle}>STAY HEALTHY, STAY HYDRATED</Text>
        </View>

        <View style={styles.products}>
          {PRODUCTS.map((product) => (
            <View key={product.id} style={styles.productCard}>
              <View style={styles.productInfo}>
                <Text style={styles.productName}>{product.name}</Text>
                <View style={styles.ratingRow}>
                  <Text style={styles.star}>⭐</Text>
                  <Text style={styles.rating}>{product.rating}</Text>
                </View>
                <Text style={styles.productPrice}>₹ {product.price.toFixed(2)}</Text>
                <Text style={styles.productUnit}>{product.unit}</Text>
                {getQty(product.id) > 0 ? (
                  <View style={styles.qtySelector}>
                    <Pressable style={styles.qtyBtn} onPress={() => handleRemove(product.id)}>
                      <Text style={styles.qtyBtnText}>−</Text>
                    </Pressable>
                    <Text style={styles.qtyValue}>{getQty(product.id)}</Text>
                    <Pressable style={styles.qtyBtn} onPress={() => handleAdd(product.id)}>
                      <Text style={styles.qtyBtnText}>+</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Pressable style={styles.addBtn} onPress={() => handleAdd(product.id)}>
                    <Text style={styles.addBtnText}>Add</Text>
                  </Pressable>
                )}
              </View>
              <View style={styles.productImage}>
                <Text style={styles.productEmoji}>{product.image}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {totalCartItems > 0 && (
        <View style={styles.cartBar}>
          <Text style={styles.cartCount}>🛒 {totalCartItems} item{totalCartItems > 1 ? 's' : ''}</Text>
          <Pressable
            style={({ pressed }) => [styles.viewCartBtn, pressed && styles.pressed]}
            onPress={() => navigation.navigate('CustomerCart')}
          >
            <Text style={styles.viewCartText}>View Cart</Text>
          </Pressable>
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
    backgroundColor: COLORS.card,
    paddingTop: 54,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  vendorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarIcon: {
    fontSize: 20,
  },
  vendorName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
  },
  scroll: {
    padding: 16,
  },
  banner: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  bannerTag: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  bannerTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
    marginTop: 6,
  },
  bannerSubtitle: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  products: {
    gap: 12,
  },
  productCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  star: {
    fontSize: 12,
    marginRight: 4,
  },
  rating: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 6,
  },
  productUnit: {
    fontSize: 11,
    color: COLORS.textFaint,
    marginTop: 2,
  },
  qtySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: `${COLORS.primary}12`,
    borderRadius: 10,
  },
  qtyBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  qtyValue: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    minWidth: 24,
    textAlign: 'center',
  },
  addBtn: {
    marginTop: 10,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 8,
    alignSelf: 'flex-start',
  },
  addBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  productImage: {
    width: 70,
    height: 70,
    borderRadius: 12,
    backgroundColor: '#eef0fb',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  productEmoji: {
    fontSize: 36,
  },
  cartBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 24,
  },
  cartCount: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  viewCartBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 22,
    paddingVertical: 10,
  },
  viewCartText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
