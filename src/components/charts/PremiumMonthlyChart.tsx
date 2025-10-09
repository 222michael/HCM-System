import React from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Activity, TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '../../lib/utils'

interface MonthlyChartData {
  month: string;
  hours: number;
  target: number;
  efficiency: number;
}

interface CustomTooltipProps {
  active?: boolean
  payload?: any[]
  label?: string
}

const CustomTooltip: React.FC<CustomTooltipProps> = React.memo(({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 shadow-premium backdrop-blur-sm">
        <h4 className="font-semibold text-gray-900 dark:text-white mb-3">{label} 2024</h4>
        <div className="space-y-2">
          <div className="flex items-center justify-between space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-purple-500" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Actual Hours
              </span>
            </div>
            <span className="font-bold text-gray-900 dark:text-white">
              {data.hours}h
            </span>
          </div>
          <div className="flex items-center justify-between space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-gray-400" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Target Hours
              </span>
            </div>
            <span className="font-bold text-gray-900 dark:text-white">
              {data.target}h
            </span>
          </div>
          <div className="border-t border-gray-200 dark:border-gray-700 pt-2 mt-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Efficiency
              </span>
              <div className="flex items-center space-x-1">
                {data.efficiency >= 100 ? (
                  <TrendingUp className="w-4 h-4 text-green-500" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-red-500" />
                )}
                <span className={cn(
                  "font-bold",
                  data.efficiency >= 100 ? "text-green-600" : "text-red-600"
                )}>
                  {data.efficiency}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }
  return null
})

interface PremiumMonthlyChartProps {
  className?: string
  height?: number
  isDarkMode?: boolean
  data?: MonthlyChartData[]
  loading?: boolean
}

export const PremiumMonthlyChart: React.FC<PremiumMonthlyChartProps> = React.memo(({ 
  className, 
  height = 300,
  isDarkMode = false,
  data = [],
  loading = false
}) => {
  // Show empty chart structure with placeholder data if no real data
  const displayData = data.length > 0 ? data : [
    { month: 'Jan', hours: 0, target: 160, efficiency: 0 },
    { month: 'Feb', hours: 0, target: 160, efficiency: 0 },
    { month: 'Mar', hours: 0, target: 160, efficiency: 0 },
    { month: 'Apr', hours: 0, target: 160, efficiency: 0 },
    { month: 'May', hours: 0, target: 160, efficiency: 0 },
    { month: 'Jun', hours: 0, target: 160, efficiency: 0 },
  ];

  const currentMonth = data.length > 0 ? data[data.length - 1] : null;
  const previousMonth = data.length > 1 ? data[data.length - 2] : null;
  const trend = currentMonth && previousMonth 
    ? ((currentMonth.hours - previousMonth.hours) / previousMonth.hours) * 100 
    : 0;

  return (
    <Card hover="lift" className={cn("overflow-hidden", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center text-xl">
          <Activity className="w-6 h-6 mr-3 text-purple-600" />
          Monthly Performance Trend
        </CardTitle>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Monthly hours worked over time
        </p>
      </CardHeader>
      <CardContent className="pt-2">
        {loading ? (
          <div className="flex items-center justify-center" style={{ height }}>
            <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <>
            <div style={{ height }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={displayData}
                  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                >
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.1}/>
                  </linearGradient>
                  <linearGradient id="colorTarget" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6B7280" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6B7280" stopOpacity={0.05}/>
                  </linearGradient>
                </defs>
                <CartesianGrid 
                  strokeDasharray="3 3" 
                  stroke={isDarkMode ? '#374151' : '#E5E7EB'}
                  opacity={0.7}
                />
                <XAxis 
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ 
                    fontSize: 12, 
                    fill: isDarkMode ? '#9CA3AF' : '#6B7280',
                    fontWeight: 500
                  }}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ 
                    fontSize: 12, 
                    fill: isDarkMode ? '#9CA3AF' : '#6B7280',
                    fontWeight: 500
                  }}
                  domain={[0, 200]}
                />
                <Tooltip content={<CustomTooltip />} />
                
                {/* Target line (background) */}
                <Area 
                  type="monotone" 
                  dataKey="target" 
                  stroke="none"
                  fill="url(#colorTarget)"
                  strokeWidth={0}
                />
                
                {/* Actual hours area */}
                <Area 
                  type="monotone" 
                  dataKey="hours" 
                  stroke="#8B5CF6" 
                  strokeWidth={3}
                  fill="url(#colorHours)"
                  dot={{ 
                    fill: '#8B5CF6', 
                    strokeWidth: 3, 
                    stroke: '#FFFFFF',
                    r: 6 
                  }}
                  activeDot={{ 
                    r: 8, 
                    stroke: '#8B5CF6', 
                    strokeWidth: 3,
                    fill: '#FFFFFF'
                  }}
                />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Show "No data" message overlay if empty */}
            {data.length === 0 && !loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm" style={{ top: '80px', height: height }}>
                <div className="text-center">
                  <Activity className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p className="text-gray-500 dark:text-gray-400 font-medium">No data available yet</p>
                  <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Start punching in to see your monthly trend</p>
                </div>
              </div>
            )}
          </>
        )}

        {/* Performance metrics - only show when there's real data */}
        {!loading && data.length > 0 && currentMonth && (
          <>
            <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {currentMonth.hours}h
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                  This Month
                </div>
              </div>
              <div className="text-center">
                <div className={cn(
                  "text-2xl font-bold flex items-center justify-center space-x-1",
                  trend >= 0 ? "text-green-600" : "text-red-600"
                )}>
                  {trend >= 0 ? (
                    <TrendingUp className="w-5 h-5" />
                  ) : (
                    <TrendingDown className="w-5 h-5" />
                  )}
                  <span>{Math.abs(trend).toFixed(1)}%</span>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                  vs Last Month
                </div>
              </div>
              <div className="text-center">
                <div className={cn(
                  "text-2xl font-bold",
                  currentMonth.efficiency >= 100 ? "text-green-600" : "text-orange-600"
                )}>
                  {currentMonth.efficiency}%
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                  Efficiency
                </div>
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
                <span>Monthly Target Progress</span>
                <span>{currentMonth.hours}/{currentMonth.target}h</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div 
                  className={cn(
                    "h-2 rounded-full transition-all duration-1000 ease-out",
                    currentMonth.efficiency >= 100 
                      ? "bg-gradient-to-r from-green-400 to-green-600" 
                      : "bg-gradient-to-r from-purple-400 to-purple-600"
                  )}
                  style={{ width: `${Math.min(currentMonth.efficiency, 100)}%` }}
                />
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
})