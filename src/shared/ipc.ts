import type {
  PlaybackState,
  PlayTrackResult,
  PlaylistDetails,
  QueueState,
  ScanProgress,
  ScanResult,
  Track,
  ViewMode,
} from './types';

export interface PlayHistoryItem {
  trackId: string;
  track: Track;
  playedAt: number;
  progressSeconds: number;
}

export const IPC_CHANNELS = {
  libraryScan: 'library:scan',
  libraryGetTracks: 'library:getTracks',
  librarySelectTrackArtwork: 'library:selectTrackArtwork',
  librarySelectFolder: 'library:selectFolder',
  libraryScanProgress: 'library:scanProgress',

  playlistsGetAll: 'playlists:getAll',
  playlistsCreate: 'playlists:create',
  playlistsRename: 'playlists:rename',
  playlistsDelete: 'playlists:delete',
  playlistsAddTrack: 'playlists:addTrack',
  playlistsRemoveTrack: 'playlists:removeTrack',

  playbackPlayTrack: 'playback:playTrack',
  playbackPause: 'playback:pause',
  playbackResume: 'playback:resume',
  playbackSeek: 'playback:seek',
  playbackSetVolume: 'playback:setVolume',
  playbackGetState: 'playback:getState',
  playbackStateChanged: 'playback:stateChanged',
  playbackReportProgress: 'playback:reportProgress',

  historyGetRecent: 'history:getRecent',
  historyClear: 'history:clear',

  queueSet: 'queue:set',
  queueGetState: 'queue:getState',
  queueNext: 'queue:next',
  queuePrevious: 'queue:previous',
  queueEnqueueNext: 'queue:enqueueNext',
  queueEnqueueEnd: 'queue:enqueueEnd',
  queueClear: 'queue:clear',
  queueToggleShuffle: 'queue:toggleShuffle',
  queueSetRepeat: 'queue:setRepeat',
  queueChanged: 'queue:changed',

  settingsGetViewMode: 'settings:getViewMode',
  settingsSetViewMode: 'settings:setViewMode',
  settingsGetAll: 'settings:getAll',
  settingsChanged: 'settings:changed',
} as const;

export interface WindowApi {
  library: {
    scan(paths: string[]): Promise<ScanResult>;
    getTracks(): Promise<Track[]>;
    selectTrackArtwork(trackId: string): Promise<Track | null>;
    selectFolder(): Promise<string | null>;
    onScanProgress(listener: (payload: ScanProgress) => void): () => void;
  };
  playlists: {
    getAll(): Promise<PlaylistDetails[]>;
    create(name: string): Promise<PlaylistDetails>;
    rename(playlistId: string, name: string): Promise<PlaylistDetails>;
    delete(playlistId: string): Promise<void>;
    addTrack(playlistId: string, trackId: string): Promise<PlaylistDetails>;
    removeTrack(playlistId: string, trackId: string): Promise<PlaylistDetails>;
  };
  playback: {
    playTrack(trackId: string): Promise<PlayTrackResult>;
    pause(): Promise<PlaybackState>;
    resume(): Promise<PlaybackState>;
    seek(seconds: number): Promise<PlaybackState>;
    setVolume(volume: number): Promise<PlaybackState>;
    getState(): Promise<PlaybackState>;
    reportProgress(trackId: string, progressSeconds: number): Promise<void>;
    onStateChanged(listener: (payload: PlaybackState) => void): () => void;
  };
  history: {
    getRecent(): Promise<PlayHistoryItem[]>;
    clear(): Promise<void>;
  };
  queue: {
    set(trackIds: string[], startIndex?: number): Promise<QueueState>;
    getState(): Promise<QueueState>;
    next(): Promise<string | null>;
    previous(): Promise<string | null>;
    enqueueNext(trackId: string): Promise<QueueState>;
    enqueueEnd(trackId: string): Promise<QueueState>;
    clear(): Promise<QueueState>;
    toggleShuffle(): Promise<QueueState>;
    setRepeat(mode: QueueState['repeat']): Promise<QueueState>;
    onChanged(listener: (payload: QueueState) => void): () => void;
  };
  settings: {
    getViewMode(): Promise<ViewMode>;
    setViewMode(mode: ViewMode): Promise<ViewMode>;
    getAll(): Promise<Record<string, string>>;
    onChanged(listener: (payload: Record<string, string>) => void): () => void;
  };
}
