import { Store } from 'lucide-react-native';
import { memo, useEffect, useMemo, useState } from 'react';
import {
  Image,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { resolveImageSource } from '@/constants/demoAssets';
import { useTheme } from '@/hooks/useTheme';

const COLLAGE_GAP = 2;

export interface CollageThumbnailProps {
  coverPhotoUri: string | null;
  previewPhotoUris: readonly string[];
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
}

interface ImageCellProps {
  uri: string;
  iconSize: number;
  backgroundColor: string;
  iconColor: string;
}

function ImageCell({
  uri,
  iconSize,
  backgroundColor,
  iconColor,
}: ImageCellProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  if (failed) {
    return (
      <View style={[styles.cellPlaceholder, { backgroundColor }]}>
        <Store size={iconSize} color={iconColor} strokeWidth={1.6} />
      </View>
    );
  }

  return (
    <Image
      source={resolveImageSource(uri)}
      style={[styles.image, { backgroundColor }]}
      resizeMode="cover"
      onError={() => setFailed(true)}
    />
  );
}

function normalizeUris(uris: readonly string[], limit: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of uris) {
    const trimmed = raw.trim();
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length >= limit) {
      break;
    }
  }

  return result;
}

function CollageThumbnailComponent({
  coverPhotoUri,
  previewPhotoUris,
  style,
  iconSize = 32,
}: CollageThumbnailProps) {
  const theme = useTheme();

  const trimmedCover = useMemo(() => {
    const value = coverPhotoUri?.trim() ?? '';
    return value.length > 0 ? value : null;
  }, [coverPhotoUri]);

  const collageUris = useMemo(
    () => (trimmedCover ? [] : normalizeUris(previewPhotoUris, 4)),
    [trimmedCover, previewPhotoUris]
  );

  const placeholderBg = theme.colors.surfaceMuted;
  const iconColor = theme.colors.textTertiary;
  const dividerColor = theme.colors.surface;
  const smallIconSize = Math.max(18, Math.round(iconSize * 0.65));

  const renderContent = () => {
    if (trimmedCover) {
      return (
        <ImageCell
          key={trimmedCover}
          uri={trimmedCover}
          iconSize={iconSize}
          backgroundColor={placeholderBg}
          iconColor={iconColor}
        />
      );
    }

    const first = collageUris[0];
    const second = collageUris[1];
    const third = collageUris[2];
    const fourth = collageUris[3];

    if (!first) {
      return (
        <View style={[styles.cellPlaceholder, { backgroundColor: placeholderBg }]}>
          <Store size={iconSize} color={iconColor} strokeWidth={1.6} />
        </View>
      );
    }

    if (!second) {
      return (
        <ImageCell
          key={first}
          uri={first}
          iconSize={iconSize}
          backgroundColor={placeholderBg}
          iconColor={iconColor}
        />
      );
    }

    if (!third) {
      return (
        <View style={[styles.row, { backgroundColor: dividerColor }]}>
          <View style={styles.flex}>
            <ImageCell
              key={first}
              uri={first}
              iconSize={smallIconSize}
              backgroundColor={placeholderBg}
              iconColor={iconColor}
            />
          </View>
          <View style={styles.flex}>
            <ImageCell
              key={second}
              uri={second}
              iconSize={smallIconSize}
              backgroundColor={placeholderBg}
              iconColor={iconColor}
            />
          </View>
        </View>
      );
    }

    if (!fourth) {
      return (
        <View style={[styles.row, { backgroundColor: dividerColor }]}>
          <View style={styles.flex}>
            <ImageCell
              key={first}
              uri={first}
              iconSize={smallIconSize}
              backgroundColor={placeholderBg}
              iconColor={iconColor}
            />
          </View>
          <View style={styles.column}>
            <View style={styles.flex}>
              <ImageCell
                key={second}
                uri={second}
                iconSize={smallIconSize}
                backgroundColor={placeholderBg}
                iconColor={iconColor}
              />
            </View>
            <View style={styles.flex}>
              <ImageCell
                key={third}
                uri={third}
                iconSize={smallIconSize}
                backgroundColor={placeholderBg}
                iconColor={iconColor}
              />
            </View>
          </View>
        </View>
      );
    }

    return (
      <View style={[styles.column, { backgroundColor: dividerColor }]}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <ImageCell
              key={first}
              uri={first}
              iconSize={smallIconSize}
              backgroundColor={placeholderBg}
              iconColor={iconColor}
            />
          </View>
          <View style={styles.flex}>
            <ImageCell
              key={second}
              uri={second}
              iconSize={smallIconSize}
              backgroundColor={placeholderBg}
              iconColor={iconColor}
            />
          </View>
        </View>
        <View style={styles.row}>
          <View style={styles.flex}>
            <ImageCell
              key={third}
              uri={third}
              iconSize={smallIconSize}
              backgroundColor={placeholderBg}
              iconColor={iconColor}
            />
          </View>
          <View style={styles.flex}>
            <ImageCell
              key={fourth}
              uri={fourth}
              iconSize={smallIconSize}
              backgroundColor={placeholderBg}
              iconColor={iconColor}
            />
          </View>
        </View>
      </View>
    );
  };

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.container,
        { backgroundColor: placeholderBg },
        style,
      ]}
    >
      {renderContent()}
    </View>
  );
}

export const CollageThumbnail = memo(CollageThumbnailComponent);

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  cellPlaceholder: {
    flex: 1,
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    gap: COLLAGE_GAP,
  },
  column: {
    flex: 1,
    flexDirection: 'column',
    gap: COLLAGE_GAP,
  },
  flex: {
    flex: 1,
  },
});
