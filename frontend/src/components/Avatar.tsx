import { useState } from 'react';
import { getInitials, getFileUrl } from '@/utils/format';
import clsx from 'clsx';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-lg',
};

const onlineSizeClasses = {
  sm: 'w-2 h-2',
  md: 'w-2.5 h-2.5',
  lg: 'w-3 h-3',
  xl: 'w-4 h-4',
};

export function Avatar({ src, name, size = 'md', online, className }: AvatarProps) {
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const imageUrl = getFileUrl(src);
  const showImage = imageUrl && !imageError;

  return (
    <div className={clsx('relative flex-shrink-0', className)}>
      <div
        className={clsx(
          'rounded-full flex items-center justify-center font-semibold',
          'bg-gradient-to-br from-primary-400 to-primary-600',
          'text-white overflow-hidden',
          sizeClasses[size]
        )}
      >
        {showImage ? (
          <>
            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center">
                {getInitials(name)}
              </div>
            )}
            <img 
              src={imageUrl} 
              alt={name} 
              className={clsx(
                "w-full h-full object-cover",
                !imageLoaded && "opacity-0"
              )}
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageError(true)}
            />
          </>
        ) : (
          getInitials(name)
        )}
      </div>
      {online !== undefined && (
        <div
          className={clsx(
            'absolute bottom-0 right-0 rounded-full border-2',
            'border-white dark:border-dark-surface',
            onlineSizeClasses[size],
            online ? 'bg-green-500' : 'bg-gray-400'
          )}
        />
      )}
    </div>
  );
}
