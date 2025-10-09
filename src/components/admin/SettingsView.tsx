import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { ThemeToggle } from '../ui/theme-toggle';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../ui/toast';
import { 
  Settings,
  User,
  Bell,
  Shield,
  Clock,
  Globe,
  Database,
  Mail,
  Key,
  Save,
  RefreshCw,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface SystemSetting {
  id: string;
  category: string;
  name: string;
  description: string;
  type: 'text' | 'email' | 'number' | 'boolean' | 'select';
  value: any;
  options?: string[];
}

export const SettingsView: React.FC = () => {
  const { userProfile } = useAuth();
  const { showToast } = useToast();

  const [systemSettings, setSystemSettings] = useState<SystemSetting[]>([
    {
      id: 'company_name',
      category: 'General',
      name: 'Company Name',
      description: 'Your company or organization name',
      type: 'text',
      value: 'Acme Corporation'
    },
    {
      id: 'company_email',
      category: 'General',
      name: 'Company Email',
      description: 'Primary contact email for your organization',
      type: 'email',
      value: 'contact@acme.com'
    },
    {
      id: 'work_hours_start',
      category: 'Time & Attendance',
      name: 'Standard Work Start Time',
      description: 'Default start time for regular work hours',
      type: 'text',
      value: '09:00'
    },
    {
      id: 'work_hours_end',
      category: 'Time & Attendance',
      name: 'Standard Work End Time',
      description: 'Default end time for regular work hours',
      type: 'text',
      value: '18:00'
    },
    {
      id: 'overtime_rate',
      category: 'Time & Attendance',
      name: 'Overtime Rate Multiplier',
      description: 'Multiplier for overtime pay calculation',
      type: 'number',
      value: 1.5
    },
    {
      id: 'timezone',
      category: 'Time & Attendance',
      name: 'System Timezone',
      description: 'Default timezone for the system',
      type: 'select',
      value: 'America/New_York',
      options: [
        'America/New_York',
        'America/Chicago',
        'America/Denver',
        'America/Los_Angeles',
        'Europe/London',
        'Europe/Paris',
        'Asia/Tokyo',
        'Asia/Singapore'
      ]
    },
    {
      id: 'email_notifications',
      category: 'Notifications',
      name: 'Email Notifications',
      description: 'Send email notifications for important events',
      type: 'boolean',
      value: true
    },
    {
      id: 'sms_notifications',
      category: 'Notifications',
      name: 'SMS Notifications',
      description: 'Send SMS notifications for urgent alerts',
      type: 'boolean',
      value: false
    },
    {
      id: 'require_2fa',
      category: 'Security',
      name: 'Require Two-Factor Authentication',
      description: 'Enforce 2FA for all users',
      type: 'boolean',
      value: false
    },
    {
      id: 'session_timeout',
      category: 'Security',
      name: 'Session Timeout (minutes)',
      description: 'Automatic logout after inactivity',
      type: 'number',
      value: 60
    },
    {
      id: 'backup_frequency',
      category: 'System',
      name: 'Backup Frequency',
      description: 'How often to create system backups',
      type: 'select',
      value: 'daily',
      options: ['hourly', 'daily', 'weekly', 'monthly']
    }
  ]);

  const [userSettings, setUserSettings] = useState({
    displayName: userProfile?.email?.split('@')[0] || 'Admin User',
    email: userProfile?.email || 'admin@example.com',
    phone: '+1 (555) 123-4567',
    notifications: {
      email: true,
      sms: false,
      push: true
    }
  });

  const settingCategories = Array.from(new Set(systemSettings.map(s => s.category)));

  const handleSystemSettingChange = (settingId: string, newValue: any) => {
    setSystemSettings(prev => prev.map(setting => 
      setting.id === settingId ? { ...setting, value: newValue } : setting
    ));
  };

  const handleUserSettingChange = (field: string, value: any) => {
    setUserSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleNotificationChange = (type: string, value: boolean) => {
    setUserSettings(prev => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [type]: value
      }
    }));
  };

  const handleSaveSettings = () => {
    showToast({
      type: 'success',
      title: 'Settings Saved',
      message: 'All settings have been saved successfully.'
    });
  };

  const handleResetSettings = () => {
    showToast({
      type: 'warning',
      title: 'Settings Reset',
      message: 'Settings have been reset to default values.'
    });
  };

  const handleExportSettings = () => {
    showToast({
      type: 'info',
      title: 'Export Started',
      message: 'Settings are being exported to a backup file.'
    });
  };

  const handleImportSettings = () => {
    showToast({
      type: 'info',
      title: 'Import Settings',
      message: 'Import settings feature would open file dialog here.'
    });
  };

  const renderSettingInput = (setting: SystemSetting) => {
    switch (setting.type) {
      case 'boolean':
        return (
          <div className="flex items-center">
            <input
              type="checkbox"
              id={setting.id}
              checked={setting.value}
              onChange={(e) => handleSystemSettingChange(setting.id, e.target.checked)}
              className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
            />
            <label htmlFor={setting.id} className="ml-2 text-sm text-gray-700 dark:text-gray-300">
              {setting.value ? 'Enabled' : 'Disabled'}
            </label>
          </div>
        );
      case 'select':
        return (
          <select
            value={setting.value}
            onChange={(e) => handleSystemSettingChange(setting.id, e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          >
            {setting.options?.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        );
      case 'number':
        return (
          <Input
            type="number"
            value={setting.value}
            onChange={(e) => handleSystemSettingChange(setting.id, parseFloat(e.target.value))}
            step={setting.id === 'overtime_rate' ? '0.1' : '1'}
          />
        );
      default:
        return (
          <Input
            type={setting.type}
            value={setting.value}
            onChange={(e) => handleSystemSettingChange(setting.id, e.target.value)}
          />
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* User Profile Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <User className="w-5 h-5 mr-2" />
            User Profile
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Display Name
              </label>
              <Input
                value={userSettings.displayName}
                onChange={(e) => handleUserSettingChange('displayName', e.target.value)}
                placeholder="Enter your display name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email Address
              </label>
              <Input
                type="email"
                value={userSettings.email}
                onChange={(e) => handleUserSettingChange('email', e.target.value)}
                placeholder="Enter your email"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Phone Number
              </label>
              <Input
                value={userSettings.phone}
                onChange={(e) => handleUserSettingChange('phone', e.target.value)}
                placeholder="Enter your phone number"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Theme Preference
              </label>
              <div className="flex items-center">
                <ThemeToggle />
                <span className="ml-3 text-sm text-gray-600 dark:text-gray-400">
                  Toggle between light and dark mode
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Bell className="w-5 h-5 mr-2" />
            Notification Preferences
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white">Email Notifications</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400">Receive notifications via email</p>
              </div>
              <input
                type="checkbox"
                checked={userSettings.notifications.email}
                onChange={(e) => handleNotificationChange('email', e.target.checked)}
                className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white">SMS Notifications</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400">Receive notifications via SMS</p>
              </div>
              <input
                type="checkbox"
                checked={userSettings.notifications.sms}
                onChange={(e) => handleNotificationChange('sms', e.target.checked)}
                className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white">Push Notifications</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400">Receive browser push notifications</p>
              </div>
              <input
                type="checkbox"
                checked={userSettings.notifications.push}
                onChange={(e) => handleNotificationChange('push', e.target.checked)}
                className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* System Settings */}
      {settingCategories.map(category => {
        const categorySettings = systemSettings.filter(s => s.category === category);
        const getCategoryIcon = (category: string) => {
          switch (category) {
            case 'General': return Globe;
            case 'Time & Attendance': return Clock;
            case 'Notifications': return Bell;
            case 'Security': return Shield;
            case 'System': return Database;
            default: return Settings;
          }
        };
        const CategoryIcon = getCategoryIcon(category);

        return (
          <Card key={category}>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CategoryIcon className="w-5 h-5 mr-2" />
                {category}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {categorySettings.map(setting => (
                  <div key={setting.id} className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {setting.name}
                      </label>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {setting.description}
                      </p>
                    </div>
                    <div>
                      {renderSettingInput(setting)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Action Buttons */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Settings className="w-5 h-5 mr-2" />
            System Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <Button onClick={handleSaveSettings} className="flex-1 md:flex-none">
              <Save className="w-4 h-4 mr-2" />
              Save All Settings
            </Button>
            <Button onClick={handleResetSettings} variant="outline">
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset to Defaults
            </Button>
            <Button onClick={handleExportSettings} variant="outline">
              <Database className="w-4 h-4 mr-2" />
              Export Settings
            </Button>
            <Button onClick={handleImportSettings} variant="outline">
              <Database className="w-4 h-4 mr-2" />
              Import Settings
            </Button>
          </div>
          
          <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <div className="flex items-start">
              <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 mr-3" />
              <div>
                <h4 className="font-medium text-yellow-800 dark:text-yellow-200">Important Notice</h4>
                <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                  Changes to system settings may affect all users. Please review carefully before saving.
                  Some changes may require a system restart to take effect.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SettingsView;