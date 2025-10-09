// Security utilities for client-side protection and validation

// Rate limiting store for client-side rate limiting
interface RateLimitEntry {
  count: number;
  resetTime: number;
}

class ClientRateLimit {
  private store: Map<string, RateLimitEntry> = new Map();
  
  // Check if request is within rate limit
  isAllowed(key: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    const entry = this.store.get(key);
    
    if (!entry || now >= entry.resetTime) {
      // New window or expired window
      this.store.set(key, {
        count: 1,
        resetTime: now + windowMs
      });
      return true;
    }
    
    if (entry.count >= maxRequests) {
      return false;
    }
    
    // Increment count
    entry.count++;
    this.store.set(key, entry);
    return true;
  }
  
  // Get remaining requests
  getRemaining(key: string, maxRequests: number): number {
    const entry = this.store.get(key);
    if (!entry || Date.now() >= entry.resetTime) {
      return maxRequests;
    }
    return Math.max(0, maxRequests - entry.count);
  }
  
  // Clear rate limit for a key
  clear(key: string): void {
    this.store.delete(key);
  }
  
  // Clear all rate limits
  clearAll(): void {
    this.store.clear();
  }
}

// Global rate limiter instance
export const rateLimiter = new ClientRateLimit();

// Security headers validation
export const validateSecurityHeaders = (response: Response): boolean => {
  const requiredHeaders = [
    'x-content-type-options',
    'x-frame-options',
    'x-xss-protection'
  ];
  
  return requiredHeaders.every(header => 
    response.headers.has(header)
  );
};

// Content Security Policy validation
export const validateCSP = (): boolean => {
  const metaCSP = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
  return metaCSP !== null;
};

// Secure cookie settings validation
export const validateCookieSettings = (cookieString: string): boolean => {
  const requiredAttributes = ['Secure', 'HttpOnly', 'SameSite'];
  return requiredAttributes.some(attr => 
    cookieString.includes(attr)
  );
};

// XSS protection utilities
export const escapeHtml = (unsafe: string): string => {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

// SQL injection prevention (for search queries)
export const sanitizeSearchQuery = (query: string): string => {
  // Remove potentially dangerous SQL keywords and characters
  return query
    .replace(/['";\\]/g, '') // Remove quotes and backslashes
    .replace(/\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION)\b/gi, '')
    .trim()
    .substring(0, 100); // Limit length
};

// CSRF token management
export class CSRFProtection {
  private token: string | null = null;
  
  generateToken(): string {
    this.token = this.generateRandomString(32);
    return this.token;
  }
  
  getToken(): string | null {
    return this.token;
  }
  
  validateToken(providedToken: string): boolean {
    return this.token !== null && this.token === providedToken;
  }
  
  private generateRandomString(length: number): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
}

// Global CSRF protection instance
export const csrfProtection = new CSRFProtection();

// Secure session management
export class SecureSession {
  private static readonly SESSION_KEY = 'hcm_session';
  private static readonly MAX_IDLE_TIME = 30 * 60 * 1000; // 30 minutes
  
  static startSession(userId: string): void {
    const sessionData = {
      userId,
      startTime: Date.now(),
      lastActivity: Date.now()
    };
    
    localStorage.setItem(this.SESSION_KEY, JSON.stringify(sessionData));
  }
  
  static updateActivity(): void {
    const sessionData = this.getSession();
    if (sessionData) {
      sessionData.lastActivity = Date.now();
      localStorage.setItem(this.SESSION_KEY, JSON.stringify(sessionData));
    }
  }
  
  static isSessionValid(): boolean {
    const sessionData = this.getSession();
    if (!sessionData) return false;
    
    const now = Date.now();
    const timeSinceLastActivity = now - sessionData.lastActivity;
    
    return timeSinceLastActivity < this.MAX_IDLE_TIME;
  }
  
  static getSession(): { userId: string; startTime: number; lastActivity: number } | null {
    try {
      const sessionJson = localStorage.getItem(this.SESSION_KEY);
      return sessionJson ? JSON.parse(sessionJson) : null;
    } catch {
      return null;
    }
  }
  
  static endSession(): void {
    localStorage.removeItem(this.SESSION_KEY);
  }
}

// Password strength checker
export const checkPasswordStrength = (password: string): {
  score: number; // 0-4
  feedback: string[];
} => {
  const feedback: string[] = [];
  let score = 0;
  
  // Length check
  if (password.length >= 8) {
    score++;
  } else {
    feedback.push('Use at least 8 characters');
  }
  
  // Lowercase check
  if (/[a-z]/.test(password)) {
    score++;
  } else {
    feedback.push('Add lowercase letters');
  }
  
  // Uppercase check
  if (/[A-Z]/.test(password)) {
    score++;
  } else {
    feedback.push('Add uppercase letters');
  }
  
  // Number check
  if (/\d/.test(password)) {
    score++;
  } else {
    feedback.push('Add numbers');
  }
  
  // Special character check
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    score++;
  } else {
    feedback.push('Add special characters');
  }
  
  // Common password check
  const commonPasswords = [
    'password', '123456', 'password123', 'admin', 'qwerty',
    'letmein', 'welcome', 'monkey', '1234567890'
  ];
  
  if (commonPasswords.some(common => 
    password.toLowerCase().includes(common.toLowerCase())
  )) {
    score = Math.max(0, score - 2);
    feedback.push('Avoid common passwords');
  }
  
  return { score: Math.min(4, score), feedback };
};

// Input sanitization for different contexts
export const sanitizeForHTML = (input: string): string => {
  return escapeHtml(input);
};

export const sanitizeForURL = (input: string): string => {
  return encodeURIComponent(input);
};

export const sanitizeForJSON = (input: string): string => {
  return JSON.stringify(input).slice(1, -1); // Remove surrounding quotes
};

// Secure random number generation
export const generateSecureRandom = (): number => {
  if (window.crypto && window.crypto.getRandomValues) {
    const array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    return array[0] / (0xffffffff + 1);
  } else {
    // Fallback to Math.random (less secure)
    return Math.random();
  }
};

// Timing attack prevention
export const constantTimeStringComparison = (a: string, b: string): boolean => {
  if (a.length !== b.length) {
    return false;
  }
  
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  
  return result === 0;
};

// Browser security feature detection
export const detectSecurityFeatures = (): {
  hasCSP: boolean;
  hasSecureCookies: boolean;
  hasHTTPS: boolean;
  hasHSTS: boolean;
} => {
  return {
    hasCSP: validateCSP(),
    hasSecureCookies: document.cookie.includes('Secure'),
    hasHTTPS: window.location.protocol === 'https:',
    hasHSTS: false // Would need to check response headers
  };
};

// Content validation
export const validateJSONContent = (content: string): boolean => {
  try {
    JSON.parse(content);
    return true;
  } catch {
    return false;
  }
};

// File upload security
export const validateFileUpload = (file: File): {
  isValid: boolean;
  errors: string[];
} => {
  const errors: string[] = [];
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];
  const maxSize = 10 * 1024 * 1024; // 10MB
  
  // Check file type
  if (!allowedTypes.includes(file.type)) {
    errors.push('File type not allowed');
  }
  
  // Check file size
  if (file.size > maxSize) {
    errors.push('File size too large');
  }
  
  // Check file name for suspicious patterns
  const suspiciousPatterns = [
    /\.exe$/i, /\.bat$/i, /\.cmd$/i, /\.scr$/i,
    /\.php$/i, /\.asp$/i, /\.jsp$/i, /\.js$/i
  ];
  
  if (suspiciousPatterns.some(pattern => pattern.test(file.name))) {
    errors.push('File type potentially dangerous');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Network request validation
export const validateAPIResponse = (response: Response): boolean => {
  // Check status code
  if (!response.ok) {
    return false;
  }
  
  // Check content type
  const contentType = response.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    return false;
  }
  
  // Check security headers
  return validateSecurityHeaders(response);
};

// Export security utilities
export default {
  rateLimiter,
  csrfProtection,
  SecureSession,
  escapeHtml,
  sanitizeSearchQuery,
  checkPasswordStrength,
  sanitizeForHTML,
  sanitizeForURL,
  sanitizeForJSON,
  generateSecureRandom,
  constantTimeStringComparison,
  detectSecurityFeatures,
  validateJSONContent,
  validateFileUpload,
  validateAPIResponse
};