export type ViewMode = 'desktop' | 'mobile';
export type RepeatMode = 'off' | 'one' | 'all';

export interface Track {
  id: string;
  path: string;
  fileUrl?: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  codec: string;
  bitrate: number;
  mtime: number;
  hash: string;
  artworkPath?: string;
  artworkUrl?: string;
}

export interface Playlist {
  id: string;
  name: string;
  created_at: number;
}

export interface PlaylistDetails extends Playlist {
  trackIds: string[];
}

export interface PlaybackState {
  currentTrackId: string | null;
  sourcePath: string | null;
  sourceUrl: string | null;
  isPlaying: boolean;
  volume: number;
  progressSeconds: number;
}

export interface QueueState {
  queue: string[];
  currentIndex: number;
  shuffle: boolean;
  repeat: RepeatMode;
  history: string[];
}

export interface ScanProgress {
  processed: number;
  total: number;
  currentPath: string;
}

export interface ScanResult {
  scanned: number;
  added: number;
}

export interface PlayTrackResult {
  sourcePath: string;
  sourceUrl: string;
  transcoded: boolean;
  state: PlaybackState;
}
