import { useMemo, useState } from 'react';
import { useLibraryStore } from '../stores/libraryStore';
import { usePlaylistStore } from '../stores/playlistStore';
import { usePlaybackStore } from '../stores/playbackStore';
import { TrackOptionsMenu } from './TrackOptionsMenu';

export function TrackList() {
  const [query, setQuery] = useState('');
  const [draggedTrackId, setDraggedTrackId] = useState<string | null>(null);
  const [dragOverPlaylistId, setDragOverPlaylistId] = useState<string | null>(null);
  const tracks = useLibraryStore((state) => state.tracks);
  const selectTrackArtwork = useLibraryStore((state) => state.selectTrackArtwork);
  const playlists = usePlaylistStore((state) => state.playlists);
  const activePlaylistId = usePlaylistStore((state) => state.activePlaylistId);
  const addTrackToPlaylist = usePlaylistStore((state) => state.addTrackToPlaylist);
  const removeTrackFromPlaylist = usePlaylistStore((state) => state.removeTrackFromPlaylist);
  const setQueue = usePlaybackStore((state) => state.setQueue);
  const playTrack = usePlaybackStore((state) => state.playTrack);
  const enqueueNext = usePlaybackStore((state) => state.enqueueNext);
  const enqueueEnd = usePlaybackStore((state) => state.enqueueEnd);
  const currentTrackId = usePlaybackStore((state) => state.currentTrackId);

  const activePlaylist = useMemo(() => playlists.find((item) => item.id === activePlaylistId) ?? null, [activePlaylistId, playlists]);
  const visibleTracks = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const byPlaylist = activePlaylist
      ? tracks.filter((track) => activePlaylist.trackIds.includes(track.id))
      : tracks;
    if (!normalizedQuery) {
      return byPlaylist;
    }
    return byPlaylist.filter((track) => {
      const haystack = `${track.title} ${track.artist} ${track.album}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [activePlaylist, query, tracks]);

  const handlePlay = async (trackId: string): Promise<void> => {
    const selectedIndex = visibleTracks.findIndex((track) => track.id === trackId);
    if (selectedIndex < 0) {
      return;
    }
    await setQueue(
      visibleTracks.map((track) => track.id),
      selectedIndex,
    );
    await playTrack(visibleTracks[selectedIndex]);
  };

  const handleDragStart = (trackId: string): void => {
    setDraggedTrackId(trackId);
  };

  const handleDragEnd = (): void => {
    setDraggedTrackId(null);
    setDragOverPlaylistId(null);
  };

  const handleDragOver = (event: React.DragEvent): void => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = async (playlistId: string, event: React.DragEvent): Promise<void> => {
    event.preventDefault();
    if (draggedTrackId && draggedTrackId !== currentTrackId) {
      await addTrackToPlaylist(playlistId, draggedTrackId);
      setDraggedTrackId(null);
      setDragOverPlaylistId(null);
    }
  };

  return (
    <div className="h-full overflow-auto rounded-md border border-zinc-800 bg-zinc-900/30">
      <div className="sticky top-0 z-10 border-b border-zinc-800 bg-zinc-900/95 p-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search title, artist, album"
          className="w-full rounded border border-zinc-700 bg-zinc-800 px-2 py-2 text-xs outline-none focus:border-emerald-500"
        />
        {draggedTrackId && (
          <p className="mt-2 text-xs text-emerald-400">
            💾 Drag track to a playlist to add it. Available playlists below.
          </p>
        )}
      </div>

      {draggedTrackId && playlists.length > 0 && (
        <div className="border-b border-zinc-700 bg-zinc-900/60 p-2">
          <p className="mb-2 text-xs font-semibold text-zinc-300">Drop to add to playlist:</p>
          <div className="flex flex-wrap gap-2">
            {playlists.map((playlist) => (
              <button
                key={playlist.id}
                onDragOver={handleDragOver}
                onDrop={(e) => {
                  void handleDrop(playlist.id, e);
                }}
                onDragEnter={() => setDragOverPlaylistId(playlist.id)}
                onDragLeave={() => setDragOverPlaylistId(null)}
                className={`px-3 py-1 rounded text-xs font-medium transition ${
                  dragOverPlaylistId === playlist.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                }`}
              >
                {playlist.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <table className="w-full text-left text-sm">
        <thead className="sticky top-[49px] bg-zinc-900/95 text-xs uppercase text-zinc-400">
          <tr>
            <th className="px-3 py-2">Title</th>
            <th className="px-3 py-2">Artist</th>
            <th className="px-3 py-2">Album</th>
            <th className="px-3 py-2 text-right">Options</th>
          </tr>
        </thead>
        <tbody>
          {visibleTracks.map((track) => {
            const active = track.id === currentTrackId;
            const isDragged = track.id === draggedTrackId;
            const inActivePlaylist = activePlaylist ? activePlaylist.trackIds.includes(track.id) : false;
            return (
              <tr
                key={track.id}
                draggable
                onDragStart={() => handleDragStart(track.id)}
                onDragEnd={handleDragEnd}
                className={`cursor-move border-t border-zinc-800/50 transition ${
                  isDragged ? 'bg-emerald-500/40 opacity-60' : active ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-zinc-800/50'
                }`}
                onDoubleClick={() => {
                  void handlePlay(track.id);
                }}
              >
                <td className="px-3 py-2">{track.title}</td>
                <td className="px-3 py-2 text-zinc-300">{track.artist}</td>
                <td className="px-3 py-2 text-zinc-400">{track.album}</td>
                <td className="px-3 py-2 text-right">
                  <TrackOptionsMenu
                    track={track}
                    playlists={playlists}
                    activePlaylistId={activePlaylistId}
                    inActivePlaylist={inActivePlaylist}
                    onPlay={() => handlePlay(track.id)}
                    onEnqueueNext={() => enqueueNext(track.id)}
                    onEnqueueEnd={() => enqueueEnd(track.id)}
                    onAddCover={() => selectTrackArtwork(track.id)}
                    onAddToPlaylist={(playlistId) => addTrackToPlaylist(playlistId, track.id)}
                    onRemoveFromPlaylist={() => removeTrackFromPlaylist(activePlaylistId!, track.id)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {visibleTracks.length === 0 ? (
        <p className="p-4 text-sm text-zinc-400">No tracks indexed yet. Add folders from the sidebar.</p>
      ) : null}
    </div>
  );
}
