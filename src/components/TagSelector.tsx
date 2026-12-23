import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Check, Plus, X } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

import { useTheme } from '@/hooks/useTheme';
import type { Tag } from '@/types';
import { validateTagName } from '@/utils';

export interface TagSelectorProps {
  tags: Tag[];
  selectedTagIds: string[];
  onToggleTag: (tagId: string) => void;
  onCreateTag: (rawName: string) => Promise<Tag>;
  disabled?: boolean;
}

export function TagSelector({
  tags,
  selectedTagIds,
  onToggleTag,
  onCreateTag,
  disabled = false,
}: TagSelectorProps) {
  const theme = useTheme();
  const [isAdding, setIsAdding] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpenAdd = useCallback(() => {
    setError(null);
    setDraftName('');
    setIsAdding(true);
  }, []);

  const handleCancelAdd = useCallback(() => {
    setError(null);
    setDraftName('');
    setIsAdding(false);
  }, []);

  const handleConfirmAdd = useCallback(async () => {
    if (isCreating || disabled) {
      return;
    }

    const validation = validateTagName(draftName);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setIsCreating(true);
    setError(null);

    try {
      const tag = await onCreateTag(validation.value);
      if (!selectedTagIds.includes(tag.id)) {
        onToggleTag(tag.id);
      }
      setDraftName('');
      setIsAdding(false);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo crear la etiqueta.'
      );
    } finally {
      setIsCreating(false);
    }
  }, [disabled, draftName, isCreating, onCreateTag, onToggleTag, selectedTagIds]);

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.box,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderRadius: theme.radii.md,
            padding: theme.spacing.sm,
          },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scrollContent,
            { gap: theme.spacing.sm },
          ]}
        >
          {tags.map((tag) => {
            const selected = selectedTagIds.includes(tag.id);

            return (
              <Pressable
                key={tag.id}
                onPress={() => onToggleTag(tag.id)}
                disabled={disabled}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected, disabled }}
                accessibilityLabel={`Etiqueta ${tag.name}`}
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
                  numberOfLines={1}
                >
                  {tag.name}
                </Text>
              </Pressable>
            );
          })}

          {!isAdding ? (
            <Pressable
              onPress={handleOpenAdd}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel="Crear nueva etiqueta"
              style={({ pressed }) => [
                styles.addChip,
                {
                  backgroundColor: pressed
                    ? theme.colors.border
                    : theme.colors.surfaceMuted,
                  borderColor: theme.colors.primary,
                  borderRadius: theme.radii.full,
                  paddingHorizontal: theme.spacing.md,
                  opacity: disabled ? 0.6 : 1,
                },
              ]}
            >
              <Plus size={16} color={theme.colors.primary} strokeWidth={2.4} />
              <Text
                style={[
                  theme.typography.label,
                  { color: theme.colors.primary, fontWeight: '600' },
                ]}
              >
                Nueva
              </Text>
            </Pressable>
          ) : null}
        </ScrollView>

        {isAdding ? (
          <View
            style={[
              styles.inlineRow,
              {
                borderTopColor: theme.colors.border,
                marginTop: theme.spacing.sm,
                paddingTop: theme.spacing.sm,
                gap: theme.spacing.sm,
              },
            ]}
          >
            <BottomSheetTextInput
              value={draftName}
              onChangeText={(text) => {
                setDraftName(text);
                if (error) {
                  setError(null);
                }
              }}
              placeholder="Ej. mayoreo, tela, empaque"
              placeholderTextColor={theme.colors.textTertiary}
              returnKeyType="done"
              onSubmitEditing={() => {
                void handleConfirmAdd();
              }}
              autoFocus
              editable={!isCreating && !disabled}
              accessibilityLabel="Nombre de la nueva etiqueta"
              maxLength={40}
              style={[
                styles.inlineInput,
                theme.typography.body,
                {
                  color: theme.colors.textPrimary,
                  backgroundColor: theme.colors.surfaceMuted,
                  borderColor: error ? theme.colors.danger : theme.colors.border,
                  borderRadius: theme.radii.sm,
                  paddingHorizontal: theme.spacing.md,
                },
              ]}
            />

            <Pressable
              onPress={() => {
                void handleConfirmAdd();
              }}
              disabled={isCreating || disabled}
              accessibilityRole="button"
              accessibilityLabel="Confirmar nueva etiqueta"
              style={({ pressed }) => [
                styles.iconAction,
                {
                  backgroundColor: pressed
                    ? theme.colors.primaryPressed
                    : theme.colors.primary,
                  borderRadius: theme.radii.sm,
                  opacity: isCreating || disabled ? 0.7 : 1,
                },
              ]}
            >
              {isCreating ? (
                <ActivityIndicator size="small" color={theme.colors.primaryText} />
              ) : (
                <Check size={18} color={theme.colors.primaryText} strokeWidth={2.5} />
              )}
            </Pressable>

            <Pressable
              onPress={handleCancelAdd}
              disabled={isCreating}
              accessibilityRole="button"
              accessibilityLabel="Cancelar nueva etiqueta"
              style={({ pressed }) => [
                styles.iconAction,
                {
                  backgroundColor: pressed
                    ? theme.colors.border
                    : theme.colors.surfaceMuted,
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                  borderRadius: theme.radii.sm,
                },
              ]}
            >
              <X size={18} color={theme.colors.textSecondary} strokeWidth={2.2} />
            </Pressable>
          </View>
        ) : null}
      </View>

      {tags.length === 0 && !isAdding ? (
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textTertiary, marginTop: theme.spacing.xs },
          ]}
        >
          Toca "+ Nueva" para crear tu primera etiqueta.
        </Text>
      ) : null}

      {error ? (
        <Text
          accessibilityRole="alert"
          style={[
            theme.typography.caption,
            { color: theme.colors.danger, marginTop: theme.spacing.xs },
          ]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  box: {
    borderWidth: 1,
  },
  scrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    minHeight: 44,
    paddingVertical: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 180,
  },
  addChip: {
    minHeight: 44,
    paddingVertical: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  inlineInput: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    paddingVertical: 8,
  },
  iconAction: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
