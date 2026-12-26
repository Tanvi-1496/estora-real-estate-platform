import multer from 'multer'
import type { Request } from 'express'
import { AppError } from '../utils/AppError.js'

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

const storage = multer.memoryStorage()

const fileFilter: multer.Options['fileFilter'] = (_req: Request, file, cb) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    cb(new AppError('Only JPEG, PNG, and WebP images are allowed.', 400))
    return
  }
  cb(null, true)
}

export const uploadPropertyImages = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 4,
  },
}).array('images', 4)

export const uploadAvatarImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
}).single('profileImage')
