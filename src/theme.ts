export const COLORS = {
  navy: '#1a1a2e',
  navyLight: '#16213e',
  navyCard: '#0f3460',
  primary: '#3b82f6',
  primaryDark: '#2563eb',
  accent: '#e94560',

  bg: '#f4f5fb',
  card: '#ffffff',
  border: '#e4e6f0',
  text: '#1a1a2e',
  textMuted: '#6b7280',
  textFaint: '#9ca3af',

  success: '#2ecc71',
  successDark: '#27ae60',
  danger: '#ff6b6b',
  warning: '#f39c12',
  info: '#3498db',
  expired: '#95a5a6',
  cancelled: '#7f8c8d',
  cod: '#e67e22',

  white: '#ffffff',
  black: '#000000',
};

export const DARK = {
  bg: COLORS.navy,
  card: COLORS.navyLight,
  cardAlt: '#0f3460',
  text: '#f5f6fa',
  textMuted: '#a0a4b8',
  border: '#2a3550',
};

export function hexOpacity(hex: string, alpha: number): string {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}
