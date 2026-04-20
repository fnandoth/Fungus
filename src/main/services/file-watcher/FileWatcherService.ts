import chokidar, { type FSWatcher } from 'chokidar';

export interface FileWatcherCallbacks {
  onAddOrChange: (filePath: string) => Promise<void>;
  onUnlink: (filePath: string) => Promise<void>;
}

export class FileWatcherService {
  private watcher: FSWatcher | null = null;

  public async watch(paths: string[], callbacks: FileWatcherCallbacks): Promise<void> {
    await this.close();
    this.watcher = chokidar.watch(paths, {
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 250,
        pollInterval: 100,
      },
    });

    this.watcher.on('add', (filePath) => {
      void callbacks.onAddOrChange(filePath);
    });

    this.watcher.on('change', (filePath) => {
      void callbacks.onAddOrChange(filePath);
    });

    this.watcher.on('unlink', (filePath) => {
      void callbacks.onUnlink(filePath);
    });
  }

  public async close(): Promise<void> {
    if (!this.watcher) {
      return;
    }
    await this.watcher.close();
    this.watcher = null;
  }
}
