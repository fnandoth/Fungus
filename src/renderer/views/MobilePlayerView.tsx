import { PlaybackControls } from '../components/PlaybackControls';
import { ViewSwitcher } from '../components/ViewSwitcher';
import { useLibraryStore } from '../stores/libraryStore';
import { usePlaybackStore } from '../stores/playbackStore';

export default function MobilePlayerView() {
  const tracks = useLibraryStore((state) => state.tracks);
  const selectTrackArtwork = useLibraryStore((state) => state.selectTrackArtwork);
  const currentTrackId = usePlaybackStore((state) => state.currentTrackId);
  const currentTrack = tracks.find((track) => track.id === currentTrackId) ?? null;

  return (
    <div className="mx-auto flex h-full w-full max-w-[400px] flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-widest text-zinc-400">Now Playing</p>
        <ViewSwitcher />
      </div>

      <div className="aspect-square w-full rounded-xl bg-zinc-800">
        {currentTrack?.artworkUrl ? (
          <img src={currentTrack.artworkUrl} alt={currentTrack.title} className="h-full w-full rounded-xl object-cover" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 rounded-xl p-4 text-center text-zinc-400">
            <p className="text-sm">
              Cover not found automatically. Use clear naming like <span className="font-semibold">Artista - Nombre de la Cancion</span>.
            </p>
            {currentTrack ? (
              <button
                type="button"
                className="rounded bg-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-100 hover:bg-zinc-600"
                onClick={() => {
                  void selectTrackArtwork(currentTrack.id);
                }}
              >
                Add cover manually
              </button>
            ) : null}
          </div>
        )}
      </div>

      <div>
        <h2 className="truncate text-xl font-semibold">{currentTrack?.title ?? 'Nothing playing'}</h2>
        <p className="truncate text-sm text-zinc-400">{currentTrack?.artist ?? 'Select a song from desktop view'}</p>
      </div>

      <PlaybackControls />
    </div>
  );
}
