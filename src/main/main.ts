import { app, BrowserWindow, dialog, protocol } from 'electron';
import { createReadStream } from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { Readable } from 'node:stream';
import { AppDatabase } from './db/database';
import { registerIpcHandlers } from './ipc/registerHandlers';
import { ArtworkCacheModule } from './modules/artwork-cache/ArtworkCacheModule';
import { LibraryModule } from './modules/library/LibraryModule';
import { PlaylistModule } from './modules/playlist/PlaylistModule';
import { PlaybackModule } from './modules/playback/PlaybackModule';
import { QueueModule } from './modules/queue/QueueModule';
import { SettingsModule } from './modules/settings/SettingsModule';
import { FfmpegService } from './services/ffmpeg/FfmpegService';
import { FileWatcherService } from './services/file-watcher/FileWatcherService';
import { MetadataService } from './services/metadata/MetadataService';
import { ArtworkLookupService } from './services/artwork/ArtworkLookupService';
import { IPC_CHANNELS } from '../shared/ipc';
import { fromLocalMediaUrl } from './utils/localMediaUrl';

declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string | undefined;
declare const MAIN_WINDOW_VITE_NAME: string;

let database: AppDatabase | null = null;

const CONTENT_TYPES: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.aac': 'audio/aac',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function getContentType(filePath: string): string {
  return CONTENT_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
}

function getHeaderValue(headers: Headers, name: string): string | null {
  return headers.get(name);
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'local-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      corsEnabled: true,
    },
  },
]);

async function createMainWindow(): Promise<BrowserWindow> {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 400,
    minHeight: 700,
    backgroundColor: '#09090b',
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    await mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    await mainWindow.loadFile(join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
  }

  return mainWindow;
}

app.whenReady().then(async () => {
  protocol.handle('local-media', async (request) => {
    const requestedPath = fromLocalMediaUrl(new URL(request.url));
    if (!requestedPath) {
      return new Response('Invalid media URL', { status: 400 });
    }

    const fileStat = await stat(requestedPath);
    const fileSize = fileStat.size;
    const contentType = getContentType(requestedPath);
    const rangeHeader = getHeaderValue(request.headers, 'range');
    if (!rangeHeader) {
      const stream = createReadStream(requestedPath);
      return new Response(Readable.toWeb(stream) as ReadableStream, {
        status: 200,
        headers: {
          'Accept-Ranges': 'bytes',
          'Content-Length': String(fileSize),
          'Content-Type': contentType,
          'Cache-Control': 'no-cache',
        },
      });
    }

    const [startRaw, endRaw] = rangeHeader.replace('bytes=', '').split('-');
    const start = Number.parseInt(startRaw, 10);
    const end = endRaw ? Number.parseInt(endRaw, 10) : fileSize - 1;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end < start || start >= fileSize) {
      return new Response(null, {
        status: 416,
        headers: {
          'Content-Range': `bytes */${fileSize}`,
          'Accept-Ranges': 'bytes',
        },
      });
    }

    const boundedEnd = Math.min(end, fileSize - 1);
    const chunkSize = boundedEnd - start + 1;
    const stream = createReadStream(requestedPath, { start, end: boundedEnd });
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      status: 206,
      headers: {
        'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${start}-${boundedEnd}/${fileSize}`,
        'Content-Length': String(chunkSize),
        'Content-Type': contentType,
        'Cache-Control': 'no-cache',
      },
    });
  });

  const dataDir = app.getPath('userData');
  const cacheDir = join(dataDir, 'cache');
  const artworkDir = join(cacheDir, 'artwork');
  const transcodeDir = join(cacheDir, 'transcoded');
  await mkdir(cacheDir, { recursive: true });

  database = new AppDatabase(join(dataDir, 'player.db'));
  const settingsModule = new SettingsModule(database);
  const queueModule = new QueueModule();
  const ffmpegService = new FfmpegService(transcodeDir);
  const playbackModule = new PlaybackModule(ffmpegService, database);
  const playlistModule = new PlaylistModule(database);
  const metadataService = new MetadataService();
  const fileWatcherService = new FileWatcherService();
  const artworkLookupService = new ArtworkLookupService();
  const artworkCacheModule = new ArtworkCacheModule(artworkDir);

  const persistedQueueState = settingsModule.getQueueState();
  if (persistedQueueState) {
    queueModule.hydrate(persistedQueueState);
  }
  const persistedPlaybackState = settingsModule.getPlaybackState();
  if (persistedPlaybackState) {
    playbackModule.hydrate(persistedPlaybackState);
  }

  const mainWindow = await createMainWindow();
  const libraryModule = new LibraryModule(
    database,
    settingsModule,
    metadataService,
    fileWatcherService,
    artworkCacheModule,
    artworkLookupService,
    (progress) => mainWindow.webContents.send(IPC_CHANNELS.libraryScanProgress, progress),
  );

  registerIpcHandlers({
    mainWindow,
    libraryModule,
    playlistModule,
    playbackModule,
    queueModule,
    settingsModule,
  });

  await libraryModule.bootstrapWatchersFromSettings();

  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.on('did-fail-load', async () => {
      const response = await dialog.showMessageBox(mainWindow, {
        message: 'Renderer failed to load',
        detail: 'Check Vite dev server output in terminal.',
        buttons: ['Ok'],
      });
      return response.response;
    });
  }

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  database?.close();
  database = null;
});
