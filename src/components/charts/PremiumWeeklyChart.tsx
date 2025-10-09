import React from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { BarChart3 } from 'lucide-react'
import { cn } from '../../lib/utils'

interface WeeklyChartData {
  day: string;
  regular: number;
  overtime: number;
  nightDiff: number;
  total: number;
}

interface CustomTooltipProps {
  active?: boolean
  payload?: any[]
  label?: string
}

const CustomTooltip: React.FC<CustomTooltipProps> = React.memo(({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 shadow-premium backdrop-blur-sm">
        <h4 className="font-semibold text-gray-900 dark:text-white mb-2">{label}</h4>
        <div className="space-y-2">
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center justify-between space-x-4">
              <div className="flex items-center space-x-2">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 capitalize">
                  {entry.dataKey.replace(/([A-Z])/g, ' $1').trim()}
                </span>
              </div>
              <span className="font-bold text-gray-900 dark:text-white">
                {entry.value.toFixed(1)}h
              </span>
            </div>
          ))}
        </div>
        <div className="border-t border-gray-200 dark:border-gray-700 mt-2 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Total</span>
            <span className="font-bold text-lg text-purple-600">
              {payload[0]?.payload?.total?.toFixed(1)}h
            </span>
          </div>
        </div>
      </div>
    )
  }
  return null
})

interface PremiumWeeklyChartProps {
  className?: string
  height?: number
  isDarkMode?: boolean
  data?: WeeklyChartData[]
  loading?: boolean
}

export const PremiumWeeklyChart: React.FC<PremiumWeeklyChartProps> = React.memo(({ 
  className, 
  height = 300,
  isDarkMode = false,
  data = [],
  loading = false
}) => {
  // Show empty chart structure with placeholder data if no real data
  const displayData = data.length > 0 ? data : [
    { day: 'Mon', regular: 0, overtime: 0, nightDiff: 0, total: 0 },
    { day: 'Tue', regular: 0, overtime: 0, nightDiff: 0, total: 0 },
    { day: 'Wed', regular: 0, overtime: 0, nightDiff: 0, total: 0 },
    { day: 'Thu', regular: 0, overtime: 0, nightDiff: 0, total: 0 },
    { day: 'Fri', regular: 0, overtime: 0, nightDiff: 0, total: 0 },
    { day: 'Sat', regular: 0, overtime: 0, nightDiff: 0, total: 0 },
    { day: 'Sun', regular: 0, overtime: 0, nightDiff: 0, total: 0 },
  ];

  return (
    <Card hover="lift" className={cn("overflow-hidden", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center text-xl">
          <BarChart3 className="w-6 h-6 mr-3 text-purple-600" />
          Weekly Hours Breakdown
        </CardTitle>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Daily work hours categorized by type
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
                <BarChart
                  data={displayData}
                  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  barCategoryGap="20%"
                >
                <CartesianGrid 
                  strokeDasharray="3 3" 
                  stroke={isDarkMode ? '#374151' : '#E5E7EB'}
                  opacity={0.7}
                />
                <XAxis 
                  dataKey="day"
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
                  domain={[0, 12]}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend 
                  wrapperStyle={{
                    paddingTop: '20px',
                    fontSize: '12px',
                    fontWeight: 500
                  }}
                />
                <Bar 
                  dataKey="regular" 
                  name="Regular Hours"
                  fill="#3B82F6" 
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                />
                <Bar 
                  dataKey="overtime" 
                  name="Overtime"
                  fill="#8B5CF6" 
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                />
                <Bar 
                  dataKey="nightDiff" 
                  name="Night Differential"
                  fill="#6366F1" 
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Show "No data" message overlay if empty */}
            {data.length === 0 && !loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm" style={{ top: '80px', height: height }}>
                <div className="text-center">
                  <BarChart3 className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p className="text-gray-500 dark:text-gray-400 font-medium">No data available yet</p>
                  <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Start punching in to see your weekly breakdown</p>
                </div>
              </div>
            )}
          </>
        )}

        {/* Summary stats - only show when there's real data */}
        {!loading && data.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {data.reduce((sum, day) => sum + day.regular, 0).toFixed(1)}h
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">Regular</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {data.reduce((sum, day) => sum + day.overtime, 0).toFixed(1)}h
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">Overtime</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-indigo-600">
                {data.reduce((sum, day) => sum + day.nightDiff, 0).toFixed(1)}h
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">Night Diff</div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
})