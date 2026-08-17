import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../theme';

interface PaymentTimerProps {
  timeLeft: number;
  formattedTime: string;
  isExpired: boolean;
  sessionMinutes: number;
  compact?: boolean;
}

export function PaymentTimer({
  timeLeft,
  formattedTime,
  isExpired,
  sessionMinutes,
  compact = false,
}: PaymentTimerProps) {
  const isUrgent = timeLeft <= 60 && timeLeft > 0;
  const progress = Math.max(0, Math.min(100, (timeLeft / (sessionMinutes * 60)) * 100));

  if (compact) {
    return (
      <View
        style={[
          styles.compact,
          isExpired ? styles.expiredBg : null,
          isUrgent ? styles.urgentBg : null,
        ]}
      >
        <Text style={styles.compactLabel}>⏱️ Session</Text>
        <Text style={[styles.compactValue, isUrgent ? styles.urgentText : null]}>
          {isExpired ? 'Expired' : formattedTime}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, isExpired ? styles.expiredBg : null, isUrgent ? styles.urgentBg : null]}>
      <View style={styles.header}>
        <Text style={styles.icon}>⏱️</Text>
        <Text style={styles.label}>Payment Session</Text>
      </View>

      {!isExpired ? (
        <>
          <View style={styles.display}>
            <Text style={styles.value}>{formattedTime}</Text>
            <Text style={styles.unit}>remaining</Text>
          </View>

          <View style={styles.progress}>
            <View style={[styles.progressBar, { width: `${progress}%` }]} />
          </View>

          {isUrgent && <Text style={styles.warning}>⚠️ Less than 1 minute remaining!</Text>}
        </>
      ) : (
        <View style={styles.expired}>
          <Text style={styles.expiredIcon}>⏰</Text>
          <Text style={styles.expiredText}>Payment session expired</Text>
          <Text style={styles.expiredSubtext}>
            You can restart the payment session if you still need to complete this payment.
          </Text>
        </View>
      )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  icon: {
    fontSize: 16,
    marginRight: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  display: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginVertical: 6,
  },
  value: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  unit: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginLeft: 6,
  },
  progress: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  warning: {
    marginTop: 8,
    color: COLORS.warning,
    fontSize: 13,
    fontWeight: '600',
  },
  expired: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  expiredIcon: {
    fontSize: 24,
  },
  expiredText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 6,
  },
  expiredSubtext: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  compact: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  compactLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginRight: 6,
  },
  compactValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  urgentBg: {
    backgroundColor: `${COLORS.warning}33`,
  },
  urgentText: {
    color: COLORS.warning,
  },
  expiredBg: {
    backgroundColor: `${COLORS.expired}22`,
  },
});
