import path from 'node:path'
import fs from 'node:fs/promises'
import crypto from 'node:crypto'
import { getImageKitClient } from '../config/imagekit.js'
import { isImageKitConfigured } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

export interface UploadedImage {
  url: string
  fileId?: string
}

const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads')

function sanitizeExtension(mimetype: string, originalName: string): string {
  if (mimetype === 'image/png') return '.png'
  if (mimetype === 'image/webp') return '.webp'
  if (mimetype === 'image/jpeg') return '.jpg'
  const ext = path.extname(originalName).toLowerCase()
  return ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg'
}

export async function uploadImage(
  file: Express.Multer.File,
  folder = 'estora/properties'
): Promise<UploadedImage> {
  const safeExt = sanitizeExtension(file.mimetype, file.originalname)
  const uniqueName = `estora-${Date.now()}-${crypto.randomUUID().slice(0, 8)}${safeExt}`

  const ik = getImageKitClient()
  if (ik && isImageKitConfigured()) {
    try {
      const response = await ik.upload({
        file: file.buffer,
        fileName: uniqueName,
        folder: `/${folder.replace(/^\/+/, '')}`,
        useUniqueFileName: true,
      })
      return {
        url: response.url,
        fileId: response.fileId,
      }
    } catch (error) {
      console.error('[imagekit] upload failed:', error)
      throw new AppError('Image upload failed. Please verify ImageKit configuration and try again.', 502)
    }
  }

  // Safe local disk fallback for development/testing when ImageKit credentials are absent
  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true })
  const targetPath = path.join(LOCAL_UPLOAD_DIR, uniqueName)
  await fs.writeFile(targetPath, file.buffer)
  return {
    url: `/uploads/${uniqueName}`,
    fileId: `local:${uniqueName}`,
  }
}

export async function uploadImages(
  files: Express.Multer.File[],
  folder = 'estora/properties'
): Promise<UploadedImage[]> {
  if (!files.length) return []
  const uploaded: UploadedImage[] = []
  try {
    for (const file of files) {
      const result = await uploadImage(file, folder)
      uploaded.push(result)
    }
    return uploaded
  } catch (error) {
    // Clean up any files uploaded before the failure
    await Promise.allSettled(uploaded.map((img) => deleteImage(img.fileId)))
    throw error
  }
}

export async function deleteImage(fileId?: string): Promise<void> {
  if (!fileId) return

  if (fileId.startsWith('local:')) {
    const filename = path.basename(fileId.slice(6))
    const targetPath = path.join(LOCAL_UPLOAD_DIR, filename)
    await fs.unlink(targetPath).catch(() => undefined)
    return
  }

  const ik = getImageKitClient()
  if (ik && isImageKitConfigured()) {
    await ik.deleteFile(fileId).catch((err) => {
      console.warn('[imagekit] delete warning:', err?.message || err)
    })
  }
}
