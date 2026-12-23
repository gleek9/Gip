export type SaleUnit =
  | 'pieza'
  | 'kg'
  | 'metro'
  | 'docena'
  | 'caja'
  | 'paquete'
  | 'litro'
  | 'otro';

export const SALE_UNITS: readonly SaleUnit[] = [
  'pieza',
  'kg',
  'metro',
  'docena',
  'caja',
  'paquete',
  'litro',
  'otro',
] as const;

export type SortMode = 'recent' | 'nearest';

export type ThemeMode = 'system' | 'light' | 'dark';

export type FabSide = 'left' | 'right';

export interface Place {
  id: string;
  name: string;
  addressReference: string | null;
  latitude: number | null;
  longitude: number | null;
  coverPhotoUri: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface PlaceWithMeta extends Place {
  productCount: number;
  previewPhotoUris: string[];
}

export interface Tag {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  placeId: string;
  name: string;
  photoUri: string | null;
  currentPrice: number;
  previousPrice: number | null;
  unit: SaleUnit;
  notes: string | null;
  createdAt: number;
  updatedAt: number;
  tags: Tag[];
}

export interface PriceHistoryEntry {
  id: string;
  productId: string;
  price: number;
  recordedAt: number;
}

export interface CreatePlaceInput {
  name: string;
  addressReference?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  coverPhotoUri?: string | null;
}

export interface UpdatePlaceInput {
  name?: string;
  addressReference?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  coverPhotoUri?: string | null;
}

export interface CreateProductInput {
  placeId: string;
  name: string;
  photoUri?: string | null;
  currentPrice: number;
  unit?: SaleUnit;
  notes?: string | null;
  tagIds?: string[];
}

export interface UpdateProductInput {
  placeId?: string;
  name?: string;
  photoUri?: string | null;
  currentPrice?: number;
  unit?: SaleUnit;
  notes?: string | null;
  tagIds?: string[];
}

export interface DeleteResult {
  deletedPhotoUris: string[];
}

export interface UpdatePlaceResult {
  place: Place;
  replacedCoverPhotoUri: string | null;
}

export interface UpdateProductResult {
  product: Product;
  replacedPhotoUri: string | null;
}
