import { ReactNode } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Users, FileText, AlertCircle } from 'lucide-react';
import MobileCard from './MobileCard';
import { useIsMobile } from '../../hooks/useMediaQuery';

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: ReactNode;
  color?: 'blue' | 'green' | 'amber' | 'red' | 'purple';
}

/**
 * Mobile-optimized metric card
 */
function MetricCard({ title, value, change, changeLabel, icon, color = 'blue' }: MetricCardProps) {
  const colorClasses = {
    blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
    green: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
    amber: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
    red: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
    purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
  };

  const isPositive = change ? change > 0 : null;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-gray-200 dark:border-gray-700 shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClasses[color]}`}>
          {icon}
        </div>
        
        {change !== undefined && (
          <div className={`flex items-center gap-1 text-sm font-semibold ${
            isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
          }`}>
            {isPositive ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            {Math.abs(change)}%
          </div>
        )}
      </div>

      <div>
        <p className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
          {value}
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {title}
        </p>
        {changeLabel && (
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            {changeLabel}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Mobile-optimized dashboard layout
 */
interface MobileDashboardProps {
  metrics?: MetricCardProps[];
  children?: ReactNode;
}

export default function MobileDashboard({ metrics, children }: MobileDashboardProps) {
  const isMobile = useIsMobile();

  // Default metrics if none provided
  const defaultMetrics: MetricCardProps[] = [
    {
      title: 'Total Revenue',
      value: '$124,500',
      change: 12.5,
      changeLabel: 'vs last month',
      icon: <DollarSign size={24} />,
      color: 'green',
    },
    {
      title: 'Active Users',
      value: '1,234',
      change: 8.2,
      changeLabel: 'vs last week',
      icon: <Users size={24} />,
      color: 'blue',
    },
    {
      title: 'Pending Tasks',
      value: '42',
      change: -15.3,
      changeLabel: 'vs yesterday',
      icon: <FileText size={24} />,
      color: 'purple',
    },
    {
      title: 'Open Issues',
      value: '8',
      change: 0,
      changeLabel: 'unchanged',
      icon: <AlertCircle size={24} />,
      color: 'red',
    },
  ];

  const displayMetrics = metrics || defaultMetrics;

  return (
    <div className="space-y-6">
      {/* Metrics Grid */}
      <div className={`grid gap-4 ${
        isMobile ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'
      }`}>
        {displayMetrics.map((metric, index) => (
          <MetricCard key={index} {...metric} />
        ))}
      </div>

      {/* Additional Content */}
      {children}
    </div>
  );
}

/**
 * Quick actions widget for mobile dashboard
 */
interface QuickAction {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  color?: string;
}

interface QuickActionsProps {
  actions: QuickAction[];
}

export function QuickActions({ actions }: QuickActionsProps) {
  return (
    <MobileCard title="Quick Actions">
      <div className="grid grid-cols-4 gap-3">
        {actions.map((action, index) => (
          <button
            key={index}
            onClick={action.onClick}
            className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 active:scale-95 transition-all"
          >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              action.color || 'bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'
            }`}>
              {action.icon}
            </div>
            <span className="text-xs font-medium text-gray-700 dark:text-gray-300 text-center">
              {action.label}
            </span>
          </button>
        ))}
      </div>
    </MobileCard>
  );
}
