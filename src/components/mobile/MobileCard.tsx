import { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

interface MobileCardProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  icon?: ReactNode;
  badge?: string | number;
  onClick?: () => void;
  className?: string;
  showChevron?: boolean;
}

/**
 * Mobile-optimized card component
 * - Touch-friendly size and spacing
 * - Clear visual hierarchy
 * - Tap animations
 */
export default function MobileCard({
  children,
  title,
  subtitle,
  icon,
  badge,
  onClick,
  className = '',
  showChevron = false,
}: MobileCardProps) {
  const isClickable = !!onClick;

  return (
    <div
      onClick={onClick}
      className={`
        bg-white dark:bg-gray-800
        border border-gray-200 dark:border-gray-700
        rounded-2xl
        shadow-sm
        ${isClickable ? 'active:scale-98 active:shadow-none transition-all cursor-pointer' : ''}
        ${className}
      `}
    >
      {(title || subtitle || icon || badge) && (
        <div className="flex items-center gap-3 p-4 border-b border-gray-200 dark:border-gray-700">
          {icon && (
            <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 rounded-xl">
              {icon}
            </div>
          )}
          
          <div className="flex-1 min-w-0">
            {title && (
              <h3 className="text-base font-semibold text-gray-900 dark:text-white truncate">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                {subtitle}
              </p>
            )}
          </div>
          
          {badge && (
            <span className="flex-shrink-0 px-2.5 py-1 text-xs font-semibold bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 rounded-full">
              {badge}
            </span>
          )}
          
          {showChevron && (
            <ChevronRight size={20} className="flex-shrink-0 text-gray-400" />
          )}
        </div>
      )}
      
      <div className="p-4">
        {children}
      </div>
    </div>
  );
}

/**
 * Mobile-optimized list item card
 */
interface MobileListItemProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  badge?: string | number;
  value?: string;
  onClick?: () => void;
  className?: string;
}

export function MobileListItem({
  title,
  subtitle,
  icon,
  badge,
  value,
  onClick,
  className = '',
}: MobileListItemProps) {
  return (
    <div
      onClick={onClick}
      className={`
        flex items-center gap-3 min-h-[60px] px-4 py-3
        bg-white dark:bg-gray-800
        border-b border-gray-200 dark:border-gray-700 last:border-b-0
        ${onClick ? 'active:bg-gray-50 dark:active:bg-gray-700 cursor-pointer' : ''}
        transition-colors
        ${className}
      `}
    >
      {icon && (
        <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-xl">
          {icon}
        </div>
      )}
      
      <div className="flex-1 min-w-0">
        <p className="text-base font-medium text-gray-900 dark:text-white truncate">
          {title}
        </p>
        {subtitle && (
          <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
            {subtitle}
          </p>
        )}
      </div>
      
      {badge && (
        <span className="flex-shrink-0 px-2.5 py-1 text-xs font-semibold bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 rounded-full">
          {badge}
        </span>
      )}
      
      {value && (
        <span className="flex-shrink-0 text-sm font-semibold text-gray-900 dark:text-white">
          {value}
        </span>
      )}
      
      {onClick && (
        <ChevronRight size={20} className="flex-shrink-0 text-gray-400" />
      )}
    </div>
  );
}
