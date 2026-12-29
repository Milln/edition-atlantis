/**
 * Maps original image paths in /images/publications/ and /images/authors/
 * to their pre-generated WebP thumbnail and detail variants (produced by `npm run optimize-images`).
 */
function swapDirAndExt(imagePath: string, prefix: string, subdir: string): string {
  if (!imagePath || !imagePath.startsWith(prefix)) return imagePath;
  const filename = imagePath.slice(prefix.length);
  if (filename.includes('/')) return imagePath;
  const baseName = filename.replace(/\.[^.]+$/, '');
  return `${prefix}${subdir}/${baseName}.webp`;
}

export function getPublicationThumb(coverPath: string): string {
  return swapDirAndExt(coverPath, '/images/publications/', 'thumbs');
}

export function getPublicationDetail(coverPath: string): string {
  return swapDirAndExt(coverPath, '/images/publications/', 'detail');
}

export function getAuthorThumb(photoPath: string): string {
  return swapDirAndExt(photoPath, '/images/authors/', 'thumbs');
}

export const PLACEHOLDER_PUBLICATION = '/images/placeholder-publication.webp';
