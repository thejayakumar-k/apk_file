import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../auth/AuthContext';
import { demoCustomers, demoVendors } from '../data/demo';
import { COLORS } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export function LoginScreen({ navigation, route }: Props) {
  const { role } = route.params;
  const { session, login } = useAuth();
  const [customerId, setCustomerId] = useState(demoCustomers[0].id);

  const isVendor = role === 'vendor';

  useEffect(() => {
    if (!isVendor || session?.role === 'vendor') return;
    const vendor = demoVendors[0];
    login({
      role: 'vendor',
      username: vendor.name,
      vendorId: vendor.id,
      vendorName: vendor.name,
    });
  }, [isVendor, session?.role, login]);

  if (isVendor) {
    return null;
  }

  const handleLogin = () => {
    const customer = demoCustomers.find((c) => c.id === customerId);
    login({
      role: 'customer',
      username: customer?.name || 'Customer',
      customerId: customer?.id,
      customerName: customer?.name,
    });
  };

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.brand}>OORUNII</Text>
        <Text style={styles.subtitle}>Customer Login</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.roleIcon}>🛒</Text>
          <Text style={styles.cardTitle}>Customer Sign In</Text>
          <Text style={styles.note}>Select your account to continue.</Text>

          <Text style={styles.label}>Select Customer Account</Text>
          <View style={styles.options}>
            {demoCustomers.map((c) => {
              const active = c.id === customerId;
              return (
                <Pressable
                  key={c.id}
                  style={[styles.option, active && styles.optionActive]}
                  onPress={() => setCustomerId(c.id)}
                >
                  <Text style={[styles.optionText, active && styles.optionTextActive]}>
                    {c.name} ({c.id})
                  </Text>
                  {active && <Text style={styles.optionCheck}>✓</Text>}
                </Pressable>
              );
            })}
          </View>

          <Pressable style={({ pressed }) => [styles.btn, pressed && styles.pressed]} onPress={handleLogin}>
            <Text style={styles.btnText}>Sign In</Text>
          </Pressable>

          <Pressable onPress={() => navigation.goBack()}>
            <Text style={styles.back}>← Back to home</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 20,
  },
  brand: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  roleIcon: {
    fontSize: 30,
    textAlign: 'center',
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 8,
  },
  note: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  label: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginBottom: 8,
  },
  options: {
    gap: 8,
    marginBottom: 20,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  optionActive: {
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}12`,
  },
  optionText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  optionTextActive: {
    color: COLORS.primary,
  },
  optionCheck: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  btn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 15,
  },
  pressed: {
    opacity: 0.85,
  },
  btnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  back: {
    color: COLORS.textMuted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 18,
  },
});
