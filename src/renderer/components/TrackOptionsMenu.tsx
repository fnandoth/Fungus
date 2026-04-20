import { useRef, useState } from 'react';
import type { PlaylistDetails, Track } from '../../shared/types';

interface TrackOptionsMenuProps {
  track: Track;
  playlists: PlaylistDetails[];
  activePlaylistId: string | null;
  inActivePlaylist: boolean;
  onPlay: () => Promise<void>;
  onEnqueueNext: () => Promise<void>;
  onEnqueueEnd: () => Promise<void>;
  onAddCover: () => Promise<void>;
  onAddToPlaylist: (playlistId: string) => Promise<void>;
  onRemoveFromPlaylist: () => Promise<void>;
}

export function TrackOptionsMenu({
  track,
  playlists,
  activePlaylistId,
  inActivePlaylist,
  onPlay,
  onEnqueueNext,
  onEnqueueEnd,
  onAddCover,
  onAddToPlaylist,
  onRemoveFromPlaylist,
}: TrackOptionsMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        className="rounded bg-zinc-700 px-2 py-1 text-xs hover:bg-zinc-600"
        onClick={() => setOpen(!open)}
      >
        ⋮
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-20 mt-1 min-w-[160px] rounded border border-zinc-700 bg-zinc-800 shadow-lg">
          <button
            type="button"
            className="block w-full px-3 py-2 text-left text-xs hover:bg-zinc-700"
            onClick={() => {
              void onPlay();
              setOpen(false);
            }}
          >
            Play Now
          </button>
          <button
            type="button"
            className="block w-full px-3 py-2 text-left text-xs hover:bg-zinc-700"
            onClick={() => {
              void onEnqueueNext();
              setOpen(false);
            }}
          >
            Play Next
          </button>
          <button
            type="button"
            className="block w-full px-3 py-2 text-left text-xs hover:bg-zinc-700"
            onClick={() => {
              void onEnqueueEnd();
              setOpen(false);
            }}
          >
            Add to Queue
          </button>

          <div className="border-t border-zinc-700">
            {activePlaylistId ? (
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-xs hover:bg-zinc-700"
                onClick={() => {
                  if (inActivePlaylist) {
                    void onRemoveFromPlaylist();
                  } else {
                    void onAddToPlaylist(activePlaylistId);
                  }
                  setOpen(false);
                }}
              >
                {inActivePlaylist ? 'Remove from List' : 'Add to List'}
              </button>
            ) : playlists.length > 0 ? (
              <>
                <p className="px-3 py-2 text-[11px] font-semibold text-zinc-400">Add to Playlist</p>
                {playlists.map((playlist) => (
                  <button
                    key={playlist.id}
                    type="button"
                    className="block w-full px-6 py-1 text-left text-xs hover:bg-zinc-700"
                    onClick={() => {
                      void onAddToPlaylist(playlist.id);
                      setOpen(false);
                    }}
                  >
                    {playlist.name}
                  </button>
                ))}
              </>
            ) : null}
          </div>

          <div className="border-t border-zinc-700">
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-xs hover:bg-zinc-700"
              onClick={() => {
                void onAddCover();
                setOpen(false);
              }}
            >
              Add Cover
            </button>
          </div>
        </div>
      ) : null}

      {open ? (
        <div
          className="fixed inset-0 z-10"
          onClick={() => setOpen(false)}
        />
      ) : null}
    </div>
  );
}
