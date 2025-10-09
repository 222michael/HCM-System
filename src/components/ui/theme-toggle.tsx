import * as React from "react"
import { Sun, Moon } from "lucide-react"
import { cn } from "../../lib/utils"
import { Button } from "./button"

interface ThemeToggleProps {
  className?: string
  size?: "sm" | "default" | "lg"
}

const ThemeToggle: React.FC<ThemeToggleProps> = ({ className, size = "default" }) => {
  const [isDarkMode, setIsDarkMode] = React.useState(() => {
    // Check if we're in the browser
    if (typeof window !== 'undefined') {
      // Check localStorage first
      const savedTheme = localStorage.getItem('theme')
      if (savedTheme) {
        return savedTheme === 'dark'
      }
      // Check system preference
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    }
    return false
  })

  React.useEffect(() => {
    const root = window.document.documentElement
    
    if (isDarkMode) {
      root.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      root.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }, [isDarkMode])

  // Listen for system theme changes
  React.useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    
    const handleChange = (e: MediaQueryListEvent) => {
      // Only update if user hasn't manually set a preference
      if (!localStorage.getItem('theme')) {
        setIsDarkMode(e.matches)
      }
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode)
  }

  const iconSize = {
    sm: 16,
    default: 20,
    lg: 24
  }

  return (
    <Button
      variant="ghost"
      size={size === "sm" ? "sm" : size === "lg" ? "lg" : "icon"}
      onClick={toggleTheme}
      className={cn(
        "relative overflow-hidden transition-all duration-300 hover:bg-gray-100 dark:hover:bg-gray-800",
        className
      )}
      aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
    >
      <div className="relative">
        {/* Sun icon for light mode */}
        <Sun
          size={iconSize[size]}
          className={cn(
            "transition-all duration-300 text-yellow-500",
            isDarkMode 
              ? "rotate-90 scale-0 opacity-0" 
              : "rotate-0 scale-100 opacity-100"
          )}
        />
        
        {/* Moon icon for dark mode */}
        <Moon
          size={iconSize[size]}
          className={cn(
            "absolute top-0 left-0 transition-all duration-300 text-blue-500",
            isDarkMode 
              ? "rotate-0 scale-100 opacity-100" 
              : "-rotate-90 scale-0 opacity-0"
          )}
        />
      </div>
      
      {/* Decorative background animation */}
      <div
        className={cn(
          "absolute inset-0 -z-10 rounded-full transition-all duration-500",
          isDarkMode
            ? "bg-gradient-to-br from-blue-500/10 to-purple-500/10"
            : "bg-gradient-to-br from-yellow-500/10 to-orange-500/10"
        )}
      />
    </Button>
  )
}

// Advanced Theme Context Provider
interface ThemeContextType {
  theme: 'light' | 'dark' | 'system'
  isDarkMode: boolean
  toggleTheme: () => void
  setTheme: (theme: 'light' | 'dark' | 'system') => void
}

const ThemeContext = React.createContext<ThemeContextType | undefined>(undefined)

interface ThemeProviderProps {
  children: React.ReactNode
  defaultTheme?: 'light' | 'dark' | 'system'
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ 
  children, 
  defaultTheme = 'system' 
}) => {
  const [theme, setThemeState] = React.useState<'light' | 'dark' | 'system'>(defaultTheme)
  const [isDarkMode, setIsDarkMode] = React.useState(false)

  React.useEffect(() => {
    const root = window.document.documentElement
    
    // Get theme from localStorage or use default
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | 'system' | null
    const currentTheme = savedTheme || defaultTheme
    setThemeState(currentTheme)

    const updateTheme = (newTheme: 'light' | 'dark' | 'system') => {
      let shouldBeDark = false

      if (newTheme === 'system') {
        shouldBeDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      } else {
        shouldBeDark = newTheme === 'dark'
      }

      setIsDarkMode(shouldBeDark)
      
      if (shouldBeDark) {
        root.classList.add('dark')
      } else {
        root.classList.remove('dark')
      }
    }

    updateTheme(currentTheme)

    // Listen for system theme changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleMediaChange = () => {
      if (currentTheme === 'system') {
        updateTheme('system')
      }
    }

    mediaQuery.addEventListener('change', handleMediaChange)
    return () => mediaQuery.removeEventListener('change', handleMediaChange)
  }, [defaultTheme])

  const setTheme = React.useCallback((newTheme: 'light' | 'dark' | 'system') => {
    setThemeState(newTheme)
    localStorage.setItem('theme', newTheme)
    
    let shouldBeDark = false
    if (newTheme === 'system') {
      shouldBeDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    } else {
      shouldBeDark = newTheme === 'dark'
    }

    setIsDarkMode(shouldBeDark)
    
    const root = window.document.documentElement
    if (shouldBeDark) {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [])

  const toggleTheme = React.useCallback(() => {
    const newTheme = isDarkMode ? 'light' : 'dark'
    setTheme(newTheme)
  }, [isDarkMode, setTheme])

  const contextValue = React.useMemo(() => ({
    theme,
    isDarkMode,
    toggleTheme,
    setTheme
  }), [theme, isDarkMode, toggleTheme, setTheme])

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = (): ThemeContextType => {
  const context = React.useContext(ThemeContext)
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

export { ThemeToggle }