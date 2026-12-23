import { TrendingDown, TrendingUp } from 'lucide-react-native';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import type { Theme } from '@/theme';
import { formatCurrency } from '@/utils';

export interface PriceBadgeProps {
  currentPrice: number;
  previousPrice: number | null;
  compact?: boolean;
  /** Shows explicit "Bajó $X" / "Subió $X" text (used inside place product cards). */
  showDirectionLabel?: boolean;
}

export const PriceBadge = memo(function PriceBadge({
  currentPrice,
  previousPrice,
  compact = false,
  showDirectionLabel = false,
}: PriceBadgeProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  if (
    previousPrice === null ||
    !Number.isFinite(previousPrice) ||
    !Number.isFinite(currentPrice) ||
    previousPrice === currentPrice
  ) {
    return null;
  }

  const diff = currentPrice - previousPrice;
  const isDown = diff < 0;
  const absDiff = Math.abs(diff);
  const formattedDiff = formatCurrency(absDiff);
  const label = showDirectionLabel
    ? isDown
      ? `Bajó ${formattedDiff}`
      : `Subió ${formattedDiff}`
    : isDown
      ? `-${formattedDiff}`
      : `+${formattedDiff}`;

  const accessibilityLabel = isDown
    ? `Bajó ${formattedDiff} desde tu última actualización`
    : `Subió ${formattedDiff} desde tu última actualización`;

  const Icon = isDown ? TrendingDown : TrendingUp;
  const tintColor = isDown ? theme.colors.priceDown : theme.colors.priceUp;
  const bgColor = isDown ? theme.colors.priceDownBg : theme.colors.priceUpBg;
  const borderColor = isDown
    ? theme.isDark
      ? 'rgba(74, 222, 128, 0.28)'
      : 'rgba(21, 128, 61, 0.20)'
    : theme.isDark
      ? 'rgba(252, 165, 165, 0.28)'
      : 'rgba(185, 28, 28, 0.18)';

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.pill,
        compact ? styles.pillCompact : styles.pillRegular,
        { backgroundColor: bgColor, borderColor },
      ]}
    >
      <Icon
        size={compact ? 12 : 14}
        color={tintColor}
        strokeWidth={2.4}
      />
      <Text
        style={[
          compact ? styles.textCompact : styles.textRegular,
          { color: tintColor },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
});

function createStyles(theme: Theme) {
  return StyleSheet.create({
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      borderRadius: theme.radii.full,
      borderWidth: 1,
      gap: 4,
    },
    pillCompact: {
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    pillRegular: {
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    textCompact: {
      ...theme.typography.caption,
      fontFamily: 'PlusJakartaSans_700Bold',
      fontVariant: ['tabular-nums'],
    },
    textRegular: {
      ...theme.typography.caption,
      fontFamily: 'PlusJakartaSans_700Bold',
      fontVariant: ['tabular-nums'],
    },
  });
}
