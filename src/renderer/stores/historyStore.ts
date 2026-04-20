import { create } from 'zustand';
import type { PlayHistoryItem } from '../../shared/ipc';

interface HistoryState {
  items: PlayHistoryItem[];
  isLoading: boolean;
  loadRecent: () => Promise<void>;
  clear: () => Promise<void>;
}

export const useHistoryStore = create<HistoryState>((set) => ({
  items: [],
  isLoading: false,

  loadRecent: async () => {
    set({ isLoading: true });
    try {
      const items = await window.api.history.getRecent();
      set({ items });
    } catch (error) {
      console.error('Failed to load history:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  clear: async () => {
    try {
      await window.api.history.clear();
      set({ items: [] });
    } catch (error) {
      console.error('Failed to clear history:', error);
    }
  },
}));
