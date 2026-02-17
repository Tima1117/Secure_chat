import crypto from 'crypto';

// Generate random verification code
export function generateVerificationCode(length = 6) {
  return Math.floor(Math.random() * Math.pow(10, length))
    .toString()
    .padStart(length, '0');
}

// Generate unique file name
export function generateFileName(originalName) {
  const timestamp = Date.now();
  const randomString = crypto.randomBytes(8).toString('hex');
  const extension = originalName.split('.').pop();
  return `${timestamp}-${randomString}.${extension}`;
}

// Hash password (used for additional security layer)
export function hashData(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

// Generate random string
export function generateRandomString(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

// Validate file type
export function isValidFileType(mimetype, allowedTypes) {
  return allowedTypes.some(type => mimetype.startsWith(type));
}

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
export const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/ogg'];
export const ALLOWED_AUDIO_TYPES = ['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/webm'];
export const ALLOWED_DOCUMENT_TYPES = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
