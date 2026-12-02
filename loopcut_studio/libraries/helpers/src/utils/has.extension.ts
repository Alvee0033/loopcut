export const hasExtension = (
  path: string | undefined | null,
  extension: string
): boolean => {
  if (!path) {
    return false;
  }
  const ext = extension.startsWith('.') ? extension : `.${extension}`;
  return path.toLowerCase().indexOf(ext.toLowerCase()) > -1;
};

const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.m4v', '.ogg'];

export const isVideoFile = (
  path: string | undefined | null,
  type?: string | null
): boolean => {
  if (type && type.toLowerCase().includes('video')) {
    return true;
  }
  if (!path) {
    return false;
  }
  const cleanPath = path.split('?')[0].split('#')[0].toLowerCase();
  return VIDEO_EXTENSIONS.some((ext) => cleanPath.endsWith(ext) || cleanPath.includes(ext));
};
