import { useEffect, useRef, useState } from 'react';
import { useChatStore } from '@/store/chatStore';
import { useAuthStore } from '@/store/authStore';
import { socketService } from '@/services/socket';
import { MessageBubble } from './MessageBubble';
import { MessageInput } from './MessageInput';
import { Avatar } from './Avatar';
import { ThemeToggle } from './ThemeToggle';
import { FiMoreVertical, FiSearch, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import type { Message } from '@/types';

export function ChatWindow() {
  const { currentChat, messages, typingUsers, sendMessage, addMessage, updateMessage, deleteMessage: deleteMsg, addTypingUser, removeTypingUser, deleteChat } = useChatStore();
  const { user } = useAuthStore();
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  const chatMessages = currentChat ? messages[currentChat.id] || [] : [];
  const chatTyping = currentChat ? typingUsers[currentChat.id] || [] : [];

  useEffect(() => {
    // Setup socket listeners
    socketService.on('message:new', (message: Message) => {
      addMessage(message);
      scrollToBottom();
    });

    socketService.on('message:edited', (message: Message) => {
      updateMessage(message);
    });

    socketService.on('message:deleted', (data: { messageId: string }) => {
      deleteMsg(data.messageId);
    });

    socketService.on('typing:start', (data) => {
      addTypingUser(data);
    });

    socketService.on('typing:stop', (data) => {
      removeTypingUser(data.chatId, data.userId);
    });

    return () => {
      socketService.off('message:new', addMessage);
      socketService.off('message:edited', updateMessage);
      socketService.off('message:deleted', deleteMsg);
      socketService.off('typing:start', addTypingUser);
      socketService.off('typing:stop', removeTypingUser);
    };
  }, [addMessage, updateMessage, deleteMsg, addTypingUser, removeTypingUser]);

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (content: string, file?: File) => {
    if (!currentChat) return;

    await sendMessage({
      chatId: currentChat.id,
      content,
      type: file ? getFileType(file) : 'text',
      file,
      replyTo: replyTo?.id,
    });

    setReplyTo(null);
  };

  const handleTyping = () => {
    if (!currentChat) return;

    socketService.startTyping(currentChat.id);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socketService.stopTyping(currentChat.id);
    }, 3000);
  };

  const getFileType = (file: File): string => {
    if (file.type.startsWith('image/')) return 'image';
    if (file.type.startsWith('video/')) return 'video';
    if (file.type.startsWith('audio/')) return 'audio';
    return 'file';
  };

  const getChatName = (): string => {
    if (!currentChat) return '';
    
    if (currentChat.type === 'private') {
      const otherMember = currentChat.members?.find(m => m.id !== user?.id);
      return otherMember?.display_name || otherMember?.username || 'Пользователь';
    }
    return currentChat.name || 'Групповой чат';
  };

  const getChatAvatar = (): string | undefined => {
    if (!currentChat) return undefined;
    
    if (currentChat.type === 'private') {
      const otherMember = currentChat.members?.find(m => m.id !== user?.id);
      return otherMember?.avatar_url;
    }
    return currentChat.avatar_url;
  };

  const isOnline = (): boolean => {
    if (!currentChat || currentChat.type !== 'private') return false;
    
    const otherMember = currentChat.members?.find(m => m.id !== user?.id);
    return otherMember?.is_online || false;
  };

  const handleDeleteChat = async () => {
    if (!currentChat) return;
    
    if (window.confirm('Вы уверены, что хотите удалить этот чат?')) {
      try {
        await deleteChat(currentChat.id);
        toast.success('Чат удален');
        setShowMenu(false);
      } catch (error) {
        toast.error('Не удалось удалить чат');
      }
    }
  };

  if (!currentChat) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-dark-bg">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-dark-text-primary mb-2">
            Выберите чат
          </h2>
          <p className="text-gray-600 dark:text-dark-text-secondary">
            Выберите чат из списка или создайте новый
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-dark-bg">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar
            src={getChatAvatar()}
            name={getChatName()}
            size="md"
            online={currentChat.type === 'private' ? isOnline() : undefined}
          />
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-dark-text-primary">
              {getChatName()}
            </h2>
            {currentChat.type === 'private' && (
              <p className="text-xs text-gray-600 dark:text-dark-text-secondary">
                {isOnline() ? 'В сети' : 'Не в сети'}
              </p>
            )}
            {currentChat.type === 'group' && (
              <p className="text-xs text-gray-600 dark:text-dark-text-secondary">
                {currentChat.members?.length} участников
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="p-2 hover:bg-gray-100 dark:hover:bg-dark-elevated rounded-lg">
            <FiSearch className="w-5 h-5 text-gray-600 dark:text-dark-text-secondary" />
          </button>
          <ThemeToggle />
          <div className="relative">
            <button 
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 hover:bg-gray-100 dark:hover:bg-dark-elevated rounded-lg"
            >
              <FiMoreVertical className="w-5 h-5 text-gray-600 dark:text-dark-text-secondary" />
            </button>
            
            {showMenu && (
              <>
                <div 
                  className="fixed inset-0 z-10" 
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-dark-surface rounded-lg shadow-lg border border-gray-200 dark:border-dark-border z-20">
                  <button
                    onClick={handleDeleteChat}
                    className="w-full px-4 py-2 text-left text-red-600 dark:text-red-400 hover:bg-gray-50 dark:hover:bg-dark-elevated flex items-center gap-2 rounded-lg"
                  >
                    <FiTrash2 className="w-4 h-4" />
                    Удалить чат
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {chatMessages.map((message, index) => {
          const isOwn = message.sender_id === user?.id;
          const showAvatar = index === 0 || chatMessages[index - 1].sender_id !== message.sender_id;

          return (
            <MessageBubble
              key={message.id}
              message={message}
              isOwn={isOwn}
              showAvatar={showAvatar}
              onReply={setReplyTo}
            />
          );
        })}

        {/* Typing indicator */}
        {chatTyping.length > 0 && (
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-dark-text-secondary">
            <div className="flex gap-1">
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span>
              {chatTyping.map(t => t.username).join(', ')} печатает...
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <MessageInput
        onSend={handleSend}
        onTyping={handleTyping}
        replyTo={replyTo || undefined}
        onCancelReply={() => setReplyTo(null)}
      />
    </div>
  );
}
