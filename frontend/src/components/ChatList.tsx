import { useEffect } from 'react';
import { useChatStore } from '@/store/chatStore';
import { useAuthStore } from '@/store/authStore';
import { Avatar } from './Avatar';
import { Sidebar } from './Sidebar';
import { formatMessageTime, truncateText } from '@/utils/format';
import clsx from 'clsx';
import type { Chat } from '@/types';

export function ChatList() {
  const { chats, currentChat, loadChats, selectChat } = useChatStore();
  const { user } = useAuthStore();

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  const getChatName = (chat: Chat): string => {
    if (chat.type === 'private') {
      const otherMember = chat.members?.find(m => m.id !== user?.id);
      return otherMember?.display_name || otherMember?.username || 'Пользователь';
    }
    return chat.name || 'Групповой чат';
  };

  const getChatAvatar = (chat: Chat): string | undefined => {
    if (chat.type === 'private') {
      const otherMember = chat.members?.find(m => m.id !== user?.id);
      return otherMember?.avatar_url;
    }
    return chat.avatar_url;
  };

  const isOnline = (chat: Chat): boolean => {
    if (chat.type === 'private') {
      const otherMember = chat.members?.find(m => m.id !== user?.id);
      return otherMember?.is_online || false;
    }
    return false;
  };

  return (
    <Sidebar>
      {chats.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-dark-text-secondary p-8 text-center">
          <p className="mb-2">Нет чатов</p>
          <p className="text-sm">Нажмите "Новый чат" чтобы начать общение</p>
        </div>
      ) : (
        chats.map((chat) => (
          <button
            key={chat.id}
            onClick={() => selectChat(chat.id)}
            className={clsx(
              'w-full p-4 flex items-start gap-3 hover:bg-gray-50 dark:hover:bg-dark-elevated transition-colors border-b border-gray-100 dark:border-dark-border',
              currentChat?.id === chat.id && 'bg-primary-50 dark:bg-dark-elevated'
            )}
          >
            <Avatar
              src={getChatAvatar(chat)}
              name={getChatName(chat)}
              size="lg"
              online={chat.type === 'private' ? isOnline(chat) : undefined}
            />

            <div className="flex-1 min-w-0 text-left">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-semibold text-gray-900 dark:text-dark-text-primary truncate">
                  {getChatName(chat)}
                </h3>
                {chat.last_message && (
                  <span className="text-xs text-gray-500 dark:text-dark-text-tertiary flex-shrink-0">
                    {formatMessageTime(chat.last_message.created_at)}
                  </span>
                )}
              </div>

              {chat.last_message && (
                <p className="text-sm text-gray-600 dark:text-dark-text-secondary truncate">
                  {chat.last_message.sender_name}: {truncateText(chat.last_message.content, 50)}
                </p>
              )}
            </div>
          </button>
        ))
      )}
    </Sidebar>
  );
}
