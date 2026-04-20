import { create } from 'zustand';
import type { PlaylistDetails } from '../../shared/types';

interface PlaylistStoreState {
  playlists: PlaylistDetails[];
  activePlaylistId: string | null;
  hydrate: () => Promise<void>;
  createPlaylist: (name: string) => Promise<void>;
  renamePlaylist: (playlistId: string, name: string) => Promise<void>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  setActivePlaylist: (playlistId: string | null) => void;
}

export const usePlaylistStore = create<PlaylistStoreState>((set, get) => ({
  playlists: [],
  activePlaylistId: null,
  hydrate: async () => {
    const playlists = await window.api.playlists.getAll();
    set({ playlists });
  },
  createPlaylist: async (name) => {
    const created = await window.api.playlists.create(name);
    set((state) => ({ playlists: [created, ...state.playlists] }));
  },
  renamePlaylist: async (playlistId, name) => {
    const updated = await window.api.playlists.rename(playlistId, name);
    set((state) => ({
      playlists: state.playlists.map((item) => (item.id === updated.id ? updated : item)),
    }));
  },
  deletePlaylist: async (playlistId) => {
    await window.api.playlists.delete(playlistId);
    set((state) => ({
      playlists: state.playlists.filter((item) => item.id !== playlistId),
      activePlaylistId: state.activePlaylistId === playlistId ? null : state.activePlaylistId,
    }));
  },
  addTrackToPlaylist: async (playlistId, trackId) => {
    const updated = await window.api.playlists.addTrack(playlistId, trackId);
    set((state) => ({
      playlists: state.playlists.map((item) => (item.id === updated.id ? updated : item)),
    }));
  },
  removeTrackFromPlaylist: async (playlistId, trackId) => {
    const updated = await window.api.playlists.removeTrack(playlistId, trackId);
    set((state) => ({
      playlists: state.playlists.map((item) => (item.id === updated.id ? updated : item)),
    }));
  },
  setActivePlaylist: (playlistId) => {
    const existing = playlistId ? get().playlists.some((item) => item.id === playlistId) : true;
    if (!existing) {
      set({ activePlaylistId: null });
      return;
    }
    set({ activePlaylistId: playlistId });
  },
}));
