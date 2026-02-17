import { useState } from 'react';
import { FiPlus, FiSearch, FiUser, FiLogOut, FiSettings } from 'react-icons/fi';
import { useAuthStore } from '@/store/authStore';
import { ThemeToggle } from './ThemeToggle';
import { Avatar } from './Avatar';
import { NewChatModal } from './NewChatModal';
import { ProfileModal } from './ProfileModal';

interface SidebarProps {
  children: React.ReactNode;
}

export function Sidebar({ children }: SidebarProps) {
  const { user, logout } = useAuthStore();
  const [showNewChat, setShowNewChat] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <div className="flex flex-col h-full bg-white dark:bg-dark-surface border-r border-gray-200 dark:border-dark-border">
      {/* Header with user info */}
      <div className="p-4 border-b border-gray-200 dark:border-dark-border">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setShowProfile(true)}>
            <Avatar
              src={user?.avatar_url}
              name={user?.display_name || user?.username || 'User'}
              size="md"
              online={true}
            />
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 dark:text-dark-text-primary truncate">
                {user?.display_name || user?.username}
              </h3>
              <p className="text-xs text-gray-600 dark:text-dark-text-secondary">
                @{user?.username}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={logout}
              className="p-2 hover:bg-gray-100 dark:hover:bg-dark-elevated rounded-lg transition-colors"
              title="Выйти"
            >
              <FiLogOut className="w-5 h-5 text-gray-600 dark:text-dark-text-secondary" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Поиск чатов..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-dark-elevated rounded-lg text-gray-900 dark:text-dark-text-primary placeholder-gray-500 dark:placeholder-dark-text-tertiary focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Action buttons */}
      <div className="p-4 border-b border-gray-200 dark:border-dark-border">
        <button
          onClick={() => setShowNewChat(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-lg transition-colors"
        >
          <FiPlus className="w-5 h-5" />
          Новый чат
        </button>
      </div>

      {/* Chat list */}
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>

      {/* Modals */}
      {showNewChat && <NewChatModal onClose={() => setShowNewChat(false)} />}
      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
    </div>
  );
}
