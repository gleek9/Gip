import { Package } from 'lucide-react-native';
import { memo, useCallback, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { resolveImageSource } from '@/constants/demoAssets';
import { useTheme } from '@/hooks/useTheme';
import type { Theme } from '@/theme';
import type { Product } from '@/types';
import { formatCurrency, formatPriceWithUnit } from '@/utils';

import { PriceBadge } from './PriceBadge';

export interface ProductCardProps {
  product: Product;
  onPress: (product: Product) => void;
  index: number;
}

const MASONRY_HEIGHTS = [148, 184, 164] as const;
const NO_PHOTO_HEIGHT = 88;

function getDeterministicImageHeight(id: string, index: number): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  const bucket = Math.abs(hash + index) % MASONRY_HEIGHTS.length;
  return MASONRY_HEIGHTS[bucket] ?? 164;
}

export const ProductCard = memo(function ProductCard({
  product,
  onPress,
  index,
}: ProductCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const handlePress = useCallback(() => {
    onPress(product);
  }, [onPress, product]);

  const handleImageError = useCallback(() => {
    setFailedUri(product.photoUri);
  }, [product.photoUri]);

  const imageFailed =
    product.photoUri !== null && failedUri === product.photoUri;
  const hasValidPhoto = Boolean(product.photoUri) && !imageFailed;
  const imageHeight = useMemo(
    () => getDeterministicImageHeight(product.id, index),
    [product.id, index],
  );

  const formattedPrice = formatPriceWithUnit(product.currentPrice, product.unit);
  const hasPriceChange =
    product.previousPrice !== null &&
    Number.isFinite(product.previousPrice) &&
    Number.isFinite(product.currentPrice) &&
    product.previousPrice !== product.currentPrice;
  const previousPriceFormatted =
    hasPriceChange && product.previousPrice !== null
      ? formatCurrency(product.previousPrice)
      : null;
  const visibleTags = product.tags.slice(0, 2);
  const extraTagCount = product.tags.length - visibleTags.length;

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${formattedPrice}`}
      accessibilityHint="Toca para editar el producto o ver su historial de precios"
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
    >
      {hasValidPhoto && product.photoUri ? (
        <View style={[styles.mediaWrapper, { height: imageHeight }]}>
          <Image
            source={resolveImageSource(product.photoUri)}
            style={styles.image}
            resizeMode="cover"
            onError={handleImageError}
            accessibilityLabel={`Foto de ${product.name}`}
          />
        </View>
      ) : (
        <View style={styles.placeholderHeader}>
          <View style={styles.placeholderIconCircle}>
            <Package
              size={24}
              color={theme.colors.textTertiary}
              strokeWidth={1.8}
            />
          </View>
        </View>
      )}

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>

        <View style={styles.priceBlock}>
          <Text style={styles.price}>
            {formattedPrice}
          </Text>
          {previousPriceFormatted ? (
            <Text style={styles.previousPrice} numberOfLines={1}>
              Antes {previousPriceFormatted}
            </Text>
          ) : null}
        </View>

        <PriceBadge
          currentPrice={product.currentPrice}
          previousPrice={product.previousPrice}
          compact
          showDirectionLabel
        />

        {visibleTags.length > 0 ? (
          <View style={styles.tagsRow}>
            {visibleTags.map((tag) => (
              <View key={tag.id} style={styles.tagChip}>
                <Text style={styles.tagText} numberOfLines={1}>
                  {tag.name}
                </Text>
              </View>
            ))}
            {extraTagCount > 0 ? (
              <View style={styles.tagChip}>
                <Text style={styles.tagText} numberOfLines={1}>
                  +{extraTagCount}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
});

function createStyles(theme: Theme) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radii.card,
      borderWidth: 1,
      borderColor: theme.colors.border,
      overflow: 'hidden',
      ...theme.shadows.sm,
    },
    cardPressed: {
      opacity: 0.9,
      transform: [{ scale: 0.985 }],
    },
    mediaWrapper: {
      width: '100%',
      backgroundColor: theme.colors.surfaceMuted,
    },
    image: {
      width: '100%',
      height: '100%',
    },
    placeholderHeader: {
      width: '100%',
      height: NO_PHOTO_HEIGHT,
      backgroundColor: theme.colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    placeholderIconCircle: {
      width: 44,
      height: 44,
      borderRadius: theme.radii.full,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    body: {
      padding: theme.spacing.md,
      gap: 6,
    },
    name: {
      ...theme.typography.label,
      color: theme.colors.textPrimary,
      fontWeight: '600',
    },
    priceBlock: {
      gap: 1,
    },
    price: {
      ...theme.typography.price,
      fontSize: 15,
      lineHeight: 20,
      color: theme.colors.textPrimary,
    },
    previousPrice: {
      ...theme.typography.caption,
      fontSize: 11.5,
      lineHeight: 15,
      color: theme.colors.textTertiary,
      textDecorationLine: 'line-through',
      fontVariant: ['tabular-nums'],
    },
    tagsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 4,
      marginTop: 2,
    },
    tagChip: {
      backgroundColor: theme.colors.surfaceMuted,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
      borderRadius: theme.radii.full,
      paddingHorizontal: 8,
      paddingVertical: 2,
      maxWidth: '100%',
    },
    tagText: {
      ...theme.typography.caption,
      color: theme.colors.textSecondary,
    },
  });
}
