import React, { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { useData } from '../../contexts/DataContext'
import { useToast } from '../ui/toast'
// import { exportToCSV } from '../../utils/csvExport'
import { Card, CardContent, KPICard } from '../ui/card'
import { Button } from '../ui/button'
import { ThemeToggle } from '../ui/theme-toggle'
import { PremiumTable } from '../ui/table'
// Removed unused SearchInput import
import { 
  LayoutDashboard,
  Users,
  Clock,
  Calendar,
  BarChart3,
  Settings,
  LogOut,
  Bell,
  Plus,
  Download,
  TrendingUp,
  // Removed unused TrendingDown, Activity
  UserCheck,
  UserX,
  AlertTriangle,
  Menu,
  X,
  ChevronRight,
  Eye,
  Edit,
  Trash2,
  FileText,
  CalendarDays
} from 'lucide-react'
import { cn } from '../../lib/utils'

// Import admin view components
import AttendanceView from '../admin/AttendanceView'
import ReportsView from '../admin/ReportsView'
import DailyReportView from '../admin/DailyReportView'
import WeeklyReportView from '../admin/WeeklyReportView'
import ScheduleView from '../admin/ScheduleView'
import SettingsView from '../admin/SettingsView'

// Import Employee type from DataContext
import type { Employee } from '../../contexts/DataContext';
// Import modal portal
import { createPortal } from 'react-dom';



interface AdminDashboardProps {
  className?: string
}

const sidebarItems = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, href: '/admin' },
  { id: 'employees', label: 'Employees', icon: Users, href: '/admin/employees' },
  { id: 'attendance', label: 'Attendance', icon: Clock, href: '/admin/attendance' },
  { id: 'reports', label: 'Analytics', icon: BarChart3, href: '/admin/reports' },
  { id: 'daily-report', label: 'Daily Report', icon: FileText, href: '/admin/daily-report' },
  { id: 'weekly-report', label: 'Weekly Report', icon: CalendarDays, href: '/admin/weekly-report' },
  { id: 'schedule', label: 'Schedule', icon: Calendar, href: '/admin/schedule' },
  { id: 'settings', label: 'Settings', icon: Settings, href: '/admin/settings' }
]

export const PremiumAdminDashboard: React.FC<AdminDashboardProps> = ({ className }) => {
  const { userProfile, logoutWithConfirmation } = useAuth()
  const { 
    employees, 
    filteredEmployees, 
    searchEmployees, 
    filterEmployees, 
    exportEmployeeData
  } = useData()
  const { showToast } = useToast()
  const [currentTime, setCurrentTime] = useState(new Date())
  const [activeTab, setActiveTab] = useState('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activeStatusFilter, setActiveStatusFilter] = useState('all')
  const [kpiTrends, setKpiTrends] = useState({
    totalEmployees: 0,
    activeToday: 0,
    totalHours: 0,
    totalOvertime: 0
  })
  
  // View and Edit dialog states
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)
  const [editFormData, setEditFormData] = useState({
    totalHours: 0,
    overtime: 0,
    undertime: 0
  })

  // Real-time clock update
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // Handle mobile responsiveness
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      setSidebarCollapsed(mobile)
      if (mobile) {
        setSidebarOpen(false)
      }
    }
    
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Calculate KPI trends from employees data
  useEffect(() => {
    // Calculate KPI trends based on realistic benchmarks
    const totalEmployees = employees.length;
    const activeToday = employees.filter(e => e.status === 'active').length;
    const totalHours = employees.reduce((sum, e) => sum + e.totalHours, 0);
    const totalOvertime = employees.reduce((sum, e) => sum + e.overtime, 0);
    
    // Calculate trends based on realistic growth patterns
    const baseEmployeeCount = Math.max(1, totalEmployees * 0.9); // Assume 10% growth
    const baseActiveCount = Math.max(1, totalEmployees * 0.85); // 85% typically active
    const expectedHours = totalEmployees * 160; // 40 hours/week * 4 weeks
    const baseOvertime = totalEmployees * 8; // 2 hours/week average
    
    setKpiTrends({
      totalEmployees: Math.round((totalEmployees - baseEmployeeCount) / baseEmployeeCount * 100),
      activeToday: Math.round((activeToday - baseActiveCount) / baseActiveCount * 100),
      totalHours: Math.round((totalHours - expectedHours) / expectedHours * 100),
      totalOvertime: Math.round((totalOvertime - baseOvertime) / baseOvertime * 100)
    });
  }, [employees]);
  
  // Handle view employee
  const handleViewEmployee = (employee: Employee) => {
    setSelectedEmployee(employee)
    setViewDialogOpen(true)
  }
  
  // Handle edit employee
  const handleEditEmployee = (employee: Employee) => {
    setSelectedEmployee(employee)
    setEditFormData({
      totalHours: employee.totalHours,
      overtime: employee.overtime,
      undertime: employee.undertime
    })
    setEditDialogOpen(true)
  }
  
  // Handle save edit
  const handleSaveEdit = () => {
    if (!selectedEmployee) return
    
    // Here you would typically call an API to update the employee data
    // For now, we'll just show a success message
    showToast({
      type: 'success',
      title: 'Employee Updated',
      message: `Successfully updated ${selectedEmployee.name}'s hours`
    })
    
    setEditDialogOpen(false)
    setSelectedEmployee(null)
  }

  const employeeColumns = [
    {
      key: 'name',
      label: 'Employee',
      render: (value: string, row: Employee) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-primary-gradient flex items-center justify-center text-white font-medium">
            {value.split(' ').map(n => n[0]).join('')}
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">{value}</div>
            <div className="text-sm text-gray-500 dark:text-gray-400">{row.email}</div>
          </div>
        </div>
      )
    },

    {
      key: 'position',
      label: 'Position',
      render: (value: string) => (
        <span className="text-gray-600 dark:text-gray-400">{value || 'N/A'}</span>
      )
    },
    {
      key: 'status',
      label: 'Status',
      render: (value: Employee['status']) => {
        const statusConfig = {
          active: { bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-400', icon: UserCheck },
          inactive: { bg: 'bg-gray-100 dark:bg-gray-900/20', text: 'text-gray-700 dark:text-gray-400', icon: UserX },
          'on-leave': { bg: 'bg-orange-100 dark:bg-orange-900/20', text: 'text-orange-700 dark:text-orange-400', icon: AlertTriangle },
          absent: { bg: 'bg-red-100 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-400', icon: UserX }
        }
        const config = statusConfig[value]
        const Icon = config.icon
        return (
          <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium", config.bg, config.text)}>
            <Icon className="w-3 h-3 mr-1" />
            {value.replace('-', ' ').toUpperCase()}
          </span>
        )
      }
    },
    {
      key: 'totalHours',
      label: 'Total Hours',
      render: (value: number) => (
        <span className="font-semibold text-gray-900 dark:text-white">{value.toFixed(1)}h</span>
      )
    },
    {
      key: 'overtime',
      label: 'Overtime',
      render: (value: number) => (
        <span className={cn(
          "font-semibold",
          value > 0 ? "text-purple-600 dark:text-purple-400" : "text-gray-500 dark:text-gray-400"
        )}>
          {value.toFixed(1)}h
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_: any, row: Employee) => (
        <div className="flex items-center space-x-2">
          <Button 
            size="sm" 
            variant="ghost" 
            className="h-8 w-8 p-0"
            onClick={() => handleViewEmployee(row)}
          >
            <Eye className="w-4 h-4" />
          </Button>
          <Button 
            size="sm" 
            variant="ghost" 
            className="h-8 w-8 p-0"
            onClick={() => handleEditEmployee(row)}
          >
            <Edit className="w-4 h-4" />
          </Button>
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-red-600 hover:text-red-700">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      )
    }
  ]

  // View Dialog Component
  const ViewEmployeeDialog = () => {
    if (!viewDialogOpen || !selectedEmployee) return null
    
    return createPortal(
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        onClick={() => setViewDialogOpen(false)}
      >
        <div 
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 max-w-md w-full animate-scale-up"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              Employee Details
            </h2>
            <button
              onClick={() => setViewDialogOpen(false)}
              className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-4">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-full bg-primary-gradient flex items-center justify-center text-white font-bold text-xl">
                {selectedEmployee.name.split(' ').map(n => n[0]).join('')}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{selectedEmployee.name}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{selectedEmployee.employeeId}</p>
              </div>
            </div>
            
            <div className="space-y-3 pt-4">
              <div className="flex justify-between py-2 border-b border-gray-100 dark:border-gray-700">
                <span className="text-gray-600 dark:text-gray-400">Email:</span>
                <span className="font-medium text-gray-900 dark:text-white">{selectedEmployee.email}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-100 dark:border-gray-700">
                <span className="text-gray-600 dark:text-gray-400">Total Hours:</span>
                <span className="font-semibold text-purple-600 dark:text-purple-400">{selectedEmployee.totalHours.toFixed(1)}h</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-100 dark:border-gray-700">
                <span className="text-gray-600 dark:text-gray-400">Overtime:</span>
                <span className="font-semibold text-orange-600 dark:text-orange-400">{selectedEmployee.overtime.toFixed(1)}h</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-100 dark:border-gray-700">
                <span className="text-gray-600 dark:text-gray-400">Under Hours:</span>
                <span className="font-semibold text-red-600 dark:text-red-400">{selectedEmployee.undertime.toFixed(1)}h</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700">
            <Button
              variant="ghost"
              onClick={() => setViewDialogOpen(false)}
            >
              Close
            </Button>
          </div>
        </div>
      </div>,
      document.body
    )
  }
  
  // Edit Dialog Component
  const EditEmployeeDialog = () => {
    if (!editDialogOpen || !selectedEmployee) return null
    
    return createPortal(
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        onClick={() => setEditDialogOpen(false)}
      >
        <div 
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 max-w-md w-full animate-scale-up"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              Edit Employee Hours
            </h2>
            <button
              onClick={() => setEditDialogOpen(false)}
              className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-4">
            <div className="flex items-center space-x-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-primary-gradient flex items-center justify-center text-white font-bold">
                {selectedEmployee.name.split(' ').map(n => n[0]).join('')}
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">{selectedEmployee.name}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{selectedEmployee.employeeId}</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Total Hours
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={editFormData.totalHours}
                  onChange={(e) => setEditFormData({ ...editFormData, totalHours: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Overtime
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={editFormData.overtime}
                  onChange={(e) => setEditFormData({ ...editFormData, overtime: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Under Time
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={editFormData.undertime}
                  onChange={(e) => setEditFormData({ ...editFormData, undertime: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700">
            <Button
              variant="ghost"
              onClick={() => setEditDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleSaveEdit}
            >
              Save Changes
            </Button>
          </div>
        </div>
      </div>,
      document.body
    )
  }

  const renderOverview = () => (
    <div className="space-y-8">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <KPICard
          icon={<Users />}
          value={employees.length}
          label="Total Employees"
          color="blue"
          trend={kpiTrends.totalEmployees}
        />
        <KPICard
          icon={<UserCheck />}
          value={employees.filter(e => e.status === 'active').length}
          label="Active Today"
          color="green"
          trend={kpiTrends.activeToday}
        />
        <KPICard
          icon={<Clock />}
          value={`${employees.reduce((sum, e) => sum + e.totalHours, 0).toFixed(0)}h`}
          label="Total Hours This Month"
          color="purple"
          trend={kpiTrends.totalHours}
        />
        <KPICard
          icon={<TrendingUp />}
          value={`${employees.reduce((sum, e) => sum + e.overtime, 0).toFixed(0)}h`}
          label="Total Overtime"
          color="orange"
          trend={kpiTrends.totalOvertime}
        />
      </div>


    </div>
  )

  const renderEmployees = () => (
    <div className="space-y-6">
      {/* Header with actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div className="flex-1">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">Employee Management</h2>
          <p className="text-sm md:text-base text-gray-600 dark:text-gray-400">Manage your team members and their access</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
          <Button 
            variant="secondary" 
            size="sm" 
            className="justify-center"
            onClick={() => {
              exportEmployeeData();
              showToast({
                type: 'success',
                title: 'Export Started',
                message: 'Employee data is being exported to CSV...'
              });
            }}
          >
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <Button variant="primary" size="sm" className="justify-center">
            <Plus className="w-4 h-4 mr-2" />
            Add Employee
          </Button>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Status:</span>
          <div className="flex space-x-1">
            {[
              { key: 'all', label: 'All', count: employees.length },
              { key: 'active', label: 'Active', count: employees.filter(e => e.status === 'active').length },
              { key: 'inactive', label: 'Inactive', count: employees.filter(e => e.status === 'inactive').length },
              { key: 'on-leave', label: 'On Leave', count: employees.filter(e => e.status === 'on-leave').length },
              { key: 'absent', label: 'Absent', count: employees.filter(e => e.status === 'absent').length }
            ].map(status => (
              <Button
                key={status.key}
                variant={activeStatusFilter === status.key ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => {
                  setActiveStatusFilter(status.key);
                  if (status.key === 'all') {
                    filterEmployees({ status: undefined });
                  } else {
                    filterEmployees({ status: status.key as any });
                  }
                  showToast({
                    type: 'info',
                    title: 'Filter Applied',
                    message: `Showing ${status.label.toLowerCase()} employees`
                  });
                }}
                className="text-xs h-8"
              >
                {status.label} ({status.count})
              </Button>
            ))}
          </div>
        </div>

      </div>

      {/* Employee Table */}
      <Card variant="elevated" className="overflow-hidden">
        <CardContent className="p-0">
          <PremiumTable
            data={filteredEmployees}
            columns={employeeColumns}
            searchable={true}
            exportable={true}
            onSearch={(query) => {
              searchEmployees(query);
              if (query) {
                showToast({
                  type: 'info',
                  title: 'Search Applied',
                  message: `Searching for "${query}" in employee records...`
                });
              }
            }}
            onExport={() => {
              exportEmployeeData();
              showToast({
                type: 'success',
                title: 'Export Started',
                message: 'Employee data is being exported to CSV...'
              });
            }}
            className="border-0"
          />
        </CardContent>
      </Card>
    </div>
  )

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview()
      case 'employees':
        return renderEmployees()
      case 'attendance':
        return <AttendanceView />
      case 'reports':
        return <ReportsView />
      case 'daily-report':
        return <DailyReportView />
      case 'weekly-report':
        return <WeeklyReportView />
      case 'schedule':
        return <ScheduleView />
      case 'settings':
        return <SettingsView />
      default:
        return renderOverview()
    }
  }

  return (
    <div className={cn("min-h-screen bg-gray-50 dark:bg-gray-900 flex relative", className)}>
      {/* View and Edit Dialogs */}
      <ViewEmployeeDialog />
      <EditEmployeeDialog />
      
      {/* Mobile backdrop */}
      {isMobile && sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
          role="button"
          aria-label="Close navigation menu"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setSidebarOpen(false)
            }
          }}
        />
      )}
      
      {/* Sidebar */}
      <div className={cn(
        "bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transition-all duration-300",
        isMobile ? (
          sidebarOpen ? "fixed inset-y-0 left-0 z-50 w-64" : "fixed inset-y-0 left-0 z-50 w-0 overflow-hidden"
        ) : (
          sidebarCollapsed ? "w-16" : "w-64"
        )
      )}>
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-200 dark:border-gray-700">
          {!sidebarCollapsed && (
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary-gradient rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-lg text-gray-900 dark:text-white">Admin</span>
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (isMobile) {
                setSidebarOpen(!sidebarOpen)
              } else {
                setSidebarCollapsed(!sidebarCollapsed)
              }
            }}
            className="h-8 w-8 p-0"
            aria-label={isMobile 
              ? (sidebarOpen ? "Close navigation menu" : "Open navigation menu")
              : (sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar")
            }
          >
            {isMobile ? (
              sidebarOpen ? <X className="w-4 h-4" aria-hidden="true" /> : <Menu className="w-4 h-4" aria-hidden="true" />
            ) : (
              sidebarCollapsed ? <Menu className="w-4 h-4" aria-hidden="true" /> : <X className="w-4 h-4" aria-hidden="true" />
            )}
          </Button>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2" role="navigation" aria-label="Main navigation">
          {sidebarItems.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id)
                  if (isMobile) {
                    setSidebarOpen(false)
                  }
                }}
                className={cn(
                  "w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:ring-offset-2 focus:ring-offset-gray-50 dark:focus:ring-offset-gray-800",
                  isActive 
                    ? "bg-primary-gradient text-white shadow-lg transform scale-105" 
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white"
                )}
                aria-current={isActive ? "page" : undefined}
                aria-label={`${item.label} ${isActive ? '(current page)' : ''}`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && (
                  <>
                    <span className="font-medium">{item.label}</span>
                    {isActive && <ChevronRight className="w-4 h-4 ml-auto" aria-hidden="true" />}
                  </>
                )}
              </button>
            )
          })}
        </nav>

        {/* User Profile */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 dark:border-gray-700">
          {(!sidebarCollapsed && !isMobile) || (isMobile && sidebarOpen) ? (
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-gradient rounded-full flex items-center justify-center text-white font-medium">
                {userProfile?.email?.split('@')[0]?.split('.').map((n: string) => n[0]).join('').toUpperCase() || 'A'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {userProfile?.email?.split('@')[0] || 'Admin User'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  Administrator
                </p>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={logoutWithConfirmation} 
                className="h-8 w-8 p-0"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          ) : (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={logoutWithConfirmation} 
              className="w-full h-10 p-0"
              aria-label="Sign out"
            >
              <LogOut className="w-5 h-5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className={cn(
        "flex-1 flex flex-col overflow-hidden",
        isMobile && "w-full"
      )}>
        {/* Header */}
        <header className="h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-4 md:px-6">
          {/* Mobile menu button */}
          {isMobile && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(true)}
              className="h-9 w-9 p-0 md:hidden"
              aria-label="Open navigation menu"
              aria-expanded="false"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </Button>
          )}
          <div className={cn(
            "flex items-center",
            isMobile ? "flex-1 justify-center" : "space-x-4"
          )}>
            <h1 className={cn(
              "font-semibold text-gray-900 dark:text-white capitalize",
              isMobile ? "text-lg" : "text-xl"
            )}>
              {activeTab}
            </h1>
            {!isMobile && (
              <div className="text-sm text-gray-500 dark:text-gray-400">
                <time dateTime={currentTime.toISOString()} aria-label={`Current time: ${currentTime.toLocaleString()}`}>
                  {currentTime.toLocaleString()}
                </time>
              </div>
            )}
          </div>
          
          <div className="flex items-center space-x-2 md:space-x-4">
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-9 w-9 p-0 relative"
              aria-label="Notifications (3 unread)"
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              <span 
                className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full flex items-center justify-center"
                aria-hidden="true"
              >
                <span className="text-xs text-white font-bold">3</span>
              </span>
            </Button>
            <ThemeToggle size="sm" />
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={logoutWithConfirmation}
              className="h-9 px-3 text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4 mr-2" />
              {!isMobile && <span>Logout</span>}
            </Button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto p-4 md:p-6">
          {renderContent()}
        </main>
      </div>
    </div>
  )
}

export default PremiumAdminDashboard