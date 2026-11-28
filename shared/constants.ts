export const SIMULATED_DELIVERY =
  'In-app only. No email or SMS was sent.'

export const DEMO_USER_HEADER = 'x-demo-user-id'

export const MAX_IMAGE_BYTES = 1024 * 1024

export const ALLOWED_IMAGE_MIME = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
] as const

export type AllowedImageMime = (typeof ALLOWED_IMAGE_MIME)[number]
