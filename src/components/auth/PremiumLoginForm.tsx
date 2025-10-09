import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { Button } from '../ui/button'
import { Input, FormField } from '../ui/input'
import { Card, CardContent } from '../ui/card'
import { ThemeToggle } from '../ui/theme-toggle'
import { SignupModal } from './SignupModal'
import { ForgotPasswordModal } from './ForgotPasswordModal'
import { Clock, Eye, EyeOff, User, Lock, Shield } from 'lucide-react'
// Removed unused cn import

interface LoginFormData {
  email: string
  password: string
  rememberMe: boolean
}

export const PremiumLoginForm: React.FC = () => {
  const [formData, setFormData] = useState<LoginFormData>({
    email: '',
    password: '',
    rememberMe: false
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Partial<LoginFormData>>({})
  const [showSignupModal, setShowSignupModal] = useState(false)
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const validateForm = (): boolean => {
    const newErrors: Partial<LoginFormData> = {}

    if (!formData.email) {
      newErrors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address'
    }

    if (!formData.password) {
      newErrors.password = 'Password is required'
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent, role: 'employee' | 'admin' = 'employee') => {
    e.preventDefault()
    
    if (!validateForm()) return

    setLoading(true)
    // Clear any existing errors
    setErrors({})
    
    try {
      await login(formData.email, formData.password)
      navigate(role === 'admin' ? '/admin' : '/dashboard')
    } catch (error) {
      // Set only one error message for login failure
      setErrors({ email: 'Invalid email or password', password: undefined })
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: keyof LoginFormData) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = field === 'rememberMe' ? e.target.checked : e.target.value
    setFormData(prev => ({ ...prev, [field]: value }))
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }))
    }
  }

  return (
    <div className="min-h-screen bg-gradient-auth-light dark:bg-gradient-auth-dark relative overflow-hidden">
      {/* Animated background blobs */}
      <div className="absolute top-0 left-0 w-72 h-72 bg-purple-300/20 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob" />
      <div className="absolute top-0 right-0 w-72 h-72 bg-blue-300/20 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000" />
      <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300/20 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000" />

      {/* Theme toggle in top right */}
      <div className="absolute top-6 right-6 z-10">
        <ThemeToggle size="lg" />
      </div>

      {/* Main content */}
      <div className="relative z-10 flex items-center justify-center min-h-screen p-4">
        <div className="w-full max-w-md animate-fade-in">
          {/* Logo and branding */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-primary-gradient rounded-3xl shadow-premium mb-4 animate-float">
              <Clock className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gradient-primary mb-2">
              Mini HCM
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Enterprise Time Tracking System
            </p>
          </div>

          {/* Login card */}
          <Card variant="glass" className="backdrop-blur-xl border-white/20 dark:border-white/10 shadow-premium animate-scale-in">
            <CardContent className="p-10">
              <form onSubmit={(e) => handleSubmit(e, 'employee')} className="space-y-6">
                {/* Email field */}
                <FormField 
                  label="Email Address" 
                  required 
                  error={errors.email}
                >
                  <Input
                    type="email"
                    placeholder="Enter your email address"
                    value={formData.email}
                    onChange={handleInputChange('email')}
                    icon={<User className="w-5 h-5" />}
                    error={errors.email}
                  />
                </FormField>

                {/* Password field */}
                <FormField 
                  label="Password" 
                  required 
                  error={errors.password}
                >
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={handleInputChange('password')}
                      icon={<Lock className="w-5 h-5" />}
                      error={errors.password}
                    />
                    <button
                      type="button"
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </FormField>

                {/* Remember me and forgot password */}
                <div className="flex items-center justify-between">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.rememberMe}
                      onChange={handleInputChange('rememberMe')}
                      className="w-5 h-5 text-purple-600 bg-gray-100 border-gray-300 rounded focus:ring-purple-500 dark:focus:ring-purple-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      Remember me
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotPasswordModal(true)}
                    className="text-sm text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 font-medium transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>

                {/* Employee Login Button */}
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={loading}
                  className="w-full"
                  icon={<User className="w-5 h-5" />}
                >
                  Employee Login
                </Button>

                {/* Admin Login Button */}
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={(e) => handleSubmit(e, 'admin')}
                  disabled={loading}
                  className="w-full"
                  icon={<Shield className="w-5 h-5" />}
                >
                  Admin Login
                </Button>
              </form>

              {/* Footer */}
              <div className="mt-8 text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Don't have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setShowSignupModal(true)}
                    className="text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 font-semibold transition-colors"
                  >
                    Sign up now
                  </button>
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Security badge */}
          <div className="text-center mt-6">
            <div className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 dark:bg-black/20 rounded-full backdrop-blur-sm border border-white/20 dark:border-white/10">
              <Shield className="w-4 h-4 text-green-500" />
              <span className="text-xs text-gray-600 dark:text-gray-400">
                Enterprise-grade security
              </span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Modals */}
      <SignupModal 
        isOpen={showSignupModal} 
        onClose={() => setShowSignupModal(false)} 
      />
      <ForgotPasswordModal 
        isOpen={showForgotPasswordModal} 
        onClose={() => setShowForgotPasswordModal(false)} 
      />
    </div>
  )
}