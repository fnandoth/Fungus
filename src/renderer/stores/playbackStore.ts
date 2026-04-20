import { create } from 'zustand';
import type { PlaybackState, QueueState, RepeatMode, Track } from '../../shared/types';
import { useLibraryStore } from './libraryStore';

const audio = new Audio();
audio.preload = 'auto';

interface PlaybackStoreState extends PlaybackState {
  durationSeconds: number;
  queueState: QueueState;
  error: string | null;
  init: () => Promise<void>;
  setQueue: (trackIds: string[], startIndex?: number) => Promise<void>;
  playTrack: (track: Track) => Promise<void>;
  playTrackById: (trackId: string) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  seek: (seconds: number) => Promise<void>;
  setVolume: (volume: number) => Promise<void>;
  playNext: () => Promise<void>;
  playPrevious: () => Promise<void>;
  enqueueNext: (trackId: string) => Promise<void>;
  enqueueEnd: (trackId: string) => Promise<void>;
  clearQueue: () => Promise<void>;
  toggleShuffle: () => Promise<void>;
  toggleLoopOne: () => Promise<void>;
  toggleLoopAll: () => Promise<void>;
}

const EMPTY_QUEUE: QueueState = {
  queue: [],
  currentIndex: 0,
  shuffle: false,
  repeat: 'off',
  history: [],
};

export const usePlaybackStore = create<PlaybackStoreState>((set, get) => {
  const attachAudioListeners = (): void => {
    audio.addEventListener('timeupdate', () => {
      const currentTrackId = get().currentTrackId;
      const progress = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      set({ progressSeconds: progress, durationSeconds: duration });
      if (currentTrackId) {
        void window.api.playback.reportProgress(currentTrackId, progress);
      }
    });

    audio.addEventListener('loadedmetadata', () => {
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      set({ durationSeconds: duration });
    });

    audio.addEventListener('ended', () => {
      void get().playNext();
    });
  };

  return {
    currentTrackId: null,
    sourcePath: null,
    sourceUrl: null,
    isPlaying: false,
    volume: 1,
    progressSeconds: 0,
    durationSeconds: 0,
    queueState: EMPTY_QUEUE,
    error: null,
    init: async () => {
      if ((audio as unknown as { __initialized?: boolean }).__initialized) {
        return;
      }

      const state = await window.api.playback.getState();
      const queueState = await window.api.queue.getState();
      audio.volume = state.volume;
      if (state.sourceUrl) {
        audio.src = state.sourceUrl;
        const restoreTime = Math.max(0, state.progressSeconds);
        const onMeta = (): void => {
          audio.currentTime = restoreTime;
          audio.removeEventListener('loadedmetadata', onMeta);
        };
        audio.addEventListener('loadedmetadata', onMeta);
      }

      attachAudioListeners();
      (audio as unknown as { __initialized?: boolean }).__initialized = true;

      const disposePlayback = window.api.playback.onStateChanged((payload) => {
        set(payload);
      });
      const disposeQueue = window.api.queue.onChanged((payload) => {
        set({ queueState: payload });
      });
      const disposeOnReload = (): void => {
        disposePlayback();
        disposeQueue();
      };
      window.addEventListener('beforeunload', disposeOnReload, { once: true });

      set({ ...state, queueState });
    },
    setQueue: async (trackIds, startIndex) => {
      const queueState = await window.api.queue.set(trackIds, startIndex);
      set({ queueState });
    },
    playTrack: async (track) => {
      try {
        const result = await window.api.playback.playTrack(track.id);
        audio.src = result.sourceUrl;
        audio.currentTime = 0;
        audio.volume = result.state.volume;
        await audio.play();
        set({
          ...result.state,
          durationSeconds: Number.isFinite(audio.duration) ? audio.duration : 0,
          error: null,
        });
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Playback error' });
      }
    },
    playTrackById: async (trackId) => {
      const track = useLibraryStore.getState().tracks.find((item) => item.id === trackId);
      if (!track) {
        return;
      }
      await get().playTrack(track);
    },
    pause: async () => {
      audio.pause();
      const state = await window.api.playback.pause();
      set(state);
    },
    resume: async () => {
      await audio.play();
      const state = await window.api.playback.resume();
      set(state);
    },
    seek: async (seconds) => {
      audio.currentTime = Math.max(0, seconds);
      const state = await window.api.playback.seek(audio.currentTime);
      set({
        ...state,
        durationSeconds: Number.isFinite(audio.duration) ? audio.duration : get().durationSeconds,
      });
    },
    setVolume: async (volume) => {
      audio.volume = Math.max(0, Math.min(1, volume));
      const state = await window.api.playback.setVolume(audio.volume);
      set(state);
    },
    playNext: async () => {
      const nextTrackId = await window.api.queue.next();
      if (!nextTrackId) {
        audio.pause();
        set({ isPlaying: false });
        return;
      }
      await get().playTrackById(nextTrackId);
    },
    playPrevious: async () => {
      const previousTrackId = await window.api.queue.previous();
      if (!previousTrackId) {
        return;
      }
      await get().playTrackById(previousTrackId);
    },
    enqueueNext: async (trackId) => {
      const queueState = await window.api.queue.enqueueNext(trackId);
      set({ queueState });
      if (get().currentTrackId === null) {
        await get().playTrackById(trackId);
      }
    },
    enqueueEnd: async (trackId) => {
      const queueState = await window.api.queue.enqueueEnd(trackId);
      set({ queueState });
      if (get().currentTrackId === null) {
        await get().playTrackById(trackId);
      }
    },
    clearQueue: async () => {
      const queueState = await window.api.queue.clear();
      set({ queueState });
    },
    toggleShuffle: async () => {
      const queueState = await window.api.queue.toggleShuffle();
      set({ queueState });
    },
    toggleLoopOne: async () => {
      const repeatMode: RepeatMode = get().queueState.repeat === 'one' ? 'off' : 'one';
      const queueState = await window.api.queue.setRepeat(repeatMode);
      set({ queueState });
    },
    toggleLoopAll: async () => {
      const repeatMode: RepeatMode = get().queueState.repeat === 'all' ? 'off' : 'all';
      const queueState = await window.api.queue.setRepeat(repeatMode);
      set({ queueState });
    },
  };
});
