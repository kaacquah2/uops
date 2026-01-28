import { InteractiveChart, ChartConfig } from './InteractiveChart';
import { useIsMobile } from '../../hooks/useMediaQuery';

/**
 * Responsive wrapper for Interactive Chart
 * Optimizes chart display for mobile devices
 */
export default function ResponsiveChart(props: ChartConfig) {
  const isMobile = useIsMobile();

  // Mobile-optimized props
  const mobileProps: Partial<ChartConfig> = isMobile
    ? {
        showBrush: false, // Disable brush on mobile (takes up space)
        showGrid: props.type === 'pie' ? false : true, // Keep grid for most charts
        forecastPeriods: props.predictive ? 2 : undefined, // Fewer forecast periods
      }
    : {};

  return (
    <div className={isMobile ? 'touch-pan-y' : ''}>
      <InteractiveChart
        {...props}
        {...mobileProps}
      />
    </div>
  );
}
