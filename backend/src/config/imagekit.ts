import ImageKit from 'imagekit'
import { env, isImageKitConfigured } from './env.js'

let client: ImageKit | null = null

export function getImageKitClient(): ImageKit | null {
  if (!isImageKitConfigured()) return null
  if (!client) {
    client = new ImageKit({
      publicKey: env.imagekit.publicKey,
      privateKey: env.imagekit.privateKey,
      urlEndpoint: env.imagekit.urlEndpoint,
    })
  }
  return client
}
