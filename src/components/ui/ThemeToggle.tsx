import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme, Theme } from '../../contexts/ThemeContext';
import { Button } from './button';

interface ThemeToggleProps {
  showLabel?: boolean;
  variant?: 'icon' | 'dropdown';
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ 
  showLabel = false, 
  variant = 'icon',
  className = ''
}) => {
  const { theme, actualTheme, setTheme, toggleTheme } = useTheme();

  const getThemeIcon = (currentTheme: Theme) => {
    switch (currentTheme) {
      case 'light':
        return <Sun className="h-4 w-4" />;
      case 'dark':
        return <Moon className="h-4 w-4" />;
      case 'system':
        return <Monitor className="h-4 w-4" />;
      default:
        return <Sun className="h-4 w-4" />;
    }
  };

  const getThemeLabel = (currentTheme: Theme) => {
    switch (currentTheme) {
      case 'light':
        return 'Light';
      case 'dark':
        return 'Dark';
      case 'system':
        return 'System';
      default:
        return 'Light';
    }
  };

  if (variant === 'dropdown') {
    return (
      <div className={`relative ${className}`}>
        <select
          value={theme}
          onChange={(e) => setTheme(e.target.value as Theme)}
          className="flex h-10 w-full rounded-md border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          style={{
            backgroundColor: 'var(--input-bg)',
            borderColor: 'var(--input-border)',
            color: 'var(--text-primary)'
          }}
        >
          <option value="light">☀️ Light</option>
          <option value="dark">🌙 Dark</option>
          <option value="system">💻 System</option>
        </select>
      </div>
    );
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggleTheme}
      className={`flex items-center space-x-2 ${className}`}
      title={`Current theme: ${getThemeLabel(theme)} (${actualTheme})`}
    >
      {getThemeIcon(theme)}
      {showLabel && (
        <span className="text-sm">
          {getThemeLabel(theme)}
        </span>
      )}
    </Button>
  );
};

// Advanced theme selector with all options
export const ThemeSelector: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { theme, setTheme } = useTheme();

  const themes: { value: Theme; label: string; icon: React.ReactNode; description: string }[] = [
    {
      value: 'light',
      label: 'Light',
      icon: <Sun className="h-4 w-4" />,
      description: 'Light theme with bright colors'
    },
    {
      value: 'dark',
      label: 'Dark',
      icon: <Moon className="h-4 w-4" />,
      description: 'Dark theme for low-light environments'
    },
    {
      value: 'system',
      label: 'System',
      icon: <Monitor className="h-4 w-4" />,
      description: 'Follow system preference'
    }
  ];

  return (
    <div className={`space-y-3 ${className}`}>
      <h3 className="text-sm font-medium text-gray-900">Theme</h3>
      <div className="grid grid-cols-1 gap-2">
        {themes.map((themeOption) => (
          <button
            key={themeOption.value}
            onClick={() => setTheme(themeOption.value)}
            className={`flex items-center space-x-3 p-3 rounded-lg border transition-all ${
              theme === themeOption.value
                ? 'border-blue-600 bg-blue-50 text-blue-900'
                : 'border hover:bg-gray-50'
            }`}
          >
            {themeOption.icon}
            <div className="flex-1 text-left">
              <div className="text-sm font-medium">
                {themeOption.label}
              </div>
              <div className="text-xs text-gray-500">
                {themeOption.description}
              </div>
            </div>
            {theme === themeOption.value && (
              <div className="h-4 w-4 rounded-full bg-blue-600"></div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};