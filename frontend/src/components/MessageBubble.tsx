import { useState } from 'react';
import { Avatar } from './Avatar';
import { formatMessageTime, formatFileSize, getFileUrl } from '@/utils/format';
import { FiCheck, FiCheckCircle, FiEdit2, FiCornerUpLeft, FiDownload, FiMaximize2 } from 'react-icons/fi';
import clsx from 'clsx';
import type { Message } from '@/types';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  showAvatar?: boolean;
  onReply?: (message: Message) => void;
  onEdit?: (message: Message) => void;
  onDelete?: (messageId: string) => void;
}

export function MessageBubble({
  message,
  isOwn,
  showAvatar = true,
  onReply,
  onEdit,
  onDelete,
}: MessageBubbleProps) {
  const [showImageModal, setShowImageModal] = useState(false);

  const handleDownload = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = filename || 'download';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const renderContent = () => {
    const fileUrl = getFileUrl(message.file_url);

    switch (message.type) {
      case 'image':
        if (!fileUrl) return <p className="text-sm text-gray-500">Изображение недоступно</p>;
        
        return (
          <>
            <div className="relative max-w-sm group/image">
              <img
                src={fileUrl}
                alt={message.file_name || 'Image'}
                className="rounded-lg w-full cursor-pointer hover:opacity-90 transition-opacity max-h-96 object-contain bg-gray-100 dark:bg-dark-elevated"
                onClick={() => setShowImageModal(true)}
                loading="lazy"
              />
              <div className="absolute top-2 right-2 opacity-0 group-hover/image:opacity-100 transition-opacity flex gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowImageModal(true);
                  }}
                  className="p-1.5 bg-black/50 hover:bg-black/70 rounded-full text-white"
                  title="Открыть"
                >
                  <FiMaximize2 className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownload(fileUrl, message.file_name || 'image.jpg');
                  }}
                  className="p-1.5 bg-black/50 hover:bg-black/70 rounded-full text-white"
                  title="Скачать"
                >
                  <FiDownload className="w-4 h-4" />
                </button>
              </div>
              {message.content && (
                <p className="mt-2 text-sm">{message.content}</p>
              )}
            </div>

            {showImageModal && (
              <div 
                className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
                onClick={() => setShowImageModal(false)}
              >
                <img
                  src={fileUrl}
                  alt={message.file_name || 'Image'}
                  className="max-w-full max-h-full object-contain"
                  onClick={(e) => e.stopPropagation()}
                />
                <button
                  onClick={() => setShowImageModal(false)}
                  className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white text-xl"
                >
                  ✕
                </button>
              </div>
            )}
          </>
        );

      case 'video':
        if (!fileUrl) return <p className="text-sm text-gray-500">Видео недоступно</p>;
        
        return (
          <div className="relative max-w-sm">
            <video
              src={fileUrl}
              controls
              className="rounded-lg w-full max-h-96"
              preload="metadata"
            />
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDownload(fileUrl, message.file_name || 'video.mp4');
              }}
              className="absolute top-2 right-2 p-1.5 bg-black/50 hover:bg-black/70 rounded-full text-white"
              title="Скачать"
            >
              <FiDownload className="w-4 h-4" />
            </button>
            {message.content && (
              <p className="mt-2 text-sm">{message.content}</p>
            )}
          </div>
        );

      case 'audio':
      case 'voice':
        if (!fileUrl) return <p className="text-sm text-gray-500">Аудио недоступно</p>;
        
        return (
          <div className="flex items-center gap-2 min-w-[250px]">
            <audio src={fileUrl} controls className="flex-1" />
            <button
              onClick={() => handleDownload(fileUrl, message.file_name || 'audio.mp3')}
              className="p-2 hover:bg-gray-100 dark:hover:bg-dark-elevated rounded-full"
              title="Скачать"
            >
              <FiDownload className="w-4 h-4" />
            </button>
          </div>
        );

      case 'file':
        if (!fileUrl) return <p className="text-sm text-gray-500">Файл недоступен</p>;
        
        return (
          <a
            href={fileUrl}
            download={message.file_name}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 p-3 bg-gray-100 dark:bg-dark-elevated rounded-lg min-w-[200px] hover:bg-gray-200 dark:hover:bg-dark-bg transition-colors"
          >
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{message.file_name || 'Файл'}</p>
              <p className="text-xs text-gray-500 dark:text-dark-text-tertiary">
                {message.file_size ? formatFileSize(message.file_size) : 'Неизвестный размер'}
              </p>
            </div>
            <button
              onClick={(e) => {
                e.preventDefault();
                handleDownload(fileUrl, message.file_name || 'file');
              }}
              className="p-2 hover:bg-gray-300 dark:hover:bg-dark-surface rounded-full flex-shrink-0"
              title="Скачать"
            >
              <FiDownload className="w-5 h-5" />
            </button>
          </a>
        );

      default:
        return <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>;
    }
  };

  return (
    <div
      className={clsx(
        'flex gap-2 group',
        isOwn ? 'flex-row-reverse' : 'flex-row'
      )}
    >
      {showAvatar && !isOwn && (
        <Avatar
          src={message.sender.avatar_url}
          name={message.sender.display_name}
          size="sm"
        />
      )}

      <div className={clsx('flex flex-col', isOwn ? 'items-end' : 'items-start')}>
        {!isOwn && showAvatar && (
          <span className="text-xs font-medium text-gray-700 dark:text-dark-text-secondary mb-1 px-2">
            {message.sender.display_name}
          </span>
        )}

        {message.reply_message && (
          <div className="mb-1 px-3 py-2 bg-gray-100 dark:bg-dark-elevated rounded-lg text-xs">
            <p className="font-medium text-gray-700 dark:text-dark-text-secondary">
              {message.reply_message.sender_name}
            </p>
            <p className="text-gray-600 dark:text-dark-text-tertiary truncate">
              {message.reply_message.content}
            </p>
          </div>
        )}

        <div
          className={clsx(
            'px-4 py-2 rounded-2xl max-w-md',
            isOwn
              ? 'bg-primary-500 text-white'
              : 'bg-gray-100 dark:bg-dark-elevated text-gray-900 dark:text-dark-text-primary'
          )}
        >
          {renderContent()}

          <div className={clsx('flex items-center gap-2 mt-1', isOwn ? 'justify-end' : 'justify-start')}>
            <span className={clsx('text-xs', isOwn ? 'text-primary-100' : 'text-gray-500 dark:text-dark-text-tertiary')}>
              {formatMessageTime(message.created_at)}
            </span>

            {message.is_edited && (
              <FiEdit2 className={clsx('w-3 h-3', isOwn ? 'text-primary-100' : 'text-gray-400')} />
            )}

            {isOwn && (
              <div>
                {message.reads && message.reads.length > 0 ? (
                  <FiCheckCircle className="w-3 h-3 text-primary-100" />
                ) : (
                  <FiCheck className="w-3 h-3 text-primary-100" />
                )}
              </div>
            )}
          </div>
        </div>

        {/* Message actions */}
        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 mt-1">
          {onReply && (
            <button
              onClick={() => onReply(message)}
              className="p-1 rounded hover:bg-gray-200 dark:hover:bg-dark-elevated"
              title="Ответить"
            >
              <FiCornerUpLeft className="w-4 h-4 text-gray-600 dark:text-dark-text-secondary" />
            </button>
          )}
          {isOwn && onEdit && (
            <button
              onClick={() => onEdit(message)}
              className="p-1 rounded hover:bg-gray-200 dark:hover:bg-dark-elevated"
              title="Редактировать"
            >
              <FiEdit2 className="w-4 h-4 text-gray-600 dark:text-dark-text-secondary" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
