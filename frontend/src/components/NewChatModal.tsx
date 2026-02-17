import { useState } from 'react';
import { FiX, FiSearch, FiUser } from 'react-icons/fi';
import { userAPI, chatAPI } from '@/services/api';
import { useChatStore } from '@/store/chatStore';
import { Avatar } from './Avatar';
import toast from 'react-hot-toast';
import type { User } from '@/types';

interface NewChatModalProps {
  onClose: () => void;
}

export function NewChatModal({ onClose }: NewChatModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [chatType, setChatType] = useState<'private' | 'group'>('private');
  const [groupName, setGroupName] = useState('');
  const { createChat, selectChat } = useChatStore();

  const handleSearch = async () => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      toast.error('Введите минимум 2 символа для поиска');
      return;
    }

    try {
      setIsSearching(true);
      const response = await userAPI.searchUsers(searchQuery);
      setSearchResults(response.users);
      
      if (response.users.length === 0) {
        toast.error('Пользователи не найдены');
      }
    } catch (error) {
      toast.error('Ошибка поиска');
      console.error(error);
    } finally {
      setIsSearching(false);
    }
  };

  const toggleUserSelection = (user: User) => {
    if (chatType === 'private') {
      setSelectedUsers([user]);
    } else {
      if (selectedUsers.find(u => u.id === user.id)) {
        setSelectedUsers(selectedUsers.filter(u => u.id !== user.id));
      } else {
        setSelectedUsers([...selectedUsers, user]);
      }
    }
  };

  const handleCreateChat = async () => {
    if (selectedUsers.length === 0) {
      toast.error('Выберите хотя бы одного пользователя');
      return;
    }

    if (chatType === 'group' && !groupName.trim()) {
      toast.error('Введите название группы');
      return;
    }

    try {
      const chat = await createChat({
        type: chatType,
        name: chatType === 'group' ? groupName : undefined,
        memberIds: selectedUsers.map(u => u.id),
      });

      toast.success(chatType === 'private' ? 'Чат создан!' : 'Группа создана!');
      
      // Небольшая задержка перед выбором чата
      setTimeout(async () => {
        await selectChat(chat.id);
        onClose();
      }, 300);
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || error.message || 'Ошибка создания чата';
      toast.error(errorMessage);
      console.error('Create chat error:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-dark-surface rounded-lg max-w-2xl w-full max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-dark-border flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text-primary">
            Новый чат
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-dark-elevated rounded-lg transition-colors"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {/* Chat type selector */}
        <div className="p-4 border-b border-gray-200 dark:border-dark-border">
          <div className="flex gap-2">
            <button
              onClick={() => setChatType('private')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                chatType === 'private'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 dark:bg-dark-elevated text-gray-700 dark:text-dark-text-secondary'
              }`}
            >
              Личный чат
            </button>
            <button
              onClick={() => setChatType('group')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                chatType === 'group'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 dark:bg-dark-elevated text-gray-700 dark:text-dark-text-secondary'
              }`}
            >
              Группа
            </button>
          </div>
        </div>

        {/* Group name input */}
        {chatType === 'group' && (
          <div className="p-4 border-b border-gray-200 dark:border-dark-border">
            <input
              type="text"
              placeholder="Название группы"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full px-4 py-2 bg-gray-100 dark:bg-dark-elevated rounded-lg text-gray-900 dark:text-dark-text-primary placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        )}

        {/* Search */}
        <div className="p-4 border-b border-gray-200 dark:border-dark-border">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Поиск по username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-dark-elevated rounded-lg text-gray-900 dark:text-dark-text-primary placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={isSearching}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
            >
              {isSearching ? 'Поиск...' : 'Найти'}
            </button>
          </div>
        </div>

        {/* Selected users */}
        {selectedUsers.length > 0 && (
          <div className="p-4 border-b border-gray-200 dark:border-dark-border">
            <p className="text-sm text-gray-600 dark:text-dark-text-secondary mb-2">
              Выбрано: {selectedUsers.length}
            </p>
            <div className="flex flex-wrap gap-2">
              {selectedUsers.map(user => (
                <div
                  key={user.id}
                  className="flex items-center gap-2 px-3 py-1 bg-primary-100 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 rounded-full"
                >
                  <span className="text-sm">{user.display_name}</span>
                  <button
                    onClick={() => toggleUserSelection(user)}
                    className="hover:bg-primary-200 dark:hover:bg-primary-900/40 rounded-full p-0.5"
                  >
                    <FiX className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Search results */}
        <div className="flex-1 overflow-y-auto p-4">
          {searchResults.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-dark-text-secondary">
              <FiUser className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>Введите username для поиска пользователей</p>
            </div>
          ) : (
            <div className="space-y-2">
              {searchResults.map(user => (
                <button
                  key={user.id}
                  onClick={() => toggleUserSelection(user)}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
                    selectedUsers.find(u => u.id === user.id)
                      ? 'bg-primary-50 dark:bg-primary-900/20'
                      : 'hover:bg-gray-100 dark:hover:bg-dark-elevated'
                  }`}
                >
                  <Avatar
                    src={user.avatar_url}
                    name={user.display_name}
                    size="md"
                  />
                  <div className="flex-1 text-left">
                    <p className="font-medium text-gray-900 dark:text-dark-text-primary">
                      {user.display_name}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
                      @{user.username}
                    </p>
                  </div>
                  {selectedUsers.find(u => u.id === user.id) && (
                    <div className="w-5 h-5 bg-primary-600 rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-dark-border flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2 px-4 bg-gray-100 dark:bg-dark-elevated text-gray-700 dark:text-dark-text-primary rounded-lg hover:bg-gray-200 dark:hover:bg-dark-border transition-colors"
          >
            Отмена
          </button>
          <button
            onClick={handleCreateChat}
            disabled={selectedUsers.length === 0}
            className="flex-1 py-2 px-4 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
          >
            {chatType === 'private' ? 'Создать чат' : 'Создать группу'}
          </button>
        </div>
      </div>
    </div>
  );
}
