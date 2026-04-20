import { useEffect } from 'react';
import DesktopPlayerView from './views/DesktopPlayerView';
import MobilePlayerView from './views/MobilePlayerView';
import { useLibraryStore } from './stores/libraryStore';
import { usePlaylistStore } from './stores/playlistStore';
import { usePlaybackStore } from './stores/playbackStore';
import { useSettingsStore } from './stores/settingsStore';
import { useWindowSize } from './hooks/useWindowSize';

export default function App() {
  const viewMode = useSettingsStore((state) => state.viewMode);
  const hydrateSettings = useSettingsStore((state) => state.hydrate);
  const hydrateLibrary = useLibraryStore((state) => state.hydrate);
  const hydratePlaylists = usePlaylistStore((state) => state.hydrate);
  const initPlayback = usePlaybackStore((state) => state.init);
  const { width, height } = useWindowSize();

  useEffect(() => {
    void hydrateSettings();
    void hydrateLibrary();
    void hydratePlaylists();
    void initPlayback();
  }, [hydrateLibrary, hydratePlaylists, hydrateSettings, initPlayback]);

  const forceMobile = width <= 400 || height <= 700;
  const activeView = forceMobile ? 'mobile' : viewMode;

  return <div className="h-full w-full bg-zinc-950 text-zinc-100">{activeView === 'desktop' ? <DesktopPlayerView /> : <MobilePlayerView />}</div>;
}
