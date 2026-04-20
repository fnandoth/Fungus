const LOCAL_MEDIA_SCHEME = 'local-media';
const LOCAL_MEDIA_HOST = 'file';

export function toLocalMediaUrl(filePath: string): string {
  return `${LOCAL_MEDIA_SCHEME}://${LOCAL_MEDIA_HOST}?path=${encodeURIComponent(filePath)}`;
}

export function fromLocalMediaUrl(url: URL): string | null {
  if (url.protocol !== `${LOCAL_MEDIA_SCHEME}:` || url.host !== LOCAL_MEDIA_HOST) {
    return null;
  }

  const path = url.searchParams.get('path');
  return path;
}
