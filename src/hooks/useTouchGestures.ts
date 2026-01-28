import { useEffect, useRef, RefObject } from 'react';

interface SwipeHandlers {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
}

interface SwipeOptions {
  threshold?: number; // Minimum distance for swipe (px)
  velocity?: number; // Minimum velocity for swipe
}

/**
 * Hook for detecting swipe gestures
 */
export function useSwipe(
  handlers: SwipeHandlers,
  options: SwipeOptions = {}
): RefObject<HTMLDivElement> {
  const {
    threshold = 50,
    velocity = 0.3,
  } = options;

  const ref = useRef<HTMLDivElement>(null);
  const touchStart = useRef({ x: 0, y: 0, time: 0 });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      touchStart.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now(),
      };
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - touchStart.current.x;
      const deltaY = touch.clientY - touchStart.current.y;
      const deltaTime = Date.now() - touchStart.current.time;

      const velocityX = Math.abs(deltaX) / deltaTime;
      const velocityY = Math.abs(deltaY) / deltaTime;

      // Horizontal swipe
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > threshold && velocityX > velocity) {
        if (deltaX > 0 && handlers.onSwipeRight) {
          handlers.onSwipeRight();
        } else if (deltaX < 0 && handlers.onSwipeLeft) {
          handlers.onSwipeLeft();
        }
      }
      // Vertical swipe
      else if (Math.abs(deltaY) > threshold && velocityY > velocity) {
        if (deltaY > 0 && handlers.onSwipeDown) {
          handlers.onSwipeDown();
        } else if (deltaY < 0 && handlers.onSwipeUp) {
          handlers.onSwipeUp();
        }
      }
    };

    element.addEventListener('touchstart', handleTouchStart, { passive: true });
    element.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchend', handleTouchEnd);
    };
  }, [handlers, threshold, velocity]);

  return ref;
}

/**
 * Hook for pull-to-refresh gesture
 */
interface PullToRefreshOptions {
  threshold?: number;
  onRefresh: () => Promise<void> | void;
  distanceThreshold?: number;
}

export function usePullToRefresh({
  onRefresh,
  threshold = 80,
  distanceThreshold = 200,
}: PullToRefreshOptions) {
  const refreshing = useRef(false);
  const pullDistance = useRef(0);
  const touchStartY = useRef(0);

  useEffect(() => {
    const handleTouchStart = (e: TouchEvent) => {
      if (window.scrollY === 0) {
        touchStartY.current = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (refreshing.current || window.scrollY > 0) return;

      const touch = e.touches[0];
      const deltaY = touch.clientY - touchStartY.current;

      if (deltaY > 0) {
        pullDistance.current = Math.min(deltaY, distanceThreshold);
        
        // Show pull indicator (you can dispatch custom event here)
        document.dispatchEvent(new CustomEvent('pull-progress', {
          detail: { distance: pullDistance.current, threshold }
        }));
      }
    };

    const handleTouchEnd = async () => {
      if (refreshing.current) return;

      if (pullDistance.current > threshold) {
        refreshing.current = true;
        document.dispatchEvent(new CustomEvent('pull-refresh-start'));
        
        try {
          await onRefresh();
        } finally {
          refreshing.current = false;
          pullDistance.current = 0;
          document.dispatchEvent(new CustomEvent('pull-refresh-end'));
        }
      } else {
        pullDistance.current = 0;
        document.dispatchEvent(new CustomEvent('pull-refresh-cancel'));
      }
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [onRefresh, threshold, distanceThreshold]);
}

/**
 * Hook for long press gesture
 */
export function useLongPress(
  callback: () => void,
  duration: number = 500
): RefObject<HTMLDivElement> {
  const ref = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handleStart = () => {
      timerRef.current = setTimeout(() => {
        callback();
      }, duration);
    };

    const handleEnd = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };

    element.addEventListener('touchstart', handleStart, { passive: true });
    element.addEventListener('touchend', handleEnd, { passive: true });
    element.addEventListener('touchcancel', handleEnd, { passive: true });

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      element.removeEventListener('touchstart', handleStart);
      element.removeEventListener('touchend', handleEnd);
      element.removeEventListener('touchcancel', handleEnd);
    };
  }, [callback, duration]);

  return ref;
}
