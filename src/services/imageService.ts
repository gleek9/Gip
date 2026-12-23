import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { isDemoAssetUri } from '@/constants/demoAssets';

export const MAX_IMAGE_WIDTH = 1080;
export const IMAGE_QUALITY = 0.7;
export const IMAGES_DIRECTORY_NAME = 'images';

function getImagesDirectory(): Directory {
  return new Directory(Paths.document, IMAGES_DIRECTORY_NAME);
}

/**
 * Ensures `Paths.document/images` exists and returns its URI.
 */
export async function ensureImagesDirectory(): Promise<string> {
  const dir = getImagesDirectory();
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir.uri;
}

/**
 * Checks whether a local image URI exists without throwing on invalid paths.
 */
export async function imageExists(
  uri: string | null | undefined
): Promise<boolean> {
  if (!uri || uri.trim().length === 0) {
    return false;
  }

  if (isDemoAssetUri(uri)) {
    return true;
  }

  try {
    const file = new File(uri);
    return file.exists;
  } catch {
    return false;
  }
}

/**
 * Deletes a single local image safely. Ignores empty URIs and missing files;
 * never throws if deletion fails.
 */
export async function deleteImageSafely(
  uri: string | null | undefined
): Promise<void> {
  if (!uri || uri.trim().length === 0 || isDemoAssetUri(uri)) {
    return;
  }

  try {
    const file = new File(uri);
    if (!file.exists) {
      return;
    }
    file.delete();
  } catch (error) {
    console.warn('[imageService] No se pudo eliminar la imagen local:', uri, error);
  }
}

/**
 * Deletes multiple unique local image URIs safely in parallel.
 */
export async function deleteImagesSafely(
  uris: readonly (string | null | undefined)[]
): Promise<void> {
  const uniqueUris = Array.from(
    new Set(
      uris.filter(
        (uri): uri is string => typeof uri === 'string' && uri.trim().length > 0
      )
    )
  );

  if (uniqueUris.length === 0) {
    return;
  }

  await Promise.all(uniqueUris.map((uri) => deleteImageSafely(uri)));
}

/**
 * Compresses an image (downsampling to max 1080px width without upscaling,
 * JPEG quality 0.7) and persists it under `Paths.document/images/<uuid>.jpg`.
 * Returns the persisted local file URI.
 */
export async function saveCompressedImage(sourceUri: string): Promise<string> {
  const trimmedSource = sourceUri.trim();
  if (trimmedSource.length === 0) {
    throw new Error('La ruta de la imagen de origen está vacía.');
  }

  await ensureImagesDirectory();

  const context = ImageManipulator.manipulate(trimmedSource, {
    maxWidth: MAX_IMAGE_WIDTH,
  });

  let renderedImage: Awaited<ReturnType<typeof context.renderAsync>> | null = null;
  let resizeContext: ReturnType<typeof ImageManipulator.manipulate> | null = null;
  let finalImage: Awaited<ReturnType<typeof context.renderAsync>> | null = null;
  let tempUri: string | null = null;

  try {
    renderedImage = await context.renderAsync();

    // Android's ImageLoadOptions.maxWidth rounds via power-of-2 inSampleSize,
    // so enforce the exact upper bound without upscaling smaller photos.
    let imageToSave = renderedImage;
    if (renderedImage.width > MAX_IMAGE_WIDTH) {
      resizeContext = ImageManipulator.manipulate(renderedImage);
      resizeContext.resize({ width: MAX_IMAGE_WIDTH });
      finalImage = await resizeContext.renderAsync();
      imageToSave = finalImage;
    }

    const result = await imageToSave.saveAsync({
      format: SaveFormat.JPEG,
      compress: IMAGE_QUALITY,
    });
    tempUri = result.uri;

    const imagesDir = getImagesDirectory();
    const filename = `${Crypto.randomUUID()}.jpg`;
    const tempFile = new File(result.uri);
    const destinationFile = new File(imagesDir, filename);

    try {
      await tempFile.move(destinationFile, { overwrite: true });
      tempUri = null;
      return destinationFile.uri;
    } catch {
      try {
        await tempFile.copy(destinationFile, { overwrite: true });
        return destinationFile.uri;
      } catch (copyError) {
        await deleteImageSafely(destinationFile.uri);
        throw copyError;
      }
    }
  } finally {
    if (tempUri !== null) {
      await deleteImageSafely(tempUri);
    }
    try {
      finalImage?.release();
    } catch {
      // Ignore native release errors
    }
    try {
      resizeContext?.release();
    } catch {
      // Ignore native release errors
    }
    try {
      renderedImage?.release();
    } catch {
      // Ignore native release errors
    }
    try {
      context.release();
    } catch {
      // Ignore native release errors
    }
  }
}

/**
 * Persists the new compressed image first and only removes `oldUri` once the
 * new file is safely stored on disk.
 */
export async function replaceImageSafely(
  newSourceUri: string,
  oldUri: string | null | undefined
): Promise<string> {
  const savedUri = await saveCompressedImage(newSourceUri);

  if (oldUri && oldUri.trim().length > 0 && oldUri !== savedUri) {
    await deleteImageSafely(oldUri);
  }

  return savedUri;
}
