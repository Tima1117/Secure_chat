import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns';
import { ru } from 'date-fns/locale';

export function formatMessageTime(date: string | Date): string {
  const messageDate = typeof date === 'string' ? new Date(date) : date;
  
  if (isToday(messageDate)) {
    return format(messageDate, 'HH:mm');
  } else if (isYesterday(messageDate)) {
    return 'Вчера';
  } else {
    return format(messageDate, 'dd.MM.yyyy');
  }
}

export function formatLastSeen(date: string | Date | number): string {
  const lastSeenDate = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  
  return formatDistanceToNow(lastSeenDate, { 
    addSuffix: true,
    locale: ru,
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

export function getInitials(name: string | null | undefined): string {
  if (!name) return '??';
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function truncateText(text: string | null | undefined, maxLength: number): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

export function getFileUrl(fileName: string | null | undefined): string | undefined {
  if (!fileName) return undefined;
  
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
  
  // If it's already a full URL, return as is
  if (fileName.startsWith('http://') || fileName.startsWith('https://')) {
    return fileName;
  }
  
  // Encode path segments but preserve slashes
  const encodedPath = fileName
    .split('/')
    .map(segment => encodeURIComponent(segment))
    .join('/');
  
  return `${API_URL}/api/files/${encodedPath}`;
}
