import { MapPin, Navigation } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CollageThumbnail } from '@/components/CollageThumbnail';
import { useTheme } from '@/hooks/useTheme';
import type { PlaceWithMeta } from '@/types';
import { formatDistance, formatRelativeDate } from '@/utils';

export interface BentoCardProps {
  place: PlaceWithMeta;
  distanceMeters: number | null;
  variant: 'featured' | 'compact';
  onPress: (placeId: string) => void;
}

function formatProductCount(count: number): string {
  if (count <= 0) {
    return 'Sin productos';
  }
  return count === 1 ? '1 producto' : `${count} productos`;
}

function BentoCardComponent({
  place,
  distanceMeters,
  variant,
  onPress,
}: BentoCardProps) {
  const theme = useTheme();
  const cardRadius = theme.radii.card;
  const isFeatured = variant === 'featured';
  const hasPhoto =
    Boolean(place.coverPhotoUri) || place.previewPhotoUris.length > 0;
  const showFloatingAddress =
    isFeatured && Boolean(place.addressReference) && hasPhoto;
  const showInlineAddress =
    Boolean(place.addressReference) && !showFloatingAddress;

  const productCountLabel = formatProductCount(place.productCount);
  const relativeUpdated = formatRelativeDate(place.updatedAt);
  const updatedLabel = relativeUpdated
    ? `Actualizado ${relativeUpdated.toLowerCase()}`
    : null;
  const distanceLabel =
    distanceMeters !== null ? formatDistance(distanceMeters) : null;
  const stackMeta = !isFeatured && distanceLabel !== null;

  const metaSummary =
    isFeatured && updatedLabel
      ? `${productCountLabel} · ${updatedLabel}`
      : productCountLabel;

  const accessibilityLabel = [
    place.name,
    place.addressReference ? place.addressReference : null,
    productCountLabel,
    isFeatured && updatedLabel ? updatedLabel : null,
    distanceLabel ? `a ${distanceLabel}` : null,
  ]
    .filter((part): part is string => part !== null)
    .join(', ');

  return (
    <Pressable
      onPress={() => onPress(place.id)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.card,
        theme.shadows.sm,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: cardRadius,
          opacity: pressed ? 0.92 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
      ]}
    >
      <View
        style={[
          styles.mediaWrapper,
          {
            height: isFeatured ? 176 : 128,
            borderTopLeftRadius: cardRadius - 1,
            borderTopRightRadius: cardRadius - 1,
            backgroundColor: theme.colors.surfaceMuted,
          },
        ]}
      >
        <CollageThumbnail
          coverPhotoUri={place.coverPhotoUri}
          previewPhotoUris={place.previewPhotoUris}
          iconSize={isFeatured ? 36 : 28}
        />

        {showFloatingAddress && place.addressReference ? (
          <View
            style={[
              styles.floatingAddressPill,
              theme.shadows.sm,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.full,
                top: theme.spacing.md,
                left: theme.spacing.md,
                maxWidth: '84%',
                paddingHorizontal: theme.spacing.sm + 2,
                paddingVertical: theme.spacing.xs + 1,
              },
            ]}
          >
            <MapPin
              size={12}
              color={theme.colors.primary}
              strokeWidth={2.2}
            />
            <Text
              numberOfLines={1}
              style={[
                theme.typography.caption,
                styles.floatingAddressText,
                { color: theme.colors.textPrimary },
              ]}
            >
              {place.addressReference}
            </Text>
          </View>
        ) : null}
      </View>

      <View
        style={[
          styles.content,
          {
            paddingHorizontal: isFeatured ? theme.spacing.lg : theme.spacing.md,
            paddingVertical: theme.spacing.md,
          },
        ]}
      >
        <Text
          numberOfLines={isFeatured ? 2 : 1}
          style={[
            theme.typography.subheading,
            { color: theme.colors.textPrimary },
          ]}
        >
          {place.name}
        </Text>

        {showInlineAddress && place.addressReference ? (
          <View
            style={[
              styles.addressRow,
              { marginTop: theme.spacing.xs },
            ]}
          >
            <MapPin
              size={13}
              color={theme.colors.textTertiary}
              strokeWidth={2}
            />
            <Text
              numberOfLines={1}
              style={[
                theme.typography.caption,
                styles.addressText,
                { color: theme.colors.textSecondary },
              ]}
            >
              {place.addressReference}
            </Text>
          </View>
        ) : null}

        <View
          style={[
            stackMeta ? styles.metaColumn : styles.metaRow,
            { marginTop: theme.spacing.sm },
          ]}
        >
          <Text
            numberOfLines={1}
            style={[
              theme.typography.caption,
              styles.productCountText,
              { color: theme.colors.textTertiary },
            ]}
          >
            {metaSummary}
          </Text>

          {distanceLabel ? (
            <View
              style={[
                styles.distancePill,
                {
                  backgroundColor: theme.colors.primarySoft,
                  borderRadius: theme.radii.full,
                  paddingHorizontal: theme.spacing.sm,
                  paddingVertical: 3,
                },
              ]}
            >
              <Navigation
                size={11}
                color={theme.colors.primarySoftText}
                strokeWidth={2.2}
              />
              <Text
                numberOfLines={1}
                style={[
                  theme.typography.caption,
                  styles.distanceText,
                  {
                    color: theme.colors.primarySoftText,
                    marginLeft: 4,
                  },
                ]}
              >
                {distanceLabel}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export const BentoCard = memo(BentoCardComponent);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderWidth: 1,
  },
  mediaWrapper: {
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
  },
  floatingAddressPill: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    gap: 5,
  },
  floatingAddressText: {
    flexShrink: 1,
    fontWeight: '600',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addressText: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaColumn: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 4,
  },
  productCountText: {
    flexShrink: 1,
  },
  distancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  distanceText: {
    fontWeight: '600',
  },
});
