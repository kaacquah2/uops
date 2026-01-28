import { ReactNode } from 'react';
import { MobileListItem } from './MobileCard';
import { useIsMobile } from '../../hooks/useMediaQuery';

interface Column<T> {
  key: keyof T | string;
  label: string;
  render?: (value: any, row: T) => ReactNode;
  mobileRender?: (row: T) => { title: string; subtitle?: string; value?: string };
}

interface MobileTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  loading?: boolean;
  icon?: ReactNode;
}

/**
 * Responsive table that transforms into cards on mobile
 */
export default function MobileTable<T extends Record<string, any>>({
  data,
  columns,
  onRowClick,
  emptyMessage = 'No data available',
  loading = false,
  icon,
}: MobileTableProps<T>) {
  const isMobile = useIsMobile();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500 dark:text-gray-400">
        {emptyMessage}
      </div>
    );
  }

  // Mobile view: Cards
  if (isMobile) {
    return (
      <div className="space-y-2">
        {data.map((row, index) => {
          // Use custom mobile render if provided
          const firstColumnWithMobileRender = columns.find(col => col.mobileRender);
          
          if (firstColumnWithMobileRender && firstColumnWithMobileRender.mobileRender) {
            const { title, subtitle, value } = firstColumnWithMobileRender.mobileRender(row);
            
            return (
              <MobileListItem
                key={index}
                title={title}
                subtitle={subtitle}
                value={value}
                icon={icon}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              />
            );
          }

          // Default: First column as title, second as subtitle
          const titleCol = columns[0];
          const subtitleCol = columns[1];
          const valueCol = columns[columns.length - 1];

          const title = titleCol.render 
            ? String(titleCol.render(row[titleCol.key as keyof T], row))
            : String(row[titleCol.key as keyof T]);

          const subtitle = subtitleCol && subtitleCol !== titleCol
            ? (subtitleCol.render 
                ? String(subtitleCol.render(row[subtitleCol.key as keyof T], row))
                : String(row[subtitleCol.key as keyof T]))
            : undefined;

          const value = valueCol && valueCol !== titleCol
            ? (valueCol.render 
                ? String(valueCol.render(row[valueCol.key as keyof T], row))
                : String(row[valueCol.key as keyof T]))
            : undefined;

          return (
            <MobileListItem
              key={index}
              title={title}
              subtitle={subtitle}
              value={value}
              icon={icon}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            />
          );
        })}
      </div>
    );
  }

  // Desktop view: Traditional table
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <tr>
            {columns.map((column, index) => (
              <th
                key={index}
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
          {data.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={onRowClick ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800' : ''}
            >
              {columns.map((column, colIndex) => (
                <td
                  key={colIndex}
                  className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white"
                >
                  {column.render
                    ? column.render(row[column.key as keyof T], row)
                    : String(row[column.key as keyof T])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
