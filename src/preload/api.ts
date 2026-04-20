import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS, type WindowApi } from '../shared/ipc';

const api: WindowApi = {
  library: {
    scan: (paths) => ipcRenderer.invoke(IPC_CHANNELS.libraryScan, paths),
    getTracks: () => ipcRenderer.invoke(IPC_CHANNELS.libraryGetTracks),
    selectTrackArtwork: (trackId) => ipcRenderer.invoke(IPC_CHANNELS.librarySelectTrackArtwork, trackId),
    selectFolder: () => ipcRenderer.invoke(IPC_CHANNELS.librarySelectFolder),
    onScanProgress: (listener) => {
      const wrapped = (_event: Electron.IpcRendererEvent, payload: Parameters<typeof listener>[0]) => listener(payload);
      ipcRenderer.on(IPC_CHANNELS.libraryScanProgress, wrapped);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.libraryScanProgress, wrapped);
    },
  },
  playlists: {
    getAll: () => ipcRenderer.invoke(IPC_CHANNELS.playlistsGetAll),
    create: (name) => ipcRenderer.invoke(IPC_CHANNELS.playlistsCreate, name),
    rename: (playlistId, name) => ipcRenderer.invoke(IPC_CHANNELS.playlistsRename, playlistId, name),
    delete: (playlistId) => ipcRenderer.invoke(IPC_CHANNELS.playlistsDelete, playlistId),
    addTrack: (playlistId, trackId) => ipcRenderer.invoke(IPC_CHANNELS.playlistsAddTrack, playlistId, trackId),
    removeTrack: (playlistId, trackId) => ipcRenderer.invoke(IPC_CHANNELS.playlistsRemoveTrack, playlistId, trackId),
  },
  playback: {
    playTrack: (trackId) => ipcRenderer.invoke(IPC_CHANNELS.playbackPlayTrack, trackId),
    pause: () => ipcRenderer.invoke(IPC_CHANNELS.playbackPause),
    resume: () => ipcRenderer.invoke(IPC_CHANNELS.playbackResume),
    seek: (seconds) => ipcRenderer.invoke(IPC_CHANNELS.playbackSeek, seconds),
    setVolume: (volume) => ipcRenderer.invoke(IPC_CHANNELS.playbackSetVolume, volume),
    getState: () => ipcRenderer.invoke(IPC_CHANNELS.playbackGetState),
    reportProgress: (trackId, progressSeconds) =>
      ipcRenderer.invoke(IPC_CHANNELS.playbackReportProgress, trackId, progressSeconds),
    onStateChanged: (listener) => {
      const wrapped = (_event: Electron.IpcRendererEvent, payload: Parameters<typeof listener>[0]) => listener(payload);
      ipcRenderer.on(IPC_CHANNELS.playbackStateChanged, wrapped);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.playbackStateChanged, wrapped);
    },
  },
  queue: {
    set: (trackIds, startIndex) => ipcRenderer.invoke(IPC_CHANNELS.queueSet, trackIds, startIndex),
    getState: () => ipcRenderer.invoke(IPC_CHANNELS.queueGetState),
    next: () => ipcRenderer.invoke(IPC_CHANNELS.queueNext),
    previous: () => ipcRenderer.invoke(IPC_CHANNELS.queuePrevious),
    enqueueNext: (trackId) => ipcRenderer.invoke(IPC_CHANNELS.queueEnqueueNext, trackId),
    enqueueEnd: (trackId) => ipcRenderer.invoke(IPC_CHANNELS.queueEnqueueEnd, trackId),
    clear: () => ipcRenderer.invoke(IPC_CHANNELS.queueClear),
    toggleShuffle: () => ipcRenderer.invoke(IPC_CHANNELS.queueToggleShuffle),
    setRepeat: (mode) => ipcRenderer.invoke(IPC_CHANNELS.queueSetRepeat, mode),
    onChanged: (listener) => {
      const wrapped = (_event: Electron.IpcRendererEvent, payload: Parameters<typeof listener>[0]) => listener(payload);
      ipcRenderer.on(IPC_CHANNELS.queueChanged, wrapped);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.queueChanged, wrapped);
    },
  },
  history: {
    getRecent: () => ipcRenderer.invoke(IPC_CHANNELS.historyGetRecent),
    clear: () => ipcRenderer.invoke(IPC_CHANNELS.historyClear),
  },
  settings: {
    getViewMode: () => ipcRenderer.invoke(IPC_CHANNELS.settingsGetViewMode),
    setViewMode: (mode) => ipcRenderer.invoke(IPC_CHANNELS.settingsSetViewMode, mode),
    getAll: () => ipcRenderer.invoke(IPC_CHANNELS.settingsGetAll),
    onChanged: (listener) => {
      const wrapped = (_event: Electron.IpcRendererEvent, payload: Parameters<typeof listener>[0]) => listener(payload);
      ipcRenderer.on(IPC_CHANNELS.settingsChanged, wrapped);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.settingsChanged, wrapped);
    },
  },
};

contextBridge.exposeInMainWorld('api', api);
