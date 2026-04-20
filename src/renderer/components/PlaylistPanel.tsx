import { useState } from 'react';
import { usePlaylistStore } from '../stores/playlistStore';

export function PlaylistPanel() {
  const playlists = usePlaylistStore((state) => state.playlists);
  const activePlaylistId = usePlaylistStore((state) => state.activePlaylistId);
  const createPlaylist = usePlaylistStore((state) => state.createPlaylist);
  const renamePlaylist = usePlaylistStore((state) => state.renamePlaylist);
  const deletePlaylist = usePlaylistStore((state) => state.deletePlaylist);
  const setActivePlaylist = usePlaylistStore((state) => state.setActivePlaylist);
  const [name, setName] = useState('');

  return (
    <div className="space-y-2 rounded border border-zinc-800 bg-zinc-950/40 p-2">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-wide text-zinc-400">Playlists</p>
        <button
          type="button"
          className="rounded bg-zinc-800 px-2 py-1 text-xs hover:bg-zinc-700"
          onClick={() => setActivePlaylist(null)}
        >
          All
        </button>
      </div>
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="New playlist"
          className="w-full rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs outline-none focus:border-emerald-500"
        />
        <button
          type="button"
          className="rounded bg-emerald-700 px-2 py-1 text-xs font-semibold text-white hover:bg-emerald-600"
          onClick={() => {
            const trimmed = name.trim();
            if (!trimmed) {
              return;
            }
            void createPlaylist(trimmed);
            setName('');
          }}
        >
          Add
        </button>
      </div>
      <div className="max-h-44 space-y-1 overflow-auto">
        {playlists.map((playlist) => {
          const active = playlist.id === activePlaylistId;
          return (
            <div key={playlist.id} className={`rounded p-2 text-xs ${active ? 'bg-emerald-700/30' : 'bg-zinc-900/60'}`}>
              <button type="button" className="w-full text-left" onClick={() => setActivePlaylist(playlist.id)}>
                <span className="font-medium">{playlist.name}</span> <span className="text-zinc-400">({playlist.trackIds.length})</span>
              </button>
              <div className="mt-1 flex gap-1">
                <button
                  type="button"
                  className="rounded bg-zinc-800 px-2 py-1 text-[10px] hover:bg-zinc-700"
                  onClick={() => {
                    const nextName = window.prompt('Rename playlist', playlist.name)?.trim();
                    if (!nextName) {
                      return;
                    }
                    void renamePlaylist(playlist.id, nextName);
                  }}
                >
                  Rename
                </button>
                <button
                  type="button"
                  className="rounded bg-zinc-800 px-2 py-1 text-[10px] hover:bg-zinc-700"
                  onClick={() => {
                    if (!window.confirm(`Delete playlist "${playlist.name}"?`)) {
                      return;
                    }
                    void deletePlaylist(playlist.id);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
        {playlists.length === 0 ? <p className="text-xs text-zinc-500">No playlists yet.</p> : null}
      </div>
    </div>
  );
}
