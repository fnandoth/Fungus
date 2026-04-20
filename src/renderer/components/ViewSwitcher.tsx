import { useSettingsStore } from '../stores/settingsStore';

export function ViewSwitcher() {
  const viewMode = useSettingsStore((state) => state.viewMode);
  const toggleViewMode = useSettingsStore((state) => state.toggleViewMode);

  return (
    <button
      type="button"
      onClick={() => {
        void toggleViewMode();
      }}
      className="rounded-md bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-100 hover:bg-zinc-700"
    >
      {viewMode === 'desktop' ? 'Switch to Mobile' : 'Switch to Desktop'}
    </button>
  );
}
