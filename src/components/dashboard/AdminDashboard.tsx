import React, { useState, useEffect } from 'react';
import { adminService, EmployeeSummary } from '../../services/adminService';
import { PunchManagement } from '../admin/PunchManagement';
import { ReportsView } from '../admin/ReportsView';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { 
  Users, 
  Clock, 
  FileText, 
  Settings, 
  RefreshCw, 
  UserCheck, 
  UserX, 
  AlertTriangle,
  Edit,
  BarChart3,
  Home
} from 'lucide-react';

type AdminView = 'overview' | 'punch-management' | 'reports' | 'settings';

export const AdminDashboard: React.FC = () => {
  const [currentView, setCurrentView] = useState<AdminView>('overview');
  const [employeeSummaries, setEmployeeSummaries] = useState<EmployeeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>('');

  const loadEmployeeSummaries = async () => {
    try {
      setError('');
      const summaries = await adminService.getEmployeeSummary();
      setEmployeeSummaries(summaries);
    } catch (err: any) {
      console.error('Failed to load employee summaries:', err);
      setError('Failed to load employee data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    if (currentView !== 'overview') return;
    setRefreshing(true);
    await loadEmployeeSummaries();
  };

  useEffect(() => {
    if (currentView === 'overview') {
      loadEmployeeSummaries();
    }
  }, [currentView]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'present': return 'text-green-600 bg-green-100';
      case 'in_progress': return 'text-blue-600 bg-blue-100';
      case 'late': return 'text-orange-600 bg-orange-100';
      case 'absent': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'present': return <UserCheck className="h-4 w-4" />;
      case 'in_progress': return <Clock className="h-4 w-4" />;
      case 'late': return <AlertTriangle className="h-4 w-4" />;
      case 'absent': return <UserX className="h-4 w-4" />;
      default: return <Users className="h-4 w-4" />;
    }
  };

  const formatTime = (date?: Date) => {
    if (!date) return '--:--';
    return date.toLocaleTimeString('en-US', {
      hour12: true,
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const stats = {
    totalEmployees: employeeSummaries.length,
    currentlyPresent: employeeSummaries.filter(emp => emp.todayStatus === 'present' || emp.todayStatus === 'in_progress').length,
    currentlyClocked: employeeSummaries.filter(emp => emp.isPunchedIn).length,
    lateToday: employeeSummaries.filter(emp => emp.todayStatus === 'late').length,
    totalTodayHours: employeeSummaries.reduce((sum, emp) => sum + emp.todayHours, 0),
    avgTodayHours: employeeSummaries.length > 0 
      ? employeeSummaries.reduce((sum, emp) => sum + emp.todayHours, 0) / employeeSummaries.length 
      : 0
  };

  const navigationItems = [
    {
      id: 'overview' as AdminView,
      label: 'Overview',
      icon: <Home className="h-4 w-4" />,
      description: 'Dashboard overview'
    },
    {
      id: 'punch-management' as AdminView,
      label: 'Punch Management',
      icon: <Edit className="h-4 w-4" />,
      description: 'Edit punch records'
    },
    {
      id: 'reports' as AdminView,
      label: 'Reports',
      icon: <BarChart3 className="h-4 w-4" />,
      description: 'Generate reports'
    },
    {
      id: 'settings' as AdminView,
      label: 'Settings',
      icon: <Settings className="h-4 w-4" />,
      description: 'System settings'
    }
  ];

  const renderContent = () => {
    switch (currentView) {
      case 'punch-management':
        return <PunchManagement />;
      case 'reports':
        return <ReportsView />;
      case 'settings':
        return (
          <Card>
            <CardHeader>
              <CardTitle>System Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-500">Settings functionality will be implemented in future updates.</p>
            </CardContent>
          </Card>
        );
      default:
        return renderOverview();
    }
  };

  const renderOverview = () => {
    if (loading && !refreshing) {
      return (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">Loading admin dashboard...</span>
        </div>
      );
    }

    return (
      <div className="space-y-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Employees
              </CardTitle>
              <Users className="h-4 w-4 text-gray-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalEmployees}</div>
              <p className="text-xs text-gray-500">
                Active employees
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Currently Clocked In
              </CardTitle>
              <Clock className="h-4 w-4 text-gray-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{stats.currentlyClocked}</div>
              <p className="text-xs text-gray-500">
                Active sessions
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Present Today
              </CardTitle>
              <UserCheck className="h-4 w-4 text-gray-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.currentlyPresent}</div>
              <p className="text-xs text-gray-500">
                Including in-progress
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Late Today
              </CardTitle>
              <AlertTriangle className="h-4 w-4 text-gray-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{stats.lateToday}</div>
              <p className="text-xs text-gray-500">
                Late arrivals
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Employee List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Employee Status Overview</span>
              <span className="text-sm font-normal text-gray-500">
                Today • {new Date().toLocaleDateString()}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {employeeSummaries.length > 0 ? (
              <div className="overflow-x-auto -mx-6 sm:mx-0">
                <div className="inline-block min-w-full align-middle">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-700">
                        <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300 min-w-[200px]">
                          Employee
                        </th>
                        <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300 min-w-[120px]">
                          Status
                        </th>
                        <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300 min-w-[100px]">
                          Today Hours
                        </th>
                        <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300 min-w-[100px]">
                          Weekly Hours
                        </th>
                        <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300 min-w-[120px]">
                          Last Punch
                        </th>
                        <th className="text-center py-3 px-4 font-medium text-gray-700 dark:text-gray-300 min-w-[80px]">
                          Role
                        </th>
                      </tr>
                    </thead>
                  <tbody>
                    {employeeSummaries.map((employee, index) => (
                      <tr key={employee.userProfile.uid} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
                        <td className="py-3 px-4">
                          <div>
                            <div className="font-medium text-gray-900 dark:text-gray-100">
                              {employee.userProfile.fullName}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {employee.userProfile.email}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(employee.todayStatus)}`}>
                            {getStatusIcon(employee.todayStatus)}
                            <span className="ml-1 capitalize">
                              {employee.todayStatus.replace('_', ' ')}
                            </span>
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-medium text-gray-900 dark:text-gray-100">
                          {employee.todayHours.toFixed(2)}h
                        </td>
                        <td className="py-3 px-4 text-center text-gray-700 dark:text-gray-300">
                          {employee.weeklyHours.toFixed(2)}h
                        </td>
                        <td className="py-3 px-4 text-center text-gray-500 dark:text-gray-400">
                          {formatTime(employee.lastPunchTime)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            employee.userProfile.role === 'admin' 
                              ? 'bg-purple-100 text-purple-800' 
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {employee.userProfile.role}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No employees found</p>
                <p className="text-sm">Employee data will appear here when available</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Today's Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Hours Worked:</span>
                  <span className="font-semibold">{stats.totalTodayHours.toFixed(2)}h</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Average per Employee:</span>
                  <span className="font-semibold">{stats.avgTodayHours.toFixed(2)}h</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Attendance Rate:</span>
                  <span className="font-semibold">
                    {stats.totalEmployees > 0 
                      ? Math.round((stats.currentlyPresent / stats.totalEmployees) * 100)
                      : 0}%
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => setCurrentView('reports')}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Generate Daily Report
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => setCurrentView('punch-management')}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Manage Punch Records
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => setCurrentView('settings')}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  System Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Admin Dashboard
            </h1>
            <p className="text-gray-600 mt-2">
              Manage employees and view reports
            </p>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-4">
            {currentView === 'overview' && (
              <Button 
                onClick={handleRefresh} 
                disabled={refreshing}
                variant="outline"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            )}
          </div>
        </div>

        {/* Navigation */}
        <div className="mb-8">
          <nav className="flex flex-wrap gap-1 bg-white dark:bg-gray-800 p-1 rounded-lg border border-gray-200 dark:border-gray-700">
            {navigationItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setCurrentView(item.id)}
                className={`flex items-center px-3 sm:px-4 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors ${
                  currentView === item.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                {item.icon}
                <span className="ml-1 sm:ml-2 hidden sm:inline">{item.label}</span>
                <span className="ml-1 sm:hidden text-xs">{item.label.split(' ')[0]}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        {renderContent()}
      </div>
    </div>
  );
};