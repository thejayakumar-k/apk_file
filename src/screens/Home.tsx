import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { COLORS } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export function HomeScreen({ navigation }: Props) {
  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.brand}>OORUNII</Text>
        <Text style={styles.subtitle}>UPI Payment Platform</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.welcome}>Welcome! Choose how you want to sign in.</Text>

        <Pressable
          style={({ pressed }) => [styles.roleCard, styles.vendorCard, pressed && styles.pressed]}
          onPress={() => navigation.navigate('Login', { role: 'vendor' })}
        >
          <Text style={styles.roleIcon}>🛍️</Text>
          <Text style={styles.roleTitle}>Vendor Login</Text>
          <Text style={styles.roleDesc}>Manage your orders and verify payments</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.roleCard, styles.customerCard, pressed && styles.pressed]}
          onPress={() => navigation.navigate('Login', { role: 'customer' })}
        >
          <Text style={styles.roleIcon}>🛒</Text>
          <Text style={styles.roleTitle}>Customer Login</Text>
          <Text style={styles.roleDesc}>View your orders and make payments</Text>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Need help? Contact us at support@oorunii.com</Text>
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
    paddingTop: 80,
    paddingBottom: 20,
  },
  brand: {
    fontSize: 34,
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
    paddingTop: 24,
  },
  welcome: {
    color: COLORS.text,
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 20,
  },
  roleCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  vendorCard: {},
  customerCard: {},
  pressed: {
    opacity: 0.85,
  },
  roleIcon: {
    fontSize: 28,
  },
  roleTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 8,
  },
  roleDesc: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: 4,
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
});
