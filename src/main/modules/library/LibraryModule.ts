import { readFile, readdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import type { ScanProgress, ScanResult, Track } from '../../../shared/types';
import { AppDatabase } from '../../db/database';
import { ArtworkCacheModule } from '../artwork-cache/ArtworkCacheModule';
import { SettingsModule } from '../settings/SettingsModule';
import { FileWatcherService } from '../../services/file-watcher/FileWatcherService';
import { MetadataService } from '../../services/metadata/MetadataService';
import { ArtworkLookupService } from '../../services/artwork/ArtworkLookupService';

const SUPPORTED_EXTENSIONS = new Set(['.mp3', '.flac', '.ogg', '.wav', '.m4a', '.aac']);

export class LibraryModule {
  public constructor(
    private readonly db: AppDatabase,
    private readonly settingsModule: SettingsModule,
    private readonly metadataService: MetadataService,
    private readonly fileWatcherService: FileWatcherService,
    private readonly artworkCacheModule: ArtworkCacheModule,
    private readonly artworkLookupService: ArtworkLookupService,
    private readonly onScanProgress: (progress: ScanProgress) => void,
  ) {}

  public async scan(paths: string[]): Promise<ScanResult> {
    this.settingsModule.setLibraryPaths(paths);
    const allFiles = await this.collectAudioFiles(paths);
    let processed = 0;
    let added = 0;

    for (const filePath of allFiles) {
      try {
        const { track, picture } = await this.metadataService.parseTrack(filePath);
        const artworkPath = await this.resolveArtworkPath(track, picture);
        this.db.upsertTrack({
          ...track,
          artworkPath,
        });
        added += 1;
      } catch {
        // Skip unreadable files.
      }

      processed += 1;
      this.onScanProgress({
        processed,
        total: allFiles.length,
        currentPath: filePath,
      });

      if (processed % 25 === 0) {
        await new Promise<void>((resolve) => setImmediate(resolve));
      }
    }

    await this.fileWatcherService.watch(paths, {
      onAddOrChange: async (filePath) => {
        if (!this.isSupportedAudioFile(filePath)) {
          return;
        }
        try {
          const { track, picture } = await this.metadataService.parseTrack(filePath);
          const artworkPath = await this.resolveArtworkPath(track, picture);
          this.db.upsertTrack({ ...track, artworkPath });
        } catch {
          // No-op.
        }
      },
      onUnlink: async () => {
        // Kept simple in MVP.
      },
    });

    return {
      scanned: allFiles.length,
      added,
    };
  }

  public async bootstrapWatchersFromSettings(): Promise<void> {
    const paths = this.settingsModule.getLibraryPaths();
    if (paths.length === 0) {
      return;
    }

    await this.fileWatcherService.watch(paths, {
      onAddOrChange: async (filePath) => {
        if (!this.isSupportedAudioFile(filePath)) {
          return;
        }
        const { track, picture } = await this.metadataService.parseTrack(filePath);
        const artworkPath = await this.resolveArtworkPath(track, picture);
        this.db.upsertTrack({ ...track, artworkPath });
      },
      onUnlink: async () => {
        // Kept simple in MVP.
      },
    });
  }

  public getTracks(): Track[] {
    return this.db.getTracks();
  }

  public getTrack(trackId: string): Track | null {
    return this.db.getTrackById(trackId);
  }

  public async setTrackArtworkFromFile(trackId: string, imagePath: string): Promise<Track> {
    const current = this.db.getTrackById(trackId);
    if (!current) {
      throw new Error(`Track ${trackId} not found`);
    }

    const imageBuffer = await readFile(imagePath);
    const artworkPath = await this.artworkCacheModule.cacheArtwork(trackId, imageBuffer);
    if (!artworkPath) {
      throw new Error('Could not cache selected artwork');
    }

    this.db.upsertTrack({
      ...current,
      artworkPath,
    });

    const updated = this.db.getTrackById(trackId);
    if (!updated) {
      throw new Error(`Track ${trackId} could not be reloaded after artwork update`);
    }
    return updated;
  }

  private async collectAudioFiles(paths: string[]): Promise<string[]> {
    const result: string[] = [];
    for (const rootPath of paths) {
      await this.walkDirectory(rootPath, result);
    }
    return result;
  }

  private async walkDirectory(dirPath: string, output: string[]): Promise<void> {
    let entries: Array<{ name: string; isDirectory: () => boolean; isFile: () => boolean }>;
    try {
      entries = await readdir(dirPath, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const fullPath = join(dirPath, entry.name);
      if (entry.isDirectory()) {
        await this.walkDirectory(fullPath, output);
        continue;
      }
      if (entry.isFile() && this.isSupportedAudioFile(fullPath)) {
        output.push(fullPath);
      }
    }
  }

  private isSupportedAudioFile(filePath: string): boolean {
    return SUPPORTED_EXTENSIONS.has(extname(filePath).toLowerCase());
  }

  private async resolveArtworkPath(track: Track, picture?: Buffer): Promise<string | undefined> {
    const existingTrack = this.db.getTrackById(track.id);
    if (existingTrack?.artworkPath) {
      return existingTrack.artworkPath;
    }

    const imageBuffer = picture ?? (await this.artworkLookupService.findArtwork(track));
    return this.artworkCacheModule.cacheArtwork(track.id, imageBuffer);
  }

  public getRecentHistory(): Array<{ trackId: string; track: Track; playedAt: number; progressSeconds: number }> {
    const history = this.db.getRecentHistory();
    return history
      .map((item) => {
        const track = this.db.getTrackById(item.trackId);
        return track ? { ...item, track } : null;
      })
      .filter((item): item is { trackId: string; track: Track; playedAt: number; progressSeconds: number } => item !== null);
  }

  public clearHistory(): void {
    this.db.clearHistory();
  }
}
