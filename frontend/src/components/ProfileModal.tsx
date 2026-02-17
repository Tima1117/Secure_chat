import { useState } from 'react';
import { FiX, FiEdit2, FiCamera } from 'react-icons/fi';
import { useAuthStore } from '@/store/authStore';
import { userAPI } from '@/services/api';
import { Avatar } from './Avatar';
import toast from 'react-hot-toast';

interface ProfileModalProps {
  onClose: () => void;
}

export function ProfileModal({ onClose }: ProfileModalProps) {
  const { user } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    try {
      setIsLoading(true);
      await userAPI.updateProfile({
        displayName,
        bio,
      });
      toast.success('Профиль обновлен!');
      setIsEditing(false);
      // Обновить пользователя в store
      window.location.reload(); // Простое решение для обновления
    } catch (error) {
      toast.error('Ошибка обновления профиля');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Файл слишком большой (максимум 5MB)');
      return;
    }

    try {
      setIsLoading(true);
      await userAPI.uploadAvatar(file);
      toast.success('Аватар обновлен!');
      window.location.reload();
    } catch (error) {
      toast.error('Ошибка загрузки аватара');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-dark-surface rounded-lg max-w-md w-full">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-dark-border flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text-primary">
            Профиль
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-dark-elevated rounded-lg transition-colors"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Avatar */}
          <div className="flex flex-col items-center mb-6">
            <div className="relative">
              <Avatar
                src={user?.avatar_url}
                name={user?.display_name || user?.username || 'User'}
                size="xl"
                online={true}
              />
              <label className="absolute bottom-0 right-0 p-2 bg-primary-600 rounded-full cursor-pointer hover:bg-primary-700 transition-colors">
                <FiCamera className="w-4 h-4 text-white" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                  disabled={isLoading}
                />
              </label>
            </div>
          </div>

          {/* Info */}
          <div className="space-y-4">
            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                Имя пользователя
              </label>
              <input
                type="text"
                value={user?.username}
                disabled
                className="w-full px-4 py-2 bg-gray-100 dark:bg-dark-elevated rounded-lg text-gray-900 dark:text-dark-text-primary cursor-not-allowed"
              />
            </div>

            {/* Display Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                Отображаемое имя
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={!isEditing}
                className="w-full px-4 py-2 bg-gray-100 dark:bg-dark-elevated rounded-lg text-gray-900 dark:text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:cursor-not-allowed"
              />
            </div>

            {/* Bio */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                О себе
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                disabled={!isEditing}
                rows={3}
                className="w-full px-4 py-2 bg-gray-100 dark:bg-dark-elevated rounded-lg text-gray-900 dark:text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:cursor-not-allowed resize-none"
                placeholder="Расскажите о себе..."
              />
            </div>

            {/* Email */}
            {user?.email && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="w-full px-4 py-2 bg-gray-100 dark:bg-dark-elevated rounded-lg text-gray-900 dark:text-dark-text-primary cursor-not-allowed"
                />
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-dark-border flex gap-2">
          {!isEditing ? (
            <>
              <button
                onClick={onClose}
                className="flex-1 py-2 px-4 bg-gray-100 dark:bg-dark-elevated text-gray-700 dark:text-dark-text-primary rounded-lg hover:bg-gray-200 dark:hover:bg-dark-border transition-colors"
              >
                Закрыть
              </button>
              <button
                onClick={() => setIsEditing(true)}
                className="flex-1 py-2 px-4 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <FiEdit2 className="w-4 h-4" />
                Редактировать
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setDisplayName(user?.display_name || '');
                  setBio(user?.bio || '');
                }}
                className="flex-1 py-2 px-4 bg-gray-100 dark:bg-dark-elevated text-gray-700 dark:text-dark-text-primary rounded-lg hover:bg-gray-200 dark:hover:bg-dark-border transition-colors"
              >
                Отмена
              </button>
              <button
                onClick={handleSave}
                disabled={isLoading}
                className="flex-1 py-2 px-4 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
              >
                {isLoading ? 'Сохранение...' : 'Сохранить'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
