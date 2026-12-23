import type { LucideIcon } from 'lucide-react-native';
import { createElement, isValidElement, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

export interface EmptyStateProps {
  icon: LucideIcon | ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

function isLucideComponent(icon: LucideIcon | ReactNode): icon is LucideIcon {
  if (typeof icon === 'function') {
    return true;
  }
  return typeof icon === 'object' && icon !== null && '$$typeof' in icon && !isValidElement(icon);
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const theme = useTheme();

  const renderIcon = () => {
    if (isValidElement(icon)) {
      return icon;
    }
    if (isLucideComponent(icon)) {
      return createElement(icon, {
        size: 32,
        color: theme.colors.primary,
        strokeWidth: 1.8,
      });
    }
    return icon;
  };

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconWrapper,
          {
            backgroundColor: theme.colors.surfaceMuted,
            borderRadius: theme.radii.full,
          },
        ]}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        {renderIcon()}
      </View>

      <Text
        style={[
          theme.typography.heading,
          styles.title,
          { color: theme.colors.textPrimary },
        ]}
      >
        {title}
      </Text>

      <Text
        style={[
          theme.typography.body,
          styles.description,
          { color: theme.colors.textSecondary },
        ]}
      >
        {description}
      </Text>

      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: pressed
                ? theme.colors.primaryPressed
                : theme.colors.primary,
              borderRadius: theme.radii.full,
              marginTop: theme.spacing.xl,
              paddingHorizontal: theme.spacing.xl,
              paddingVertical: theme.spacing.md,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.button,
              { color: theme.colors.primaryText },
            ]}
          >
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 40,
  },
  iconWrapper: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    textAlign: 'center',
    maxWidth: 320,
  },
  button: {
    minHeight: 48,
    minWidth: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
