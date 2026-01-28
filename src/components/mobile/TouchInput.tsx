import { InputHTMLAttributes, ReactNode, forwardRef } from 'react';

interface TouchInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: ReactNode;
  rightIcon?: ReactNode;
}

/**
 * Touch-optimized input component
 * - Large touch targets
 * - Clear visual states
 * - Mobile-friendly keyboard types
 */
const TouchInput = forwardRef<HTMLInputElement, TouchInputProps>(
  ({ label, error, helperText, icon, rightIcon, className = '', ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {label}
            {props.required && <span className="text-red-500 ml-1">*</span>}
          </label>
        )}
        
        <div className="relative">
          {icon && (
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500">
              {icon}
            </div>
          )}
          
          <input
            ref={ref}
            className={`
              w-full min-h-[48px] px-4 py-3 text-base
              ${icon ? 'pl-12' : ''}
              ${rightIcon ? 'pr-12' : ''}
              bg-white dark:bg-gray-800
              border-2 rounded-xl
              ${error 
                ? 'border-red-500 focus:border-red-600 focus:ring-red-500/20' 
                : 'border-gray-300 dark:border-gray-600 focus:border-primary-500 focus:ring-primary-500/20'
              }
              text-gray-900 dark:text-white
              placeholder:text-gray-400 dark:placeholder:text-gray-500
              focus:outline-none focus:ring-4
              transition-all
              disabled:bg-gray-100 dark:disabled:bg-gray-900 disabled:cursor-not-allowed
              ${className}
            `}
            {...props}
          />
          
          {rightIcon && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500">
              {rightIcon}
            </div>
          )}
        </div>
        
        {error && (
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        
        {helperText && !error && (
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

TouchInput.displayName = 'TouchInput';

export default TouchInput;
