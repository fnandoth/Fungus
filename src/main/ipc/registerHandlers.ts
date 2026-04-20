import { BrowserWindow, dialog, ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../shared/ipc';
import { LibraryModule } from '../modules/library/LibraryModule';
import { PlaylistModule } from '../modules/playlist/PlaylistModule';
import { PlaybackModule } from '../modules/playback/PlaybackModule';
import { QueueModule } from '../modules/queue/QueueModule';
import { SettingsModule } from '../modules/settings/SettingsModule';

interface RegisterHandlersParams {
  mainWindow: BrowserWindow;
  libraryModule: LibraryModule;
  playlistModule: PlaylistModule;
  playbackModule: PlaybackModule;
  queueModule: QueueModule;
  settingsModule: SettingsModule;
}

export function registerIpcHandlers({
  mainWindow,
  libraryModule,
  playlistModule,
  playbackModule,
  queueModule,
  settingsModule,
}: RegisterHandlersParams): void {
  const persistQueue = (): void => {
    settingsModule.setQueueState(queueModule.getState());
  };
  const persistPlayback = (): void => {
    settingsModule.setPlaybackState(playbackModule.getState());
  };

  ipcMain.handle(IPC_CHANNELS.libraryScan, async (_event, paths: string[]) => {
    return libraryModule.scan(paths);
  });

  ipcMain.handle(IPC_CHANNELS.libraryGetTracks, () => {
    return libraryModule.getTracks();
  });

  ipcMain.handle(IPC_CHANNELS.librarySelectTrackArtwork, async (_event, trackId: string) => {
    const selection = await dialog.showOpenDialog(mainWindow, {
      title: 'Select artwork image',
      properties: ['openFile'],
      filters: [
        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] },
        { name: 'All files', extensions: ['*'] },
      ],
    });

    if (selection.canceled || selection.filePaths.length === 0) {
      return null;
    }

    return libraryModule.setTrackArtworkFromFile(trackId, selection.filePaths[0]);
  });

  ipcMain.handle(IPC_CHANNELS.librarySelectFolder, async (_event) => {
    const selection = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Music Folder',
      properties: ['openDirectory'],
    });

    if (selection.canceled || selection.filePaths.length === 0) {
      return null;
    }

    return selection.filePaths[0];
  });

  ipcMain.handle(IPC_CHANNELS.playlistsGetAll, () => playlistModule.getAll());

  ipcMain.handle(IPC_CHANNELS.playlistsCreate, (_event, name: string) => playlistModule.create(name));

  ipcMain.handle(IPC_CHANNELS.playlistsRename, (_event, playlistId: string, name: string) => playlistModule.rename(playlistId, name));

  ipcMain.handle(IPC_CHANNELS.playlistsDelete, (_event, playlistId: string) => {
    playlistModule.delete(playlistId);
  });

  ipcMain.handle(IPC_CHANNELS.playlistsAddTrack, (_event, playlistId: string, trackId: string) =>
    playlistModule.addTrack(playlistId, trackId),
  );

  ipcMain.handle(IPC_CHANNELS.playlistsRemoveTrack, (_event, playlistId: string, trackId: string) =>
    playlistModule.removeTrack(playlistId, trackId),
  );

  ipcMain.handle(IPC_CHANNELS.playbackPlayTrack, async (_event, trackId: string) => {
    const track = libraryModule.getTrack(trackId);
    if (!track) {
      throw new Error(`Track ${trackId} not found`);
    }
    const result = await playbackModule.playTrack(track);
    const queueState = queueModule.getState();
    const nextTrackId = queueState.queue[queueState.currentIndex + 1];
    if (nextTrackId) {
      const nextTrack = libraryModule.getTrack(nextTrackId);
      if (nextTrack) {
        void playbackModule.preload(nextTrack);
      }
    }
    persistPlayback();
    mainWindow.webContents.send(IPC_CHANNELS.playbackStateChanged, result.state);
    return result;
  });

  ipcMain.handle(IPC_CHANNELS.playbackPause, () => {
    const state = playbackModule.pause();
    persistPlayback();
    mainWindow.webContents.send(IPC_CHANNELS.playbackStateChanged, state);
    return state;
  });

  ipcMain.handle(IPC_CHANNELS.playbackResume, () => {
    const state = playbackModule.resume();
    persistPlayback();
    mainWindow.webContents.send(IPC_CHANNELS.playbackStateChanged, state);
    return state;
  });

  ipcMain.handle(IPC_CHANNELS.playbackSeek, (_event, seconds: number) => {
    const state = playbackModule.seek(seconds);
    persistPlayback();
    mainWindow.webContents.send(IPC_CHANNELS.playbackStateChanged, state);
    return state;
  });

  ipcMain.handle(IPC_CHANNELS.playbackSetVolume, (_event, volume: number) => {
    const state = playbackModule.setVolume(volume);
    persistPlayback();
    mainWindow.webContents.send(IPC_CHANNELS.playbackStateChanged, state);
    return state;
  });

  ipcMain.handle(IPC_CHANNELS.playbackGetState, () => {
    return playbackModule.getState();
  });

  ipcMain.handle(IPC_CHANNELS.playbackReportProgress, (_event, trackId: string, progressSeconds: number) => {
    playbackModule.reportProgress(trackId, progressSeconds);
  });

  ipcMain.handle(IPC_CHANNELS.queueSet, (_event, trackIds: string[], startIndex?: number) => {
    const state = queueModule.setQueue(trackIds, startIndex);
    persistQueue();
    mainWindow.webContents.send(IPC_CHANNELS.queueChanged, state);
    return state;
  });

  ipcMain.handle(IPC_CHANNELS.queueGetState, () => queueModule.getState());

  ipcMain.handle(IPC_CHANNELS.queueNext, () => {
    const nextTrackId = queueModule.next();
    persistQueue();
    mainWindow.webContents.send(IPC_CHANNELS.queueChanged, queueModule.getState());
    return nextTrackId;
  });

  ipcMain.handle(IPC_CHANNELS.queuePrevious, () => {
    const previousTrackId = queueModule.previous();
    persistQueue();
    mainWindow.webContents.send(IPC_CHANNELS.queueChanged, queueModule.getState());
    return previousTrackId;
  });

  ipcMain.handle(IPC_CHANNELS.queueEnqueueNext, (_event, trackId: string) => {
    const state = queueModule.enqueueNext(trackId);
    persistQueue();
    mainWindow.webContents.send(IPC_CHANNELS.queueChanged, state);
    return state;
  });

  ipcMain.handle(IPC_CHANNELS.queueEnqueueEnd, (_event, trackId: string) => {
    const state = queueModule.enqueueEnd(trackId);
    persistQueue();
    mainWindow.webContents.send(IPC_CHANNELS.queueChanged, state);
    return state;
  });

  ipcMain.handle(IPC_CHANNELS.queueClear, () => {
    const state = queueModule.clear();
    persistQueue();
    mainWindow.webContents.send(IPC_CHANNELS.queueChanged, state);
    return state;
  });

  ipcMain.handle(IPC_CHANNELS.queueToggleShuffle, () => {
    const state = queueModule.toggleShuffle();
    persistQueue();
    mainWindow.webContents.send(IPC_CHANNELS.queueChanged, state);
    return state;
  });

  ipcMain.handle(IPC_CHANNELS.queueSetRepeat, (_event, repeatMode: 'off' | 'one' | 'all') => {
    const state = queueModule.setRepeat(repeatMode);
    persistQueue();
    mainWindow.webContents.send(IPC_CHANNELS.queueChanged, state);
    return state;
  });

  ipcMain.handle(IPC_CHANNELS.historyGetRecent, () => {
    return libraryModule.getRecentHistory();
  });

  ipcMain.handle(IPC_CHANNELS.historyClear, () => {
    libraryModule.clearHistory();
  });

  ipcMain.handle(IPC_CHANNELS.settingsGetViewMode, () => settingsModule.getViewMode());

  ipcMain.handle(IPC_CHANNELS.settingsSetViewMode, (_event, mode: 'desktop' | 'mobile') => {
    const nextMode = settingsModule.setViewMode(mode);
    mainWindow.webContents.send(IPC_CHANNELS.settingsChanged, settingsModule.getAll());
    return nextMode;
  });

  ipcMain.handle(IPC_CHANNELS.settingsGetAll, () => settingsModule.getAll());
}
