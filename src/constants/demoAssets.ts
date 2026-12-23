import type { ImageSourcePropType } from 'react-native';

export const DEMO_PHOTO_URIS = {
  centralAbastos: 'demo://central-abastos',
  abarrotesDonPepe: 'demo://abarrotes-don-pepe',
  local38Plasticos: 'demo://local-38-plasticos',
  tomateSaladet: 'demo://tomate-saladet',
  aguacateHass: 'demo://aguacate-hass',
} as const;

const DEMO_ASSET_MAP: Record<string, ImageSourcePropType> = {
  [DEMO_PHOTO_URIS.centralAbastos]: require('../../assets/demo/central_abastos.jpg'),
  [DEMO_PHOTO_URIS.abarrotesDonPepe]: require('../../assets/demo/abarrotes_don_pepe.jpg'),
  [DEMO_PHOTO_URIS.local38Plasticos]: require('../../assets/demo/local_38_plasticos.jpg'),
  [DEMO_PHOTO_URIS.tomateSaladet]: require('../../assets/demo/tomate_saladet.jpg'),
  [DEMO_PHOTO_URIS.aguacateHass]: require('../../assets/demo/aguacate_hass.jpg'),
};

export function isDemoAssetUri(uri: string | null | undefined): boolean {
  if (!uri) {
    return false;
  }
  return Object.prototype.hasOwnProperty.call(DEMO_ASSET_MAP, uri);
}

export function resolveImageSource(uri: string): ImageSourcePropType {
  const demoAsset = DEMO_ASSET_MAP[uri];
  if (demoAsset !== undefined) {
    return demoAsset;
  }
  return { uri };
}
