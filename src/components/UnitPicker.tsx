import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

import { useTheme } from '@/hooks/useTheme';
import { SALE_UNITS, type SaleUnit } from '@/types';
import { formatUnitLabel } from '@/utils';

export interface UnitPickerProps {
  value: SaleUnit;
  onChange: (unit: SaleUnit) => void;
  units?: readonly SaleUnit[];
  disabled?: boolean;
}

export function UnitPicker({
  value,
  onChange,
  units = SALE_UNITS,
  disabled = false,
}: UnitPickerProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          { gap: theme.spacing.sm },
        ]}
      >
        {units.map((unit) => {
          const selected = unit === value;
          const label = formatUnitLabel(unit);

          return (
            <Pressable
              key={unit}
              onPress={() => onChange(unit)}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled }}
              accessibilityLabel={`Unidad ${label}`}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: selected
                    ? theme.colors.primarySoft
                    : pressed
                      ? theme.colors.border
                      : theme.colors.surfaceMuted,
                  borderColor: selected
                    ? theme.colors.primary
                    : theme.colors.border,
                  borderRadius: theme.radii.full,
                  paddingHorizontal: theme.spacing.md,
                  opacity: disabled ? 0.6 : 1,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.label,
                  {
                    color: selected
                      ? theme.colors.primarySoftText
                      : theme.colors.textPrimary,
                    fontFamily: selected
                      ? 'PlusJakartaSans_600SemiBold'
                      : 'PlusJakartaSans_500Medium',
                  },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  scrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  chip: {
    minHeight: 44,
    paddingVertical: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
