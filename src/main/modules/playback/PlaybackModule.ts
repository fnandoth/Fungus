import { extname } from 'node:path';
import type { PlaybackState, PlayTrackResult, Track } from '../../../shared/types';
import { AppDatabase } from '../../db/database';
import { FfmpegService } from '../../services/ffmpeg/FfmpegService';
import { toLocalMediaUrl } from '../../utils/localMediaUrl';

const NATIVE_EXTENSIONS = new Set(['.mp3', '.ogg', '.wav', '.m4a', '.aac']);

export class PlaybackModule {
  private state: PlaybackState = {
    currentTrackId: null,
    sourcePath: null,
    sourceUrl: null,
    isPlaying: false,
    volume: 1,
    progressSeconds: 0,
  };

  private readonly preloadCache = new Map<string, string>();

  public constructor(
    private readonly ffmpegService: FfmpegService,
    private readonly db: AppDatabase,
  ) {}

  public async playTrack(track: Track): Promise<PlayTrackResult> {
    const source = await this.prepareSource(track);
    this.state = {
      ...this.state,
      currentTrackId: track.id,
      sourcePath: source.path,
      sourceUrl: toLocalMediaUrl(source.path),
      isPlaying: true,
      progressSeconds: 0,
    };
    return {
      sourcePath: source.path,
      sourceUrl: toLocalMediaUrl(source.path),
      transcoded: source.transcoded,
      state: this.getState(),
    };
  }

  public pause(): PlaybackState {
    this.state.isPlaying = false;
    return this.getState();
  }

  public resume(): PlaybackState {
    this.state.isPlaying = true;
    return this.getState();
  }

  public seek(seconds: number): PlaybackState {
    this.state.progressSeconds = Math.max(0, seconds);
    return this.getState();
  }

  public setVolume(volume: number): PlaybackState {
    this.state.volume = Math.max(0, Math.min(1, volume));
    return this.getState();
  }

  public getState(): PlaybackState {
    return { ...this.state };
  }

  public hydrate(state: PlaybackState): PlaybackState {
    this.state = {
      ...state,
      isPlaying: false,
      volume: Math.max(0, Math.min(1, state.volume)),
      progressSeconds: Math.max(0, state.progressSeconds),
    };
    return this.getState();
  }

  public reportProgress(trackId: string, progressSeconds: number): void {
    this.state.progressSeconds = Math.max(0, progressSeconds);
    this.db.insertHistory(trackId, progressSeconds);
  }

  public async preload(track: Track): Promise<void> {
    if (this.preloadCache.has(track.id)) {
      return;
    }
    const source = await this.prepareSource(track);
    this.preloadCache.set(track.id, source.path);
  }

  private async prepareSource(track: Track): Promise<{ path: string; transcoded: boolean }> {
    const ext = extname(track.path).toLowerCase();
    const preloaded = this.preloadCache.get(track.id);
    if (preloaded) {
      return { path: preloaded, transcoded: preloaded !== track.path };
    }

    if (NATIVE_EXTENSIONS.has(ext)) {
      return { path: track.path, transcoded: false };
    }

    const transcodedPath = await this.ffmpegService.transcodeToMp3(track.path);
    return { path: transcodedPath, transcoded: true };
  }
}
