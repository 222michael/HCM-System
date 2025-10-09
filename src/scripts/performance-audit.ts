/**
 * Performance Audit Script for HCM Time Tracking System
 * Run this to get comprehensive performance metrics
 */

import React from 'react';
import { performanceMonitor, analyzeBundleSize, trackMemoryUsage } from '../utils/performance';

export const runPerformanceAudit = () => {
  console.log('🚀 Starting Performance Audit...\n');

  // Analyze bundle size
  console.log('📦 Bundle Analysis:');
  analyzeBundleSize();

  // Track memory usage
  console.log('\n💾 Memory Analysis:');
  trackMemoryUsage();

  // Performance recommendations
  console.log('\n📊 Performance Recommendations:');
  const recommendations = getPerformanceRecommendations();
  recommendations.forEach((rec, index) => {
    console.log(`${index + 1}. ${rec}`);
  });

  // Web Vitals targets
  console.log('\n🎯 Web Vitals Targets:');
  console.log('• LCP (Largest Contentful Paint): < 2.5s');
  console.log('• FID (First Input Delay): < 100ms');
  console.log('• CLS (Cumulative Layout Shift): < 0.1');

  console.log('\n✅ Performance audit complete!');
};

const getPerformanceRecommendations = (): string[] => {
  const recommendations: string[] = [];

  // Check if we're in production build
  if (import.meta.env.MODE !== 'production') {
    recommendations.push('Run performance audit on production build for accurate metrics');
  }

  // Bundle size recommendations
  recommendations.push('Consider lazy loading routes and components to reduce initial bundle size');
  recommendations.push('Implement React.memo() for frequently re-rendering components');
  recommendations.push('Use useMemo() and useCallback() for expensive calculations');
  recommendations.push('Optimize images: use WebP format and responsive images');
  recommendations.push('Implement service worker for caching static assets');

  // Accessibility performance
  recommendations.push('Ensure ARIA labels don\'t cause excessive DOM updates');
  recommendations.push('Use semantic HTML elements where possible');

  // Chart optimizations
  recommendations.push('Consider virtualization for large datasets in tables');
  recommendations.push('Debounce search inputs and API calls');
  recommendations.push('Implement skeleton loading states for better perceived performance');

  return recommendations;
};

// Component-specific performance checks
export const checkComponentPerformance = (componentName: string) => {
  const metric = performanceMonitor.getMetric(`${componentName}-render`);
  
  if (metric && metric.duration) {
    const performance = metric.duration < 16 ? '🟢 Good' : 
                       metric.duration < 50 ? '🟡 Okay' : '🔴 Needs Optimization';
    
    console.log(`${componentName}: ${metric.duration.toFixed(2)}ms ${performance}`);
    
    if (metric.duration > 50) {
      console.log(`  ⚠️  Consider optimizing ${componentName}:`);
      console.log('    • Add React.memo() if props don\'t change frequently');
      console.log('    • Use useMemo() for expensive calculations');
      console.log('    • Check for unnecessary re-renders');
    }
  }
};

// Automated performance testing
export const runAutomatedPerformanceTests = () => {
  const tests = [
    {
      name: 'Component Mount Time',
      test: () => {
        const components = ['KPICard', 'PremiumTable', 'PremiumChart'];
        components.forEach(comp => checkComponentPerformance(comp));
      }
    },
    {
      name: 'Memory Usage',
      test: () => {
        trackMemoryUsage();
        // Alert if memory usage is too high
        if ('memory' in performance) {
          const memory = (performance as any).memory;
          const usedMB = memory.usedJSHeapSize / 1024 / 1024;
          if (usedMB > 100) {
            console.warn(`⚠️  High memory usage: ${usedMB.toFixed(2)}MB`);
          }
        }
      }
    },
    {
      name: 'Bundle Size Check',
      test: () => {
        analyzeBundleSize();
        // This would typically check against thresholds
        console.log('ℹ️  Consider code splitting if bundle > 500KB');
      }
    }
  ];

  console.log('🧪 Running Automated Performance Tests...\n');
  
  tests.forEach(test => {
    console.log(`Running ${test.name}...`);
    test.test();
    console.log('');
  });
};

// Export for use in components
export const withPerformanceAudit = <P extends object>(
  Component: React.ComponentType<P>,
  componentName: string
) => {
  const AuditedComponent = (props: P) => {
    React.useEffect(() => {
      const auditTimer = setTimeout(() => {
        checkComponentPerformance(componentName);
      }, 1000);

      return () => clearTimeout(auditTimer);
    }, []);

    return React.createElement(Component, props);
  };
  
  return AuditedComponent;
};

// Development helper
if (import.meta.env.DEV) {
  // Run audit after page load
  window.addEventListener('load', () => {
    setTimeout(runPerformanceAudit, 2000);
  });
}