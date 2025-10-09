import React, { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { useData } from '../../contexts/DataContext'
import { useToast } from '../ui/toast'
import { getWeeklyChartData, getMonthlyChartData } from '../../utils/firestoreHelpers'
import { Card, CardContent, CardHeader, CardTitle, KPICard } from '../ui/card'
import { Button } from '../ui/button'
import { ThemeToggle } from '../ui/theme-toggle'
import { PremiumTable } from '../ui/table'
import { PremiumWeeklyChart } from '../charts/PremiumWeeklyChart'
import { PremiumMonthlyChart } from '../charts/PremiumMonthlyChart'
import { 
  Clock, 
  Calendar, 
  LogIn, 
  LogOut, 
  Bell, 
  Award,
  TrendingUp,
  Moon,
  AlertTriangle,
  Timer
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { performanceMonitor } from '../../utils/performance'

// Types for our data
interface WeeklyData {
  day: string
  date: string
  regular: number
  overtime: number
  nightDiff: number
  total: number
  late: number
  undertime: number
}

interface MonthlyData {
  month: string
  hours: number
  target: number
  efficiency: number
}

export const PremiumEmployeeDashboard: React.FC = () => {
  const { userProfile, logoutWithConfirmation } = useAuth()
  const { 
    isPunchedIn, 
    todaysPunches, 
    todaysKPI, 
    currentHoursWorked, 
    punchIn, 
    punchOut,
    exportPunchRecords 
  } = useData()
  const { showToast } = useToast()
  const [currentTime, setCurrentTime] = useState(new Date())
  const [loading, setLoading] = useState(false)
  const [weeklyData, setWeeklyData] = useState<WeeklyData[]>([])
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([])
  const [chartLoading, setChartLoading] = useState(true)

  // Performance monitoring
  useEffect(() => {
    performanceMonitor.startMeasure('employee-dashboard-mount')
    return () => {
      performanceMonitor.endMeasure('employee-dashboard-mount')
    }
  }, [])

  // Real-time clock update
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  // Load chart data
  useEffect(() => {
    const loadChartData = async () => {
      if (!userProfile?.uid) {
        console.log('No userProfile.uid available yet')
        setChartLoading(false)
        return
      }
      
      console.log('Loading chart data for user:', userProfile.uid)
      
      try {
        setChartLoading(true)
        const [weekly, monthly] = await Promise.all([
          getWeeklyChartData(userProfile.uid),
          getMonthlyChartData(userProfile.uid)
        ])
        
        console.log('Weekly data loaded:', weekly)
        console.log('Monthly data loaded:', monthly)
        
        setWeeklyData(weekly)
        setMonthlyData(monthly)
      } catch (err) {
        console.error('Error loading chart data:', err)
        setWeeklyData([])
        setMonthlyData([])
      } finally {
        console.log('Chart loading complete')
        setChartLoading(false)
      }
    }

    loadChartData()
  }, [userProfile?.uid])



  const tableColumns = [
    {
      key: 'date',
      label: 'Date',
      render: (value: string) => (
        <span className="font-medium text-gray-900 dark:text-white">{value}</span>
      )
    },
    {
      key: 'regular',
      label: 'Regular',
      render: (value: number) => (
        <span className="font-bold text-lg text-gray-700 dark:text-gray-300">
          {value.toFixed(1)}h
        </span>
      )
    },
    {
      key: 'overtime',
      label: 'Overtime',
      render: (value: number) => (
        <span className={cn(
          "font-bold text-lg",
          value > 0 ? "text-purple-600" : "text-gray-700 dark:text-gray-300"
        )}>
          {value.toFixed(1)}h
        </span>
      )
    },
    {
      key: 'nightDiff',
      label: 'Night Diff',
      render: (value: number) => (
        <span className={cn(
          "font-bold text-lg",
          value > 0 ? "text-indigo-600" : "text-gray-700 dark:text-gray-300"
        )}>
          {value.toFixed(1)}h
        </span>
      )
    },
    {
      key: 'late',
      label: 'Late',
      render: (value: number) => (
        <span className={cn(
          "font-bold text-lg",
          value > 0 ? "text-orange-600" : "text-gray-700 dark:text-gray-300"
        )}>
          {value}m
        </span>
      )
    },
    {
      key: 'undertime',
      label: 'Undertime',
      render: (value: number) => (
        <span className={cn(
          "font-bold text-lg",
          value > 0 ? "text-red-600" : "text-gray-700 dark:text-gray-300"
        )}>
          {value}m
        </span>
      )
    }
  ]

  const handlePunch = async (type: 'in' | 'out') => {
    setLoading(true)
    try {
      if (type === 'in') {
        await punchIn()
        showToast({
          type: 'success',
          title: 'Punched In Successfully',
          message: `Welcome! Your shift started at ${formatTime(new Date())}`
        })
      } else {
        await punchOut()
        showToast({
          type: 'success',
          title: 'Punched Out Successfully',
          message: `Shift ended at ${formatTime(new Date())}. Have a great day!`
        })
      }
    } catch (error) {
      console.error('Error punching:', error)
      showToast({
        type: 'error',
        title: 'Punch Failed',
        message: 'Unable to record punch. Please try again or contact support.'
      })
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour12: true,
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  return (
    <div className="min-h-screen bg-dashboard-light dark:bg-gray-900">
      {/* Premium Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-b border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Logo and branding */}
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-primary-gradient rounded-xl shadow-lg flex items-center justify-center">
                <Clock className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">Mini HCM</h1>
                <p className="text-xs text-gray-600 dark:text-gray-400">Time Tracking System</p>
              </div>
            </div>

            {/* Right side controls */}
            <div className="flex items-center space-x-4">
              {/* Notifications */}
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="w-5 h-5" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              </Button>

              {/* Theme toggle */}
              <ThemeToggle />

              {/* User profile */}
              <div className="flex items-center space-x-3 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-purple-200 dark:border-purple-700 rounded-xl px-4 py-2">
                <div className="w-10 h-10 bg-primary-gradient rounded-full flex items-center justify-center text-white font-semibold text-sm">
                  {userProfile?.fullName?.charAt(0) || 'U'}
                </div>
                <div className="text-left">
                  <div className="text-sm font-semibold text-gray-900 dark:text-white">
                    {userProfile?.fullName?.split(' ')[0] || 'User'}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    {userProfile?.role || 'employee'}
                  </div>
                </div>
              </div>

              {/* Logout */}
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={logoutWithConfirmation}
                className="h-9 px-3 text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20"
                aria-label="Logout"
              >
                <LogOut className="w-4 h-4 mr-2" />
                <span>Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Welcome Section */}
        <div className="animate-fade-in">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white flex items-center">
                Welcome back, {userProfile?.fullName?.split(' ')[0] || 'User'}!
                <span className="ml-3 text-3xl animate-bounce-gentle">👋</span>
              </h1>
              <div className="flex items-center mt-3 text-lg text-gray-600 dark:text-gray-400 space-x-6">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-5 h-5" />
                  <span>{formatDate(currentTime)}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Clock className="w-5 h-5" />
                  <span className="font-mono text-xl font-semibold text-gray-900 dark:text-white">
                    {formatTime(currentTime)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Punch Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-slide-up">
          {/* Punch In Button */}
          <Card
            variant="gradient"
            hover="scale"
            className="bg-green-gradient cursor-pointer overflow-hidden relative group"
            onClick={() => !isPunchedIn && !loading && handlePunch('in')}
          >
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <CardContent className="p-10 text-center text-white relative z-10">
              <LogIn className="w-16 h-16 mx-auto mb-4 drop-shadow-lg" />
              <h2 className="text-3xl font-bold mb-2 drop-shadow">Punch In</h2>
              <p className="text-green-100 opacity-90">Start your shift</p>
              {loading && (
                <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                  <div className="w-8 h-8 border-3 border-white border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Punch Out Button */}
          <Card
            variant="gradient"
            hover="scale"
            className="bg-red-gradient cursor-pointer overflow-hidden relative group"
            onClick={() => isPunchedIn && !loading && handlePunch('out')}
          >
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <CardContent className="p-10 text-center text-white relative z-10">
              <LogOut className="w-16 h-16 mx-auto mb-4 drop-shadow-lg" />
              <h2 className="text-3xl font-bold mb-2 drop-shadow">Punch Out</h2>
              <p className="text-red-100 opacity-90">End your shift</p>
              {loading && (
                <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                  <div className="w-8 h-8 border-3 border-white border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Status and Today's Punches */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-slide-up">
          {/* Status Card */}
          <Card hover="lift">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={cn(
                    "w-4 h-4 rounded-full transition-all duration-300",
                    isPunchedIn 
                      ? "bg-green-500 shadow-green-glow animate-pulse-green" 
                      : "bg-gray-400"
                  )} />
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {isPunchedIn ? 'Currently Punched In' : 'Not Punched In'}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {isPunchedIn 
                        ? `Working for ${Math.floor(currentHoursWorked)}h ${Math.floor((currentHoursWorked % 1) * 60)}m` 
                        : 'Ready to start'
                      }
                    </p>
                  </div>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/50 border-2 border-blue-300 dark:border-blue-700 rounded-xl px-5 py-3 shadow-sm">
                  <p className="text-sm font-semibold text-blue-900 dark:text-blue-100">
                    Shift: 09:00 AM - 06:00 PM
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Today's Punches */}
          <Card hover="lift">
            <CardHeader>
              <CardTitle size="lg">Today's Punches</CardTitle>
            </CardHeader>
            <CardContent>
              {todaysPunches.length === 0 ? (
                <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                  <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No punches recorded yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {todaysPunches.map((record) => (
                    <div
                      key={record.id}
                      className="flex items-center justify-between p-3 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-xl border border-purple-200 dark:border-purple-700"
                    >
                      <div className="flex items-center space-x-3">
                        {record.type === 'in' ? (
                          <LogIn className="w-5 h-5 text-green-600" />
                        ) : (
                          <LogOut className="w-5 h-5 text-red-600" />
                        )}
                        <span className="font-semibold text-gray-900 dark:text-white">
                          Punch {record.type === 'in' ? 'In' : 'Out'}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-gray-900 dark:text-white">
                        {formatTime(record.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Performance Summary KPIs */}
        <div className="animate-slide-up">
          <div className="flex items-center mb-6">
            <Award className="w-7 h-7 text-purple-600 mr-3" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Today's Performance Summary
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-5">
            <KPICard
              icon={<Clock className="w-10 h-10" />}
              value={`${todaysKPI.regularHours}h`}
              label="Regular Hours"
              color="blue"
              trend={5}
            />
            <KPICard
              icon={<TrendingUp className="w-10 h-10" />}
              value={`${todaysKPI.overtime}h`}
              label="Overtime"
              color="purple"
              trend={todaysKPI.overtime > 0 ? 12 : 0}
            />
            <KPICard
              icon={<Moon className="w-10 h-10" />}
              value={`${todaysKPI.nightDiff}h`}
              label="Night Diff"
              color="indigo"
            />
            <KPICard
              icon={<AlertTriangle className="w-10 h-10" />}
              value={`${todaysKPI.late}m`}
              label="Late"
              color="orange"
              trend={todaysKPI.late > 0 ? -3 : 0}
            />
            <KPICard
              icon={<Timer className="w-10 h-10" />}
              value={`${todaysKPI.undertime}m`}
              label="Undertime"
              color="green"
            />
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-slide-up">
          <PremiumWeeklyChart data={weeklyData} loading={chartLoading} />
          <PremiumMonthlyChart data={monthlyData} loading={chartLoading} />
        </div>

        {/* Weekly History Table */}
        <div className="animate-slide-up">
          <Card hover="lift">
            <CardHeader>
              <CardTitle size="lg">Weekly Attendance History</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <PremiumTable
                data={weeklyData}
                columns={tableColumns}
                searchable={false}
                exportable={true}
                loading={chartLoading}
                emptyMessage="No attendance data available yet. Start punching in to see your weekly history."
                onExport={() => {
                  exportPunchRecords();
                  showToast({
                    type: 'success',
                    title: 'Export Started',
                    message: 'Your weekly attendance data is being exported to CSV...'
                  });
                }}
                className="border-0"
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}