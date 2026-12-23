import { create } from 'zustand';

import {
  getFabSideSetting,
  getPrivacyNoteDismissedSetting,
  getThemeModeSetting,
  getUserNameSetting,
  setFabSideSetting,
  setPrivacyNoteDismissedSetting,
  setThemeModeSetting,
  setUserNameSetting,
} from '@/db';
import type { FabSide, ThemeMode } from '@/types';

const MAX_USER_NAME_LENGTH = 40;

interface UiState {
  isQuickAddOpen: boolean;
  quickAddPlaceId: string | null;
  themeMode: ThemeMode;
  userName: string;
  fabSide: FabSide;
  privacyNoteDismissed: boolean;
  openQuickAdd: (placeId?: string | null) => void;
  closeQuickAdd: () => void;
  loadThemeMode: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => void;
  loadUserName: () => Promise<void>;
  setUserName: (name: string) => void;
  loadFabSide: () => Promise<void>;
  setFabSide: (side: FabSide) => void;
  loadPrivacyNoteDismissed: () => Promise<void>;
  dismissPrivacyNote: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  isQuickAddOpen: false,
  quickAddPlaceId: null,
  themeMode: 'system',
  userName: '',
  fabSide: 'right',
  privacyNoteDismissed: true,
  openQuickAdd: (placeId = null) =>
    set({
      isQuickAddOpen: true,
      quickAddPlaceId: placeId ?? null,
    }),
  closeQuickAdd: () =>
    set({
      isQuickAddOpen: false,
      quickAddPlaceId: null,
    }),
  loadThemeMode: async () => {
    try {
      const themeMode = await getThemeModeSetting();
      set({ themeMode });
    } catch {
      // Silencioso si la base de datos aún no está lista.
    }
  },
  setThemeMode: (mode: ThemeMode) => {
    set({ themeMode: mode });
    setThemeModeSetting(mode).catch(() => {
      // Ignora fallo de persistencia en segundo plano.
    });
  },
  loadUserName: async () => {
    try {
      const userName = await getUserNameSetting();
      set({ userName });
    } catch {
      // Silencioso si la base de datos aún no está lista.
    }
  },
  setUserName: (name: string) => {
    const normalized = name.trim().slice(0, MAX_USER_NAME_LENGTH);
    set({ userName: normalized });
    setUserNameSetting(normalized).catch(() => {
      // Ignora fallo de persistencia en segundo plano.
    });
  },
  loadFabSide: async () => {
    try {
      const fabSide = await getFabSideSetting();
      set({ fabSide });
    } catch {
      // Silencioso si la base de datos aún no está lista.
    }
  },
  setFabSide: (side: FabSide) => {
    set({ fabSide: side });
    setFabSideSetting(side).catch(() => {
      // Ignora fallo de persistencia en segundo plano.
    });
  },
  loadPrivacyNoteDismissed: async () => {
    try {
      const privacyNoteDismissed = await getPrivacyNoteDismissedSetting();
      set({ privacyNoteDismissed });
    } catch {
      // Silencioso si la base de datos aún no está lista.
    }
  },
  dismissPrivacyNote: () => {
    set({ privacyNoteDismissed: true });
    setPrivacyNoteDismissedSetting(true).catch(() => {
      // Ignora fallo de persistencia en segundo plano.
    });
  },
}));
