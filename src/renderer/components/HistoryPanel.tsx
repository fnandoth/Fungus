import React, { useEffect } from 'react';
import { useHistoryStore } from '../stores/historyStore';
import { usePlaybackStore } from '../stores/playbackStore';

export function HistoryPanel(): React.ReactElement {
  const { items, isLoading, loadRecent, clear } = useHistoryStore();
  const playTrackById = usePlaybackStore((state) => state.playTrackById);

  useEffect(() => {
    loadRecent();
  }, [loadRecent]);

  const handlePlayTrack = async (trackId: string): Promise<void> => {
    await playTrackById(trackId);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3 pb-3 border-b border-zinc-700">
        <h3 className="text-sm font-semibold">Recently Played</h3>
        {items.length > 0 && (
          <button
            onClick={() => clear()}
            className="px-2 py-1 text-xs bg-red-700/50 hover:bg-red-700 text-red-100 rounded transition"
          >
            Clear
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="text-center py-4 text-zinc-500 text-xs">Loading...</div>
      ) : items.length === 0 ? (
        <div className="text-center py-4 text-zinc-500 text-xs">
          No playback history
        </div>
      ) : (
        <div className="overflow-y-auto flex-1 space-y-1">
          {items.map((item) => (
            <button
              key={`${item.trackId}-${item.playedAt}`}
              onClick={() => {
                void handlePlayTrack(item.trackId);
              }}
              className="w-full text-left p-2 bg-zinc-800/30 rounded hover:bg-zinc-700/50 transition text-xs"
            >
              <p className="font-semibold text-zinc-100 truncate">{item.track.title}</p>
              <p className="text-zinc-400 truncate text-[11px]">{item.track.artist}</p>
              <p className="text-zinc-500 text-[10px] mt-1">
                {new Date(item.playedAt).toLocaleString('en-US', {
                  month: '2-digit',
                  day: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
