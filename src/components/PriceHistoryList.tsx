import { Clock, History } from 'lucide-react-native';
import { memo, useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import type { Theme } from '@/theme';
import type { PriceHistoryEntry, SaleUnit } from '@/types';
import { formatCurrency, formatDateTime, formatUnitLabel } from '@/utils';

import { PriceBadge } from './PriceBadge';

export interface PriceHistoryListProps {
  entries: readonly PriceHistoryEntry[];
  isLoading?: boolean;
  unit: SaleUnit;
}

export const PriceHistoryList = memo(function PriceHistoryList({
  entries,
  isLoading = false,
  unit,
}: PriceHistoryListProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const unitLabel = formatUnitLabel(unit);

  if (isLoading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
        <Text style={styles.stateText}>Cargando historial de precios...</Text>
      </View>
    );
  }

  if (entries.length === 0) {
    return (
      <View style={styles.centerState}>
        <View style={styles.emptyIconCircle}>
          <History
            size={22}
            color={theme.colors.textTertiary}
            strokeWidth={1.8}
          />
        </View>
        <Text style={styles.emptyTitle}>Sin registros aún</Text>
        <Text style={styles.stateText}>
          Aquí aparecerán los cambios de precio que guardes para este producto.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {entries.map((entry, index) => {
        const previousEntry = entries[index + 1] ?? null;
        const isOldest = index === entries.length - 1;
        const isLatest = index === 0;
        const dateLabel = formatDateTime(entry.recordedAt);

        return (
          <View
            key={entry.id}
            style={[
              styles.row,
              index < entries.length - 1 && styles.rowBorder,
            ]}
          >
            <View style={styles.rowLeft}>
              <View style={styles.priceLine}>
                <Text style={styles.priceText}>
                  {formatCurrency(entry.price)}
                </Text>
                <Text style={styles.unitText}>/ {unitLabel}</Text>
                {isLatest ? (
                  <View style={styles.currentPill}>
                    <Text style={styles.currentPillText}>Actual</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.dateLine}>
                <Clock
                  size={12}
                  color={theme.colors.textTertiary}
                  strokeWidth={2}
                />
                <Text style={styles.dateText}>{dateLabel}</Text>
              </View>
            </View>

            <View style={styles.rowRight}>
              {isOldest ? (
                <View style={styles.initialPill}>
                  <Text style={styles.initialPillText}>Inicial</Text>
                </View>
              ) : previousEntry ? (
                <PriceBadge
                  currentPrice={entry.price}
                  previousPrice={previousEntry.price}
                />
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
});

function createStyles(theme: Theme) {
  return StyleSheet.create({
    centerState: {
      paddingVertical: theme.spacing.xxxl,
      paddingHorizontal: theme.spacing.lg,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    emptyIconCircle: {
      width: 48,
      height: 48,
      borderRadius: theme.radii.full,
      backgroundColor: theme.colors.surfaceMuted,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: theme.spacing.xs,
    },
    emptyTitle: {
      ...theme.typography.subheading,
      color: theme.colors.textPrimary,
      textAlign: 'center',
    },
    stateText: {
      ...theme.typography.body,
      fontSize: 14,
      color: theme.colors.textSecondary,
      textAlign: 'center',
      maxWidth: 280,
    },
    list: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radii.card,
      borderWidth: 1,
      borderColor: theme.colors.border,
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.md,
    },
    rowBorder: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.border,
    },
    rowLeft: {
      flex: 1,
      gap: 4,
    },
    priceLine: {
      flexDirection: 'row',
      alignItems: 'baseline',
      flexWrap: 'wrap',
      gap: 4,
    },
    priceText: {
      ...theme.typography.price,
      color: theme.colors.textPrimary,
    },
    unitText: {
      ...theme.typography.caption,
      color: theme.colors.textSecondary,
    },
    currentPill: {
      backgroundColor: theme.colors.surfaceMuted,
      borderRadius: theme.radii.full,
      paddingHorizontal: 8,
      paddingVertical: 2,
      marginLeft: 4,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
    },
    currentPillText: {
      ...theme.typography.caption,
      color: theme.isDark ? theme.colors.primary : theme.colors.primaryPressed,
      fontWeight: '600',
    },
    dateLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    dateText: {
      ...theme.typography.caption,
      color: theme.colors.textSecondary,
    },
    rowRight: {
      alignItems: 'flex-end',
      justifyContent: 'center',
    },
    initialPill: {
      backgroundColor: theme.colors.surfaceMuted,
      borderRadius: theme.radii.full,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
    },
    initialPillText: {
      ...theme.typography.caption,
      color: theme.colors.textSecondary,
      fontWeight: '600',
    },
  });
}
