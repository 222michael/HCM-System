/**
 * Performance monitoring utilities for the HCM application
 */

import React from 'react';

// Performance measurement interface
export interface PerformanceMetric {
  name: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  metadata?: Record<string, any>;
}

class PerformanceMonitor {
  private metrics: Map<string, PerformanceMetric> = new Map();
  private observers: PerformanceObserver[] = [];

  /**
   * Start measuring performance for a given operation
   */
  startMeasure(name: string, metadata?: Record<string, any>): void {
    const startTime = performance.now();
    this.metrics.set(name, {
      name,
      startTime,
      metadata,
    });
  }

  /**
   * End measurement and calculate duration
   */
  endMeasure(name: string): PerformanceMetric | null {
    const metric = this.metrics.get(name);
    if (!metric) {
      console.warn(`No measurement started for: ${name}`);
      return null;
    }

    const endTime = performance.now();
    const duration = endTime - metric.startTime;

    const completedMetric: PerformanceMetric = {
      ...metric,
      endTime,
      duration,
    };

    this.metrics.set(name, completedMetric);
    return completedMetric;
  }

  /**
   * Get all completed metrics
   */
  getMetrics(): PerformanceMetric[] {
    return Array.from(this.metrics.values()).filter(metric => metric.duration !== undefined);
  }

  /**
   * Get a specific metric
   */
  getMetric(name: string): PerformanceMetric | undefined {
    return this.metrics.get(name);
  }

  /**
   * Clear all metrics
   */
  clearMetrics(): void {
    this.metrics.clear();
  }

  /**
   * Log performance summary
   */
  logSummary(): void {
    const metrics = this.getMetrics();
    if (metrics.length === 0) {
      console.log('No performance metrics available');
      return;
    }

    console.group('Performance Summary');
    metrics.forEach(metric => {
      console.log(`${metric.name}: ${metric.duration?.toFixed(2)}ms`, metric.metadata);
    });
    console.groupEnd();
  }

  /**
   * Setup Web Vitals monitoring
   */
  setupWebVitals(): void {
    if ('PerformanceObserver' in window) {
      // Largest Contentful Paint
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        console.log('LCP:', lastEntry.startTime);
      });
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
      this.observers.push(lcpObserver);

      // First Input Delay
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry: any) => {
          if ('processingStart' in entry) {
            console.log('FID:', entry.processingStart - entry.startTime);
          }
        });
      });
      fidObserver.observe({ entryTypes: ['first-input'] });
      this.observers.push(fidObserver);

      // Cumulative Layout Shift
      const clsObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry: any) => {
          if ('hadRecentInput' in entry && !entry.hadRecentInput) {
            console.log('CLS:', entry.value);
          }
        });
      });
      clsObserver.observe({ entryTypes: ['layout-shift'] });
      this.observers.push(clsObserver);
    }
  }

  /**
   * Cleanup observers
   */
  cleanup(): void {
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
  }
}

// Singleton instance
export const performanceMonitor = new PerformanceMonitor();

/**
 * React hook for measuring component render performance
 */
export const usePerformanceTracking = (componentName: string) => {
  const startRender = () => {
    performanceMonitor.startMeasure(`${componentName}-render`);
  };

  const endRender = () => {
    performanceMonitor.endMeasure(`${componentName}-render`);
  };

  return { startRender, endRender };
};

/**
 * Higher-order component for automatic performance tracking
 */
export const withPerformanceTracking = <P extends object>(
  WrappedComponent: React.ComponentType<P>,
  componentName: string
) => {
  const Component = React.memo((props: P) => {
    React.useEffect(() => {
      performanceMonitor.startMeasure(`${componentName}-mount`);
      return () => {
        performanceMonitor.endMeasure(`${componentName}-mount`);
      };
    }, []);

    React.useLayoutEffect(() => {
      performanceMonitor.startMeasure(`${componentName}-layout`);
      return () => {
        performanceMonitor.endMeasure(`${componentName}-layout`);
      };
    });

    return React.createElement(WrappedComponent, props);
  });
  
  return Component;
};

/**
 * Bundle size analyzer utility
 */
export const analyzeBundleSize = () => {
  if ('connection' in navigator) {
    const connection = (navigator as any).connection;
    console.group('Network Information');
    console.log('Effective Type:', connection.effectiveType);
    console.log('Downlink:', connection.downlink, 'Mbps');
    console.log('RTT:', connection.rtt, 'ms');
    console.groupEnd();
  }

  // Estimate bundle size from loaded resources
  if ('performance' in window && 'getEntriesByType' in performance) {
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const jsResources = resources.filter(resource => 
      resource.name.includes('.js') && !resource.name.includes('node_modules')
    );
    
    let totalSize = 0;
    console.group('Bundle Analysis');
    jsResources.forEach(resource => {
      const size = resource.encodedBodySize || resource.transferSize || 0;
      totalSize += size;
      console.log(`${resource.name}: ${(size / 1024).toFixed(2)} KB`);
    });
    console.log(`Total JS Bundle Size: ${(totalSize / 1024).toFixed(2)} KB`);
    console.groupEnd();
  }
};

/**
 * Memory usage tracking
 */
export const trackMemoryUsage = () => {
  if ('memory' in performance) {
    const memory = (performance as any).memory;
    console.group('Memory Usage');
    console.log('Used:', (memory.usedJSHeapSize / 1024 / 1024).toFixed(2), 'MB');
    console.log('Total:', (memory.totalJSHeapSize / 1024 / 1024).toFixed(2), 'MB');
    console.log('Limit:', (memory.jsHeapSizeLimit / 1024 / 1024).toFixed(2), 'MB');
    console.groupEnd();
  }
};

// Development mode performance debugging
if (import.meta.env.DEV) {
  // Setup automatic Web Vitals monitoring
  performanceMonitor.setupWebVitals();
  
  // Log performance metrics periodically
  setInterval(() => {
    if (performanceMonitor.getMetrics().length > 0) {
      performanceMonitor.logSummary();
      trackMemoryUsage();
    }
  }, 30000); // Every 30 seconds
}