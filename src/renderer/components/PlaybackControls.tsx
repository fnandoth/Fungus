import { useMemo } from 'react';
import { useLibraryStore } from '../stores/libraryStore';
import { usePlaybackStore } from '../stores/playbackStore';

const formatTime = (seconds: number): string => {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

export function PlaybackControls() {
  const isPlaying = usePlaybackStore((state) => state.isPlaying);
  const currentTrackId = usePlaybackStore((state) => state.currentTrackId);
  const progressSeconds = usePlaybackStore((state) => state.progressSeconds);
  const durationSeconds = usePlaybackStore((state) => state.durationSeconds);
  const volume = usePlaybackStore((state) => state.volume);
  const queueState = usePlaybackStore((state) => state.queueState);
  const pause = usePlaybackStore((state) => state.pause);
  const resume = usePlaybackStore((state) => state.resume);
  const seek = usePlaybackStore((state) => state.seek);
  const setVolume = usePlaybackStore((state) => state.setVolume);
  const playNext = usePlaybackStore((state) => state.playNext);
  const playPrevious = usePlaybackStore((state) => state.playPrevious);
  const clearQueue = usePlaybackStore((state) => state.clearQueue);
  const toggleShuffle = usePlaybackStore((state) => state.toggleShuffle);
  const toggleLoopOne = usePlaybackStore((state) => state.toggleLoopOne);
  const toggleLoopAll = usePlaybackStore((state) => state.toggleLoopAll);
  const tracks = useLibraryStore((state) => state.tracks);

  const buttonLabel = useMemo(() => (isPlaying ? 'Pause' : 'Play'), [isPlaying]);
  const currentTrack = useMemo(() => tracks.find((track) => track.id === currentTrackId) ?? null, [currentTrackId, tracks]);
  const totalSeconds = useMemo(() => {
    const fromTrack = Number.isFinite(currentTrack?.duration) ? (currentTrack?.duration ?? 0) : 0;
    return Math.max(0, durationSeconds, fromTrack);
  }, [currentTrack?.duration, durationSeconds]);
  const canSeek = totalSeconds > 0;
  const sliderMax = canSeek ? totalSeconds : 1;
  const sliderValue = Math.max(0, Math.min(progressSeconds, sliderMax));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void toggleShuffle()}
          className={`rounded px-3 py-2 text-sm ${queueState.shuffle ? 'bg-emerald-600 text-white hover:bg-emerald-500' : 'bg-zinc-800 hover:bg-zinc-700'}`}
        >
          Shuffle
        </button>
        <button
          type="button"
          onClick={() => void toggleLoopOne()}
          className={`rounded px-3 py-2 text-sm ${queueState.repeat === 'one' ? 'bg-emerald-600 text-white hover:bg-emerald-500' : 'bg-zinc-800 hover:bg-zinc-700'}`}
        >
          Loop
        </button>
        <button
          type="button"
          onClick={() => void toggleLoopAll()}
          className={`rounded px-3 py-2 text-sm ${queueState.repeat === 'all' ? 'bg-emerald-600 text-white hover:bg-emerald-500' : 'bg-zinc-800 hover:bg-zinc-700'}`}
        >
          Loop List
        </button>
        <button type="button" onClick={() => void clearQueue()} className="rounded bg-zinc-800 px-3 py-2 text-sm hover:bg-zinc-700">
          Clear Queue
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button type="button" onClick={() => void playPrevious()} className="rounded bg-zinc-800 px-3 py-2 hover:bg-zinc-700">
          Prev
        </button>
        <button
          type="button"
          onClick={() => {
            if (isPlaying) {
              void pause();
            } else {
              void resume();
            }
          }}
          className="rounded bg-emerald-600 px-3 py-2 font-semibold text-white hover:bg-emerald-500"
        >
          {buttonLabel}
        </button>
        <button type="button" onClick={() => void playNext()} className="rounded bg-zinc-800 px-3 py-2 hover:bg-zinc-700">
          Next
        </button>
      </div>

      <div className="flex items-center gap-3 text-xs text-zinc-300">
        <span className="w-12 text-right">{formatTime(progressSeconds)}</span>
        <input
          className="w-full accent-emerald-500"
          type="range"
          min={0}
          max={sliderMax}
          step={0.1}
          value={sliderValue}
          disabled={!canSeek}
          onChange={(event) => {
            void seek(Number(event.target.value));
          }}
        />
        <span className="w-12">{formatTime(totalSeconds)}</span>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-xs text-zinc-300">Vol</span>
        <input
          className="w-32 accent-emerald-500"
          type="range"
          min={0}
          max={100}
          value={Math.round(volume * 100)}
          onChange={(event) => {
            void setVolume(Number(event.target.value) / 100);
          }}
        />
      </div>
    </div>
  );
}
