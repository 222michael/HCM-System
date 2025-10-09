import React from 'react';

export interface ValidationRule {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  custom?: (value: any, formData?: Record<string, any>) => string | null;
  message?: string;
}

export interface ValidationRules {
  [key: string]: ValidationRule[];
}

export interface ValidationErrors {
  [key: string]: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationErrors;
}

/**
 * Validate a single field value against its rules
 */
export const validateField = (value: any, rules: ValidationRule[]): string | null => {
  for (const rule of rules) {
    // Required validation
    if (rule.required && (!value || (typeof value === 'string' && value.trim() === ''))) {
      return rule.message || 'This field is required';
    }

    // Skip other validations if value is empty and not required
    if (!value || (typeof value === 'string' && value.trim() === '')) {
      continue;
    }

    // String validations
    if (typeof value === 'string') {
      // Minimum length validation
      if (rule.minLength && value.length < rule.minLength) {
        return rule.message || `Must be at least ${rule.minLength} characters`;
      }

      // Maximum length validation
      if (rule.maxLength && value.length > rule.maxLength) {
        return rule.message || `Must be no more than ${rule.maxLength} characters`;
      }

      // Pattern validation
      if (rule.pattern && !rule.pattern.test(value)) {
        return rule.message || 'Invalid format';
      }
    }

    // Custom validation
    if (rule.custom) {
      const customError = rule.custom(value);
      if (customError) {
        return customError;
      }
    }
  }

  return null;
};

/**
 * Validate multiple fields against their rules
 */
export const validateForm = (data: Record<string, any>, rules: ValidationRules): ValidationResult => {
  const errors: ValidationErrors = {};
  let isValid = true;

  for (const [fieldName, fieldRules] of Object.entries(rules)) {
    const fieldValue = data[fieldName];
    
    // Enhance rules with form data context for custom validators
    const enhancedRules = fieldRules.map(rule => {
      if (rule.custom) {
        return {
          ...rule,
          custom: (val: any, formData?: Record<string, any>) => rule.custom!(val, formData || data)
        };
      }
      return rule;
    });
    
    const error = validateField(fieldValue, enhancedRules);
    
    if (error) {
      errors[fieldName] = error;
      isValid = false;
    }
  }

  return { isValid, errors };
};

/**
 * Common validation rules
 */
export const commonRules = {
  email: [
    { required: true, message: 'Email is required' },
    { 
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, 
      message: 'Please enter a valid email address' 
    }
  ],
  
  password: [
    { required: true, message: 'Password is required' },
    { 
      minLength: 8, 
      message: 'Password must be at least 8 characters long' 
    },
    {
      custom: (value: string) => {
        if (!/(?=.*[a-z])/.test(value)) {
          return 'Password must contain at least one lowercase letter';
        }
        if (!/(?=.*[A-Z])/.test(value)) {
          return 'Password must contain at least one uppercase letter';
        }
        if (!/(?=.*\d)/.test(value)) {
          return 'Password must contain at least one number';
        }
        if (!/(?=.*[@$!%*?&])/.test(value)) {
          return 'Password must contain at least one special character (@$!%*?&)';
        }
        return null;
      }
    }
  ],

  simplePassword: [
    { required: true, message: 'Password is required' },
    { 
      minLength: 6, 
      message: 'Password must be at least 6 characters long' 
    }
  ],

  name: [
    { required: true, message: 'Name is required' },
    { 
      minLength: 2, 
      message: 'Name must be at least 2 characters long' 
    },
    { 
      maxLength: 50, 
      message: 'Name must be no more than 50 characters long' 
    },
    {
      pattern: /^[a-zA-Z\s'-]+$/,
      message: 'Name can only contain letters, spaces, hyphens, and apostrophes'
    }
  ],

  phoneNumber: [
    {
      pattern: /^[\+]?[1-9][\d]{0,15}$/,
      message: 'Please enter a valid phone number'
    }
  ],

  required: [
    { required: true, message: 'This field is required' }
  ],

  url: [
    {
      pattern: /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/,
      message: 'Please enter a valid URL'
    }
  ],

  positiveNumber: [
    {
      custom: (value: any) => {
        const num = parseFloat(value);
        if (isNaN(num) || num < 0) {
          return 'Must be a positive number';
        }
        return null;
      }
    }
  ],

  integer: [
    {
      custom: (value: any) => {
        const num = parseInt(value);
        if (isNaN(num) || !Number.isInteger(parseFloat(value))) {
          return 'Must be a whole number';
        }
        return null;
      }
    }
  ]
};

/**
 * Create a confirm password rule that matches another field
 */
export const createConfirmPasswordRule = (passwordFieldName: string = 'password') => ({
  custom: (value: string, formData?: Record<string, any>) => {
    if (formData && value !== formData[passwordFieldName]) {
      return 'Passwords do not match';
    }
    return null;
  }
});

/**
 * Real-time validation hook for forms
 */
export const useFormValidation = (initialData: Record<string, any>, rules: ValidationRules) => {
  const [data, setData] = React.useState(initialData);
  const [errors, setErrors] = React.useState<ValidationErrors>({});
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});

  const validateSingleField = React.useCallback((fieldName: string, value: any) => {
    if (!rules[fieldName]) return null;
    
    const fieldRules = rules[fieldName].map(rule => {
      if (rule.custom) {
        return {
          ...rule,
          custom: (val: any, formData?: Record<string, any>) => rule.custom!(val, formData || data)
        };
      }
      return rule;
    });
    
    return validateField(value, fieldRules);
  }, [rules, data]);

  const updateField = React.useCallback((fieldName: string, value: any) => {
    setData(prev => ({ ...prev, [fieldName]: value }));
    
    // Clear error when user starts typing
    if (errors[fieldName]) {
      setErrors(prev => ({ ...prev, [fieldName]: '' }));
    }
  }, [errors]);

  const blurField = React.useCallback((fieldName: string) => {
    setTouched(prev => ({ ...prev, [fieldName]: true }));
    
    const error = validateSingleField(fieldName, data[fieldName]);
    if (error) {
      setErrors(prev => ({ ...prev, [fieldName]: error }));
    }
  }, [data, validateSingleField]);

  const validateAll = React.useCallback(() => {
    const result = validateForm(data, rules);
    setErrors(result.errors);
    
    // Mark all fields as touched
    const allTouched = Object.keys(rules).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {} as Record<string, boolean>);
    setTouched(allTouched);
    
    return result;
  }, [data, rules]);

  const resetForm = React.useCallback(() => {
    setData(initialData);
    setErrors({});
    setTouched({});
  }, [initialData]);

  return {
    data,
    errors,
    touched,
    updateField,
    blurField,
    validateAll,
    resetForm,
    setData,
    setErrors
  };
};

export default {
  validateField,
  validateForm,
  commonRules,
  createConfirmPasswordRule,
  useFormValidation
};