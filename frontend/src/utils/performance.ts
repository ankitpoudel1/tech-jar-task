import { useMemo, useCallback, useRef } from 'react';
import type { DependencyList } from 'react';

/**
 * Enhanced useMemo that logs cache hits/misses in development
 */
export const useStableMemo = <T>(
  factory: () => T,
  deps: DependencyList,
  debugName?: string
): T => {
  const previousDeps = useRef<DependencyList | undefined>(undefined);
  const hasChanged = !previousDeps.current || 
    deps.some((dep, index) => dep !== previousDeps.current![index]);
  
  if (process.env.NODE_ENV === 'development' && debugName) {
    console.log(`[MEMO] ${debugName} - ${hasChanged ? 'RECALCULATED' : 'CACHE HIT'}`);
  }
  
  previousDeps.current = deps;
  
  return useMemo(factory, deps);
};

/**
 * Enhanced useCallback that prevents unnecessary re-renders
 */
export const useStableCallback = <T extends (...args: any[]) => any>(
  callback: T,
  deps: DependencyList,
  debugName?: string
): T => {
  const callbackRef = useRef(callback);
  const depsRef = useRef(deps);
  
  const hasChanged = !depsRef.current || 
    deps.some((dep, index) => dep !== depsRef.current![index]);
  
  if (hasChanged) {
    callbackRef.current = callback;
    depsRef.current = deps;
    
    if (process.env.NODE_ENV === 'development' && debugName) {
      console.log(`[CALLBACK] ${debugName} - UPDATED`);
    }
  }
  
  return useCallback(callbackRef.current, deps);
};

/**
 * Debounce hook for expensive operations
 */
export const useDebounce = <T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T => {
  const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  
  return useCallback((...args: Parameters<T>) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      callback(...args);
    }, delay);
  }, [callback, delay]) as T;
};

/**
 * Throttle hook for frequent operations
 */
export const useThrottle = <T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T => {
  const lastExecuted = useRef(0);
  const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  
  return useCallback((...args: Parameters<T>) => {
    const now = Date.now();
    
    if (now - lastExecuted.current >= delay) {
      lastExecuted.current = now;
      callback(...args);
    } else {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      timeoutRef.current = setTimeout(() => {
        lastExecuted.current = Date.now();
        callback(...args);
      }, delay - (now - lastExecuted.current));
    }
  }, [callback, delay]) as T;
};

/**
 * Performance monitoring hook
 */
export const usePerformanceMonitor = (componentName: string) => {
  const renderStart = useRef(performance.now());
  const renderCount = useRef(0);
  
  if (process.env.NODE_ENV === 'development') {
    renderCount.current++;
    
    // Log slow renders
    const renderTime = performance.now() - renderStart.current;
    if (renderTime > 16) { // More than one frame (60fps)
      console.warn(`[PERF] ${componentName} render #${renderCount.current} took ${renderTime.toFixed(2)}ms`);
    }
    
    renderStart.current = performance.now();
  }
}; 