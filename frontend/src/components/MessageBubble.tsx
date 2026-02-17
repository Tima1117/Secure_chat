import { Avatar } from './Avatar';
import { formatMessageTime } from '@/utils/format';
import { FiCheck, FiCheckCircle, FiEdit2, FiCornerUpLeft } from 'react-icons/fi';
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
  const renderContent = () => {
    switch (message.type) {
      case 'image':
        return (
          <div className="max-w-sm">
            <img
              src={message.file_url}
              alt={message.file_name}
              className="rounded-lg w-full"
            />
            {message.content && (
              <p className="mt-2 text-sm">{message.content}</p>
            )}
          </div>
        );

      case 'video':
        return (
          <div className="max-w-sm">
            <video
              src={message.file_url}
              controls
              className="rounded-lg w-full"
            />
            {message.content && (
              <p className="mt-2 text-sm">{message.content}</p>
            )}
          </div>
        );

      case 'audio':
      case 'voice':
        return (
          <div className="flex items-center gap-2">
            <audio src={message.file_url} controls className="max-w-xs" />
          </div>
        );

      case 'file':
        return (
          <div className="flex items-center gap-2 p-2 bg-gray-100 dark:bg-dark-elevated rounded-lg">
            <div className="flex-1">
              <p className="text-sm font-medium">{message.file_name}</p>
              <p className="text-xs text-gray-500 dark:text-dark-text-tertiary">
                {message.file_size && `${(message.file_size / 1024).toFixed(2)} KB`}
              </p>
            </div>
          </div>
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
