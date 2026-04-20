import { create } from 'zustand';
import type { ScanProgress, Track } from '../../shared/types';

interface LibraryStoreState {
  tracks: Track[];
  scanProgress: ScanProgress | null;
  hydrate: () => Promise<void>;
  scanPaths: (paths: string[]) => Promise<void>;
  selectTrackArtwork: (trackId: string) => Promise<void>;
}

export const useLibraryStore = create<LibraryStoreState>((set) => ({
  tracks: [],
  scanProgress: null,
  hydrate: async () => {
    const tracks = await window.api.library.getTracks();
    set({ tracks });
  },
  scanPaths: async (paths) => {
    const dispose = window.api.library.onScanProgress((scanProgress) => {
      set({ scanProgress });
    });
    await window.api.library.scan(paths);
    dispose();
    const tracks = await window.api.library.getTracks();
    set({ tracks, scanProgress: null });
  },
  selectTrackArtwork: async (trackId) => {
    const updatedTrack = await window.api.library.selectTrackArtwork(trackId);
    if (!updatedTrack) {
      return;
    }
    set((state) => ({
      tracks: state.tracks.map((track) => (track.id === updatedTrack.id ? updatedTrack : track)),
    }));
  },
}));
