import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui/button';
import { Input, FormField } from '../ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { UserPlus, Eye, EyeOff, User, Mail, Lock, Shield, CheckCircle, AlertCircle, Info, Building2, Clock, MapPin } from 'lucide-react';
import { cn } from '../../lib/utils';

interface RegistrationFormData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: 'employee' | 'admin';
  phoneNumber: string;
  position: string;
  startDate: string;
  timezone: string;
  agreeToTerms: boolean;
  agreeToPrivacy: boolean;
}

interface PasswordStrength {
  score: number;
  feedback: string[];
  hasLowerCase: boolean;
  hasUpperCase: boolean;
  hasNumbers: boolean;
  hasSpecialChars: boolean;
  isLongEnough: boolean;
}

const RegisterForm: React.FC = () => {
  const [formData, setFormData] = useState<RegistrationFormData>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'employee',
    phoneNumber: '',
    position: '',
    startDate: new Date().toISOString().split('T')[0],
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    agreeToTerms: false,
    agreeToPrivacy: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{[key: string]: string}>({});
  const [passwordStrength, setPasswordStrength] = useState<PasswordStrength>({
    score: 0,
    feedback: [],
    hasLowerCase: false,
    hasUpperCase: false,
    hasNumbers: false,
    hasSpecialChars: false,
    isLongEnough: false
  });
  const [isSubmitted, setIsSubmitted] = useState(false);

  const { signup } = useAuth();
  const navigate = useNavigate();

  // Password strength calculation
  const calculatePasswordStrength = (password: string): PasswordStrength => {
    const hasLowerCase = /[a-z]/.test(password);
    const hasUpperCase = /[A-Z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChars = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
    const isLongEnough = password.length >= 8;
    
    let score = 0;
    const feedback: string[] = [];
    
    if (hasLowerCase) score += 1;
    else feedback.push('Add lowercase letters');
    
    if (hasUpperCase) score += 1;
    else feedback.push('Add uppercase letters');
    
    if (hasNumbers) score += 1;
    else feedback.push('Add numbers');
    
    if (hasSpecialChars) score += 1;
    else feedback.push('Add special characters');
    
    if (isLongEnough) score += 1;
    else feedback.push('Use at least 8 characters');
    
    return {
      score,
      feedback,
      hasLowerCase,
      hasUpperCase,
      hasNumbers,
      hasSpecialChars,
      isLongEnough
    };
  };

  // Enhanced validation function
  const validateField = (name: keyof RegistrationFormData, value: string | boolean): string => {
    let error = '';
    
    switch (name) {
      case 'firstName':
        if (!value) {
          error = 'First name is required';
        } else if (typeof value === 'string' && value.length < 2) {
          error = 'First name must be at least 2 characters';
        } else if (typeof value === 'string' && !/^[a-zA-Z\s'-]+$/.test(value)) {
          error = 'First name can only contain letters, spaces, hyphens, and apostrophes';
        }
        break;
        
      case 'lastName':
        if (!value) {
          error = 'Last name is required';
        } else if (typeof value === 'string' && value.length < 2) {
          error = 'Last name must be at least 2 characters';
        } else if (typeof value === 'string' && !/^[a-zA-Z\s'-]+$/.test(value)) {
          error = 'Last name can only contain letters, spaces, hyphens, and apostrophes';
        }
        break;
        
      case 'email':
        if (!value) {
          error = 'Email is required';
        } else if (typeof value === 'string' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          error = 'Please enter a valid email address';
        }
        break;
        
      case 'password':
        if (!value) {
          error = 'Password is required';
        } else if (typeof value === 'string') {
          const strength = calculatePasswordStrength(value);
          if (strength.score < 3) {
            error = 'Password is too weak. Please follow the requirements below.';
          }
        }
        break;
        
      case 'confirmPassword':
        if (!value) {
          error = 'Please confirm your password';
        } else if (typeof value === 'string' && value !== formData.password) {
          error = 'Passwords do not match';
        }
        break;
        
      case 'phoneNumber':
        if (value && typeof value === 'string' && !/^[\+]?[1-9][\d]{0,15}$/.test(value.replace(/[\s\-\(\)]/g, ''))) {
          error = 'Please enter a valid phone number';
        }
        break;
        
      case 'position':
        if (!value) {
          error = 'Position is required';
        } else if (typeof value === 'string' && value.length < 2) {
          error = 'Position must be at least 2 characters';
        }
        break;
        
      case 'startDate':
        if (!value) {
          error = 'Start date is required';
        } else if (typeof value === 'string') {
          const selectedDate = new Date(value);
          const today = new Date();
          const maxDate = new Date();
          maxDate.setFullYear(today.getFullYear() + 1);
          
          if (selectedDate < today) {
            error = 'Start date cannot be in the past';
          } else if (selectedDate > maxDate) {
            error = 'Start date cannot be more than 1 year in the future';
          }
        }
        break;
        
      case 'agreeToTerms':
        if (!value) {
          error = 'You must agree to the Terms of Service';
        }
        break;
        
      case 'agreeToPrivacy':
        if (!value) {
          error = 'You must agree to the Privacy Policy';
        }
        break;
    }
    
    setFieldErrors(prev => ({ ...prev, [name]: error }));
    return error;
  };

  // Update password strength when password changes
  useEffect(() => {
    if (formData.password) {
      setPasswordStrength(calculatePasswordStrength(formData.password));
    }
  }, [formData.password]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear error when user starts typing
    if (fieldErrors[name]) {
      setFieldErrors(prev => ({ ...prev, [name]: '' }));
    }
    
    // Real-time validation for certain fields
    if (isSubmitted) {
      setTimeout(() => {
        validateField(name as keyof RegistrationFormData, type === 'checkbox' ? checked : value);
      }, 500);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitted(true);

    // Validate all required fields
    const validationErrors: string[] = [];
    
    const firstNameError = validateField('firstName', formData.firstName);
    const lastNameError = validateField('lastName', formData.lastName);
    const emailError = validateField('email', formData.email);
    const passwordError = validateField('password', formData.password);
    const confirmPasswordError = validateField('confirmPassword', formData.confirmPassword);
    const positionError = validateField('position', formData.position);
    const startDateError = validateField('startDate', formData.startDate);
    const phoneError = validateField('phoneNumber', formData.phoneNumber);
    const termsError = validateField('agreeToTerms', formData.agreeToTerms);
    const privacyError = validateField('agreeToPrivacy', formData.agreeToPrivacy);
    
    if (firstNameError) validationErrors.push(firstNameError);
    if (lastNameError) validationErrors.push(lastNameError);
    if (emailError) validationErrors.push(emailError);
    if (passwordError) validationErrors.push(passwordError);
    if (confirmPasswordError) validationErrors.push(confirmPasswordError);
    if (positionError) validationErrors.push(positionError);
    if (startDateError) validationErrors.push(startDateError);
    if (phoneError) validationErrors.push(phoneError);
    if (termsError) validationErrors.push(termsError);
    if (privacyError) validationErrors.push(privacyError);

    if (validationErrors.length > 0) {
      setError('Please correct the errors below before submitting.');
      return;
    }

    setLoading(true);

    try {
      // Create full name for signup
      const fullName = `${formData.firstName.trim()} ${formData.lastName.trim()}`;
      
      await signup(formData.email, formData.password, fullName, formData.role);
      
      // Show success message before redirect
      setError('');
      
      // Small delay to show success state
      setTimeout(() => {
        navigate('/dashboard');
      }, 1000);
      
    } catch (err: any) {
      console.error('Registration error:', err);
      
      // Check for common Firestore permission errors that might indicate missing collections
      if (err.code === 'permission-denied' || err.message?.includes('Missing or insufficient permissions')) {
        setError(
          'Database initialization required. Please open the browser console (F12) and run: window.initializeDatabase()'
        );
      } else if (err.code === 'failed-precondition' || err.message?.includes('collection')) {
        setError(
          'Database setup issue detected. Please initialize the database by opening the console (F12) and running: window.initializeDatabase()'
        );
      } else {
        setError(err.message || 'Failed to create account. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const getPasswordStrengthColor = () => {
    if (passwordStrength.score <= 1) return 'bg-red-500';
    if (passwordStrength.score <= 2) return 'bg-orange-500';
    if (passwordStrength.score <= 3) return 'bg-yellow-500';
    if (passwordStrength.score <= 4) return 'bg-blue-500';
    return 'bg-green-500';
  };

  const getPasswordStrengthText = () => {
    if (passwordStrength.score <= 1) return 'Very Weak';
    if (passwordStrength.score <= 2) return 'Weak';
    if (passwordStrength.score <= 3) return 'Fair';
    if (passwordStrength.score <= 4) return 'Good';
    return 'Strong';
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-2xl mx-auto">
        <Card className="shadow-premium border-white/20 dark:border-white/10 backdrop-blur-xl">
          <CardHeader className="text-center pb-8">
            <div className="flex justify-center mb-6">
              <div className="h-16 w-16 rounded-full bg-primary-gradient flex items-center justify-center shadow-lg">
                <UserPlus className="h-8 w-8 text-white" />
              </div>
            </div>
            <CardTitle className="text-3xl font-bold text-gradient-primary mb-2">Create Your Account</CardTitle>
            <CardDescription className="text-lg text-gray-600 dark:text-gray-400">
              Join our HCM Time Tracking System and start managing your time efficiently
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className={cn(
                  "p-4 rounded-lg border flex items-start space-x-3",
                  error.includes('correct the errors') ? 
                    "bg-orange-50 border-orange-200 text-orange-800 dark:bg-orange-900/20 dark:border-orange-700 dark:text-orange-200" :
                    "bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-700 dark:text-red-200"
                )}>
                  <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <div className="text-sm font-medium">{error}</div>
                </div>
              )}
              
              {/* Personal Information Section */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2 mb-4">
                  <User className="w-5 h-5 text-primary" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Personal Information</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="First Name" required error={fieldErrors.firstName}>
                    <Input
                      name="firstName"
                      type="text"
                      placeholder="Enter your first name"
                      value={formData.firstName}
                      onChange={handleChange}
                      error={fieldErrors.firstName}
                      icon={<User className="w-5 h-5" />}
                    />
                  </FormField>
                  
                  <FormField label="Last Name" required error={fieldErrors.lastName}>
                    <Input
                      name="lastName"
                      type="text"
                      placeholder="Enter your last name"
                      value={formData.lastName}
                      onChange={handleChange}
                      error={fieldErrors.lastName}
                      icon={<User className="w-5 h-5" />}
                    />
                  </FormField>
                </div>
                
                <FormField label="Email Address" required error={fieldErrors.email}>
                  <Input
                    name="email"
                    type="email"
                    placeholder="Enter your email address"
                    value={formData.email}
                    onChange={handleChange}
                    error={fieldErrors.email}
                    icon={<Mail className="w-5 h-5" />}
                  />
                </FormField>
                
                <FormField label="Phone Number" error={fieldErrors.phoneNumber}>
                  <Input
                    name="phoneNumber"
                    type="tel"
                    placeholder="Enter your phone number (optional)"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    error={fieldErrors.phoneNumber}
                    icon={<Info className="w-5 h-5" />}
                  />
                </FormField>
              </div>
              
              {/* Account Security Section */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2 mb-4">
                  <Lock className="w-5 h-5 text-primary" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Account Security</h3>
                </div>
                
                <FormField label="Password" required error={fieldErrors.password}>
                  <div className="relative">
                    <Input
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Create a strong password"
                      value={formData.password}
                      onChange={handleChange}
                      error={fieldErrors.password}
                      icon={<Lock className="w-5 h-5" />}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  
                  {/* Password Strength Indicator */}
                  {formData.password && (
                    <div className="mt-3 space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Password Strength:</span>
                        <span className={cn(
                          "font-medium",
                          passwordStrength.score <= 2 ? "text-red-600 dark:text-red-400" :
                          passwordStrength.score <= 3 ? "text-yellow-600 dark:text-yellow-400" :
                          passwordStrength.score <= 4 ? "text-blue-600 dark:text-blue-400" :
                          "text-green-600 dark:text-green-400"
                        )}>
                          {getPasswordStrengthText()}
                        </span>
                      </div>
                      
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div 
                          className={cn("h-2 rounded-full transition-all duration-300", getPasswordStrengthColor())}
                          style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                        />
                      </div>
                      
                      {passwordStrength.feedback.length > 0 && (
                        <div className="grid grid-cols-1 gap-1 text-xs text-gray-600 dark:text-gray-400">
                          {passwordStrength.feedback.map((tip, index) => (
                            <div key={index} className="flex items-center space-x-1">
                              <AlertCircle className="w-3 h-3" />
                              <span>{tip}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </FormField>
                
                <FormField label="Confirm Password" required error={fieldErrors.confirmPassword}>
                  <div className="relative">
                    <Input
                      name="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Confirm your password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      error={fieldErrors.confirmPassword}
                      icon={<Lock className="w-5 h-5" />}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  
                  {formData.confirmPassword && formData.password && formData.confirmPassword === formData.password && (
                    <div className="flex items-center space-x-2 mt-2 text-green-600 dark:text-green-400">
                      <CheckCircle className="w-4 h-4" />
                      <span className="text-sm">Passwords match</span>
                    </div>
                  )}
                </FormField>
              </div>
              
              {/* Professional Information Section */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2 mb-4">
                  <Building2 className="w-5 h-5 text-primary" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Professional Information</h3>
                </div>
                
                <FormField label="Position/Role" required error={fieldErrors.position}>
                  <Input
                    name="position"
                    type="text"
                    placeholder="Enter your job position"
                    value={formData.position}
                    onChange={handleChange}
                    error={fieldErrors.position}
                    icon={<Building2 className="w-5 h-5" />}
                  />
                </FormField>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Account Type" required>
                    <select
                      name="role"
                      value={formData.role}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    >
                      <option value="employee">Employee</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </FormField>
                  
                  <FormField label="Start Date" required error={fieldErrors.startDate}>
                    <Input
                      name="startDate"
                      type="date"
                      value={formData.startDate}
                      onChange={handleChange}
                      error={fieldErrors.startDate}
                      icon={<Clock className="w-5 h-5" />}
                    />
                  </FormField>
                </div>
                
                <FormField label="Timezone" required>
                  <Input
                    name="timezone"
                    type="text"
                    value={formData.timezone}
                    onChange={handleChange}
                    readOnly
                    className="bg-gray-50 dark:bg-gray-700"
                    icon={<MapPin className="w-5 h-5" />}
                  />
                </FormField>
              </div>
              
              {/* Agreement Section */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2 mb-4">
                  <Shield className="w-5 h-5 text-primary" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Terms & Privacy</h3>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-start space-x-3">
                    <input
                      type="checkbox"
                      name="agreeToTerms"
                      checked={formData.agreeToTerms}
                      onChange={handleChange}
                      className="mt-1 h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
                    />
                    <label className="text-sm text-gray-700 dark:text-gray-300">
                      I agree to the{' '}
                      <Link to="/terms" className="text-primary hover:underline font-medium">
                        Terms of Service
                      </Link>
                      {' '}and understand the platform policies.
                    </label>
                  </div>
                  {fieldErrors.agreeToTerms && (
                    <p className="text-sm text-red-600 dark:text-red-400 ml-7">{fieldErrors.agreeToTerms}</p>
                  )}
                  
                  <div className="flex items-start space-x-3">
                    <input
                      type="checkbox"
                      name="agreeToPrivacy"
                      checked={formData.agreeToPrivacy}
                      onChange={handleChange}
                      className="mt-1 h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
                    />
                    <label className="text-sm text-gray-700 dark:text-gray-300">
                      I agree to the{' '}
                      <Link to="/privacy" className="text-primary hover:underline font-medium">
                        Privacy Policy
                      </Link>
                      {' '}and consent to data processing.
                    </label>
                  </div>
                  {fieldErrors.agreeToPrivacy && (
                    <p className="text-sm text-red-600 dark:text-red-400 ml-7">{fieldErrors.agreeToPrivacy}</p>
                  )}
                </div>
              </div>
              
              {/* Submit Button */}
              <div className="pt-6">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Creating Account...</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <UserPlus className="w-5 h-5" />
                      <span>Create Account</span>
                    </div>
                  )}
                </Button>
              </div>
              
              {/* Login Link */}
              <div className="text-center pt-4 border-t border-gray-200 dark:border-gray-700">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Already have an account?{' '}
                  <Link 
                    to="/login" 
                    className="text-primary hover:underline font-medium"
                  >
                    Sign in here
                  </Link>
                </p>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default RegisterForm;