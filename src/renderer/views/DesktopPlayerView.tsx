import { useState } from 'react';
import { PlaybackControls } from '../components/PlaybackControls';
import { PlaylistPanel } from '../components/PlaylistPanel';
import { HistoryPanel } from '../components/HistoryPanel';
import { TrackList } from '../components/TrackList';
import { ViewSwitcher } from '../components/ViewSwitcher';
import { useLibraryStore } from '../stores/libraryStore';
import { usePlaybackStore } from '../stores/playbackStore';

export default function DesktopPlayerView() {
  const [folderPath, setFolderPath] = useState('');
  const [activePanel, setActivePanel] = useState<'playlists' | 'history'>('playlists');
  const scanPaths = useLibraryStore((state) => state.scanPaths);
  const scanProgress = useLibraryStore((state) => state.scanProgress);
  const tracks = useLibraryStore((state) => state.tracks);
  const currentTrackId = usePlaybackStore((state) => state.currentTrackId);

  const currentTrack = tracks.find((track) => track.id === currentTrackId) ?? null;

  return (
    <div className="grid h-full grid-cols-[280px_1fr] grid-rows-[1fr_auto] gap-3 p-3">
      <aside className="row-span-2 flex min-h-0 flex-col gap-3 rounded-lg border border-zinc-800 bg-zinc-900 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">Local Player</h1>
          <ViewSwitcher />
        </div>
        <div className="space-y-2">
          <label className="block text-xs text-zinc-400">
            Scan folder
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              className="flex-1 rounded bg-zinc-700 px-3 py-2 text-sm font-semibold text-white hover:bg-zinc-600"
              onClick={async () => {
                const selectedPath = await window.api.library.selectFolder();
                if (selectedPath) {
                  setFolderPath(selectedPath);
                }
              }}
            >
              Browse...
            </button>
          </div>
          {folderPath && (
            <p className="text-xs text-zinc-400 truncate">{folderPath}</p>
          )}
          <button
            type="button"
            className="w-full rounded bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            disabled={!folderPath.trim()}
            onClick={() => {
              if (!folderPath.trim()) {
                return;
              }
              void scanPaths([folderPath.trim()]);
            }}
          >
            Scan library
          </button>
          {scanProgress ? (
            <p className="text-xs text-zinc-400">
              Scanning {scanProgress.processed}/{scanProgress.total}
            </p>
          ) : null}
        </div>

        <div className="flex gap-2 border-b border-zinc-700">
          <button
            type="button"
            onClick={() => setActivePanel('playlists')}
            className={`flex-1 px-2 py-2 text-xs font-semibold rounded-t transition ${
              activePanel === 'playlists'
                ? 'bg-emerald-600 text-white'
                : 'text-zinc-400 hover:text-zinc-300'
            }`}
          >
            Playlists
          </button>
          <button
            type="button"
            onClick={() => setActivePanel('history')}
            className={`flex-1 px-2 py-2 text-xs font-semibold rounded-t transition ${
              activePanel === 'history'
                ? 'bg-emerald-600 text-white'
                : 'text-zinc-400 hover:text-zinc-300'
            }`}
          >
            History
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden">
          {activePanel === 'playlists' ? <PlaylistPanel /> : <HistoryPanel />}
        </div>
      </aside>

      <main className="min-h-0">
        <TrackList />
      </main>

      <footer className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
        <div className="mb-3">
          <p className="text-sm font-medium">{currentTrack?.title ?? 'Nothing playing'}</p>
          <p className="text-xs text-zinc-400">{currentTrack ? `${currentTrack.artist} - ${currentTrack.album}` : 'Select a track'}</p>
          {currentTrack && !currentTrack.artworkUrl ? (
            <p className="mt-2 text-xs text-amber-400">
              Cover not found. Use names like <span className="font-semibold">Artista - Nombre de la Cancion</span> and use{' '}
              <span className="font-semibold">Add Cover</span> in track options.
            </p>
          ) : null}
        </div>
        <PlaybackControls />
      </footer>
    </div>
  );
}
