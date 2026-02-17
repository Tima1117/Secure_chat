import { useEffect } from 'react';
import { ChatList } from '@/components/ChatList';
import { ChatWindow } from '@/components/ChatWindow';
import { useChatStore } from '@/store/chatStore';
import { useAuthStore } from '@/store/authStore';
import { socketService } from '@/services/socket';
import type { Chat } from '@/types';
import toast from 'react-hot-toast';

export function ChatPage() {
  const { addChat, removeChat } = useChatStore();
  const { user, isLoading } = useAuthStore();

  useEffect(() => {
    // Listen for new chats
    const handleChatCreated = (data: { chat: Chat }) => {
      addChat(data.chat);
      toast.success('Новый чат создан!');
    };

    // Listen for deleted chats
    const handleChatDeleted = (data: { chatId: string }) => {
      removeChat(data.chatId);
      toast.info('Чат был удален');
    };

    socketService.on('chat:created', handleChatCreated);
    socketService.on('chat:deleted', handleChatDeleted);

    return () => {
      socketService.off('chat:created', handleChatCreated);
      socketService.off('chat:deleted', handleChatDeleted);
    };
  }, [addChat, removeChat]);

  if (isLoading || !user) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50 dark:bg-dark-bg">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-dark-text-secondary">Загрузка...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex">
      <div className="w-80 flex-shrink-0">
        <ChatList />
      </div>
      <ChatWindow />
    </div>
  );
}
