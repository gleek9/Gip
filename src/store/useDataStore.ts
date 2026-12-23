import { create } from 'zustand';

import {
  createOrGetTag,
  createPlace,
  createProduct,
  deletePlace,
  deleteProduct,
  getAllTags,
  getPlacesWithMeta,
  getProductsByPlace,
  initializeDatabase,
  updatePlace,
  updateProduct,
} from '@/db';
import { getUnitUsageOrder } from '@/db/products';
import { setLastUsedUnitSetting } from '@/db/settings';
import { deleteImageSafely, deleteImagesSafely } from '@/services';
import { SALE_UNITS } from '@/types';
import type {
  CreatePlaceInput,
  CreateProductInput,
  DeleteResult,
  Place,
  PlaceWithMeta,
  Product,
  SaleUnit,
  SortMode,
  Tag,
  UpdatePlaceInput,
  UpdatePlaceResult,
  UpdateProductInput,
  UpdateProductResult,
} from '@/types';

import { useUiStore } from './useUiStore';

interface DataState {
  isInitialized: boolean;
  isLoading: boolean;
  initError: string | null;
  operationError: string | null;
  places: PlaceWithMeta[];
  productsByPlace: Record<string, Product[]>;
  tags: Tag[];
  orderedUnits: SaleUnit[];
  sortMode: SortMode;

  init: () => Promise<void>;
  refreshPlaces: () => Promise<void>;
  loadProductsForPlace: (placeId: string) => Promise<Product[]>;
  refreshTags: () => Promise<void>;
  refreshOrderedUnits: () => Promise<void>;
  setSortMode: (mode: SortMode) => void;
  clearOperationError: () => void;

  addPlace: (input: CreatePlaceInput) => Promise<Place>;
  editPlace: (
    id: string,
    input: UpdatePlaceInput
  ) => Promise<UpdatePlaceResult>;
  removePlace: (id: string) => Promise<DeleteResult>;

  addProduct: (input: CreateProductInput) => Promise<Product>;
  editProduct: (
    id: string,
    input: UpdateProductInput
  ) => Promise<UpdateProductResult>;
  removeProduct: (id: string, placeId: string) => Promise<DeleteResult>;

  ensureTag: (rawName: string) => Promise<Tag>;
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export const useDataStore = create<DataState>((set, get) => ({
  isInitialized: false,
  isLoading: false,
  initError: null,
  operationError: null,
  places: [],
  productsByPlace: {},
  tags: [],
  orderedUnits: [...SALE_UNITS],
  sortMode: 'recent',

  init: async () => {
    if (get().isLoading) {
      return;
    }
    if (get().isInitialized && get().initError === null) {
      return;
    }

    set({ isLoading: true, initError: null });
    try {
      await initializeDatabase();
      const [places, tags, orderedUnits] = await Promise.all([
        getPlacesWithMeta(),
        getAllTags(),
        getUnitUsageOrder(),
        useUiStore.getState().loadThemeMode(),
        useUiStore.getState().loadUserName(),
        useUiStore.getState().loadFabSide(),
        useUiStore.getState().loadPrivacyNoteDismissed(),
      ]);
      set({
        isInitialized: true,
        isLoading: false,
        initError: null,
        places,
        tags,
        orderedUnits,
      });
    } catch (error: unknown) {
      set({
        isInitialized: false,
        isLoading: false,
        initError: getErrorMessage(
          error,
          'Error al inicializar la base de datos.'
        ),
      });
    }
  },

  refreshPlaces: async () => {
    try {
      const places = await getPlacesWithMeta();
      set({ places, operationError: null });
    } catch (error: unknown) {
      const message = getErrorMessage(
        error,
        'No se pudieron cargar los lugares.'
      );
      set({ operationError: message });
      throw error;
    }
  },

  loadProductsForPlace: async (placeId: string) => {
    try {
      const products = await getProductsByPlace(placeId);
      set((state) => ({
        productsByPlace: {
          ...state.productsByPlace,
          [placeId]: products,
        },
        operationError: null,
      }));
      return products;
    } catch (error: unknown) {
      const message = getErrorMessage(
        error,
        'No se pudieron cargar los productos.'
      );
      set({ operationError: message });
      throw error;
    }
  },

  refreshTags: async () => {
    try {
      const tags = await getAllTags();
      set({ tags, operationError: null });
    } catch (error: unknown) {
      const message = getErrorMessage(
        error,
        'No se pudieron cargar las etiquetas.'
      );
      set({ operationError: message });
      throw error;
    }
  },

  refreshOrderedUnits: async () => {
    try {
      const orderedUnits = await getUnitUsageOrder();
      set({ orderedUnits, operationError: null });
    } catch (error: unknown) {
      const message = getErrorMessage(
        error,
        'No se pudo actualizar el orden de las unidades.'
      );
      set({ operationError: message });
      throw error;
    }
  },

  setSortMode: (mode: SortMode) => {
    set({ sortMode: mode });
  },

  clearOperationError: () => {
    set({ operationError: null });
  },

  addPlace: async (input: CreatePlaceInput) => {
    try {
      const place = await createPlace(input);
      await get().refreshPlaces();
      return place;
    } catch (error: unknown) {
      const message = getErrorMessage(error, 'No se pudo crear el lugar.');
      set({ operationError: message });
      throw error;
    }
  },

  editPlace: async (id: string, input: UpdatePlaceInput) => {
    try {
      const result = await updatePlace(id, input);
      if (result.replacedCoverPhotoUri) {
        await deleteImageSafely(result.replacedCoverPhotoUri);
      }
      await get().refreshPlaces();
      return result;
    } catch (error: unknown) {
      const message = getErrorMessage(
        error,
        'No se pudo actualizar el lugar.'
      );
      set({ operationError: message });
      throw error;
    }
  },

  removePlace: async (id: string) => {
    try {
      const result = await deletePlace(id);
      if (result.deletedPhotoUris.length > 0) {
        await deleteImagesSafely(result.deletedPhotoUris);
      }
      set((state) => {
        const nextProductsByPlace = { ...state.productsByPlace };
        delete nextProductsByPlace[id];
        return {
          productsByPlace: nextProductsByPlace,
          places: state.places.filter((place) => place.id !== id),
          operationError: null,
        };
      });
      return result;
    } catch (error: unknown) {
      const message = getErrorMessage(error, 'No se pudo eliminar el lugar.');
      set({ operationError: message });
      throw error;
    }
  },

  addProduct: async (input: CreateProductInput) => {
    try {
      const product = await createProduct(input);
      await setLastUsedUnitSetting(product.unit);
      await Promise.all([
        get().loadProductsForPlace(product.placeId),
        get().refreshPlaces(),
        get().refreshOrderedUnits(),
      ]);
      return product;
    } catch (error: unknown) {
      const message = getErrorMessage(error, 'No se pudo guardar el producto.');
      set({ operationError: message });
      throw error;
    }
  },

  editProduct: async (id: string, input: UpdateProductInput) => {
    try {
      const previousPlaceId = Object.entries(get().productsByPlace).find(
        ([, items]) => items.some((item) => item.id === id)
      )?.[0];

      const result = await updateProduct(id, input);
      if (result.replacedPhotoUri) {
        await deleteImageSafely(result.replacedPhotoUri);
      }
      await setLastUsedUnitSetting(result.product.unit);
      const nextPlaceId = result.product.placeId;

      const tasks: Promise<unknown>[] = [
        get().loadProductsForPlace(nextPlaceId),
        get().refreshPlaces(),
        get().refreshOrderedUnits(),
      ];

      if (previousPlaceId && previousPlaceId !== nextPlaceId) {
        tasks.push(get().loadProductsForPlace(previousPlaceId));
      }

      await Promise.all(tasks);
      return result;
    } catch (error: unknown) {
      const message = getErrorMessage(
        error,
        'No se pudo actualizar el producto.'
      );
      set({ operationError: message });
      throw error;
    }
  },

  removeProduct: async (id: string, placeId: string) => {
    try {
      const result = await deleteProduct(id);
      if (result.deletedPhotoUris.length > 0) {
        await deleteImagesSafely(result.deletedPhotoUris);
      }
      await Promise.all([
        get().loadProductsForPlace(placeId),
        get().refreshPlaces(),
        get().refreshOrderedUnits(),
      ]);
      return result;
    } catch (error: unknown) {
      const message = getErrorMessage(
        error,
        'No se pudo eliminar el producto.'
      );
      set({ operationError: message });
      throw error;
    }
  },

  ensureTag: async (rawName: string) => {
    try {
      const tag = await createOrGetTag(rawName);
      await get().refreshTags();
      return tag;
    } catch (error: unknown) {
      const message = getErrorMessage(error, 'No se pudo crear la etiqueta.');
      set({ operationError: message });
      throw error;
    }
  },
}));
