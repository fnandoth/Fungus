import { create } from 'zustand';
import type { ViewMode } from '../../shared/types';

interface SettingsStoreState {
  viewMode: ViewMode;
  hydrate: () => Promise<void>;
  toggleViewMode: () => Promise<void>;
}

export const useSettingsStore = create<SettingsStoreState>((set, get) => ({
  viewMode: 'desktop',
  hydrate: async () => {
    const mode = await window.api.settings.getViewMode();
    set({ viewMode: mode });
  },
  toggleViewMode: async () => {
    const next = get().viewMode === 'desktop' ? 'mobile' : 'desktop';
    const mode = await window.api.settings.setViewMode(next);
    set({ viewMode: mode });
  },
}));
