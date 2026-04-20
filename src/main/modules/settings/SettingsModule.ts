import type { PlaybackState, QueueState, ViewMode } from '../../../shared/types';
import { AppDatabase } from '../../db/database';

const VIEW_MODE_KEY = 'viewMode';
const LIBRARY_PATHS_KEY = 'libraryPaths';

export class SettingsModule {
  public constructor(private readonly db: AppDatabase) {}

  public getViewMode(): ViewMode {
    const raw = this.db.getSetting(VIEW_MODE_KEY);
    if (raw === 'mobile' || raw === 'desktop') {
      return raw;
    }
    return 'desktop';
  }

  public setViewMode(mode: ViewMode): ViewMode {
    this.db.saveSetting(VIEW_MODE_KEY, mode);
    return mode;
  }

  public getLibraryPaths(): string[] {
    const raw = this.db.getSetting(LIBRARY_PATHS_KEY);
    if (!raw) {
      return [];
    }
    try {
      const parsed = JSON.parse(raw) as string[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  public setLibraryPaths(paths: string[]): void {
    this.db.saveSetting(LIBRARY_PATHS_KEY, JSON.stringify(paths));
  }

  public getAll(): Record<string, string> {
    return this.db.getAllSettings();
  }

  public setQueueState(state: QueueState): void {
    this.db.saveQueueState(state);
  }

  public getQueueState(): QueueState | null {
    return this.db.getQueueState();
  }

  public setPlaybackState(state: PlaybackState): void {
    this.db.savePlaybackState(state);
  }

  public getPlaybackState(): PlaybackState | null {
    return this.db.getPlaybackState();
  }
}
