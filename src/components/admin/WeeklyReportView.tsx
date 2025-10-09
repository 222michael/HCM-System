import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { PremiumTable } from '../ui/table';
import { useToast } from '../ui/toast';
import { 
 
  Download, 
  Clock,
  Users,
  TrendingUp,

  CheckCircle,


  RefreshCw,
  FileText,
  BarChart3
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { 
  getAllEmployees,
  getWeeklyHistory,

  formatDate
  // FirestoreUser
} from '../../utils/firestoreHelpers';
import { exportToCSV } from '../../utils/csvExport';

interface WeeklyEmployeeData {
  employeeId: string;
  employeeName: string;
  email: string;
  totalHours: number;
  regularHours: number;
  overtimeHours: number;
  nightDiffHours: number;
  totalLateMinutes: number;
  totalUndertimeMinutes: number;
  daysPresent: number;
  daysAbsent: number;
  avgHoursPerDay: number;
  attendanceRate: number;
  dailyBreakdown: { [date: string]: {
    punchIn?: Date;
    punchOut?: Date;
    hours: number;
    status: 'present' | 'absent' | 'late' | 'partial';
  }};
}

interface WeeklyStats {
  totalEmployees: number;
  avgAttendanceRate: number;
  totalHours: number;
  totalOvertime: number;
  avgHoursPerEmployee: number;
  mostProductiveDay: string;
  leastProductiveDay: string;
}

export const WeeklyReportView: React.FC = () => {
  const [selectedWeek, setSelectedWeek] = useState(() => {
    // Get Monday of current week
    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - today.getDay() + 1);
    return monday.toISOString().split('T')[0];
  });
  const [loading, setLoading] = useState(false);
  const [weeklyData, setWeeklyData] = useState<WeeklyEmployeeData[]>([]);
  // const [employees, setEmployees] = useState<FirestoreUser[]>([]);
  const { showToast } = useToast();

  // Calculate week end date
  const weekEndDate = useMemo(() => {
    const startDate = new Date(selectedWeek);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);
    return endDate.toISOString().split('T')[0];
  }, [selectedWeek]);

  // Generate dates for the week
  const weekDates = useMemo(() => {
    const dates = [];
    const startDate = new Date(selectedWeek);
    for (let i = 0; i < 7; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      dates.push(date.toISOString().split('T')[0]);
    }
    return dates;
  }, [selectedWeek]);

  // Load data when component mounts or week changes
  useEffect(() => {
    loadWeeklyReport();
  }, [selectedWeek]); // loadWeeklyReport is stable

  const loadWeeklyReport = async () => {
    setLoading(true);
    try {
      // Load all employees
      const allEmployees = await getAllEmployees();
      // setEmployees(allEmployees);

      // Process weekly data for each employee
      const processedData: WeeklyEmployeeData[] = await Promise.all(
        allEmployees.map(async (employee) => {
          try {
            // Get weekly attendance history for this employee
            const weeklyHistory = await getWeeklyHistory(employee.userId);
            
            // Filter for selected week
            const weekHistory = weeklyHistory.filter(record => {
              const recordDate = record.date;
              return weekDates.includes(recordDate);
            });

            // Calculate totals
            const totalHours = weekHistory.reduce((sum, record) => sum + (record.totalHours || 0), 0);
            const regularHours = weekHistory.reduce((sum, record) => sum + (record.regularHours || 0), 0);
            const overtimeHours = weekHistory.reduce((sum, record) => sum + (record.overtimeHours || 0), 0);
            const nightDiffHours = weekHistory.reduce((sum, record) => sum + (record.nightDiffHours || 0), 0);
            const totalLateMinutes = weekHistory.reduce((sum, record) => sum + (record.lateMinutes || 0), 0);
            const totalUndertimeMinutes = weekHistory.reduce((sum, record) => sum + (record.undertimeMinutes || 0), 0);
            
            const daysPresent = weekHistory.filter(record => 
              record.status === 'punched-in' || record.status === 'punched-out'
            ).length;
            const daysAbsent = 7 - daysPresent;
            const avgHoursPerDay = daysPresent > 0 ? totalHours / daysPresent : 0;
            const attendanceRate = (daysPresent / 7) * 100;

            // Create daily breakdown
            const dailyBreakdown: WeeklyEmployeeData['dailyBreakdown'] = {};
            weekDates.forEach(date => {
              const dayRecord = weekHistory.find(record => record.date === date);
              if (dayRecord) {
                dailyBreakdown[date] = {
                  punchIn: dayRecord.punchIn instanceof Date ? dayRecord.punchIn : dayRecord.punchIn?.toDate(),
                  punchOut: dayRecord.punchOut instanceof Date ? dayRecord.punchOut : dayRecord.punchOut?.toDate(),
                  hours: dayRecord.totalHours || 0,
                  status: dayRecord.status === 'punched-in' || dayRecord.status === 'punched-out' ? 'present' : 'absent'
                };
              } else {
                dailyBreakdown[date] = {
                  hours: 0,
                  status: 'absent'
                };
              }
            });

            return {
              employeeId: employee.employeeId,
              employeeName: `${employee.firstName} ${employee.lastName}`,
              email: employee.email,
              totalHours,
              regularHours,
              overtimeHours,
              nightDiffHours,
              totalLateMinutes,
              totalUndertimeMinutes,
              daysPresent,
              daysAbsent,
              avgHoursPerDay,
              attendanceRate,
              dailyBreakdown
            };
          } catch (error) {
            console.error(`Error processing employee ${employee.employeeId}:`, error);
            // Return empty data for this employee
            return {
              employeeId: employee.employeeId,
              employeeName: `${employee.firstName} ${employee.lastName}`,
              email: employee.email,
              totalHours: 0,
              regularHours: 0,
              overtimeHours: 0,
              nightDiffHours: 0,
              totalLateMinutes: 0,
              totalUndertimeMinutes: 0,
              daysPresent: 0,
              daysAbsent: 7,
              avgHoursPerDay: 0,
              attendanceRate: 0,
              dailyBreakdown: weekDates.reduce((acc, date) => ({
                ...acc,
                [date]: { hours: 0, status: 'absent' as const }
              }), {})
            };
          }
        })
      );

      setWeeklyData(processedData);
    } catch (error) {
      console.error('Error loading weekly report:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to load weekly report data'
      });
    } finally {
      setLoading(false);
    }
  };

  const weeklyStats: WeeklyStats = useMemo(() => {
    const totalEmployees = weeklyData.length;
    const avgAttendanceRate = totalEmployees > 0 
      ? weeklyData.reduce((sum, emp) => sum + emp.attendanceRate, 0) / totalEmployees 
      : 0;
    const totalHours = weeklyData.reduce((sum, emp) => sum + emp.totalHours, 0);
    const totalOvertime = weeklyData.reduce((sum, emp) => sum + emp.overtimeHours, 0);
    const avgHoursPerEmployee = totalEmployees > 0 ? totalHours / totalEmployees : 0;

    // Calculate most and least productive days
    const dailyTotals = weekDates.map(date => {
      const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'long' });
      const totalHoursForDay = weeklyData.reduce((sum, emp) => 
        sum + (emp.dailyBreakdown[date]?.hours || 0), 0
      );
      return { date, dayName, hours: totalHoursForDay };
    });

    const mostProductiveDay = dailyTotals.reduce((max, day) => 
      day.hours > max.hours ? day : max, dailyTotals[0]
    ).dayName;

    const leastProductiveDay = dailyTotals.reduce((min, day) => 
      day.hours < min.hours ? day : min, dailyTotals[0]
    ).dayName;

    return {
      totalEmployees,
      avgAttendanceRate,
      totalHours,
      totalOvertime,
      avgHoursPerEmployee,
      mostProductiveDay,
      leastProductiveDay
    };
  }, [weeklyData, weekDates]);

  const columns = [
    {
      key: 'employeeName',
      label: 'Employee',
      render: (value: string, row: WeeklyEmployeeData) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-primary-gradient flex items-center justify-center text-white font-medium text-sm">
            {value.split(' ').map(n => n[0]).join('')}
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">{value}</div>
            <div className="text-sm text-gray-500 dark:text-gray-400">{row.employeeId}</div>
          </div>
        </div>
      )
    },
    {
      key: 'attendanceRate',
      label: 'Attendance',
      render: (value: number) => (
        <div className="flex items-center">
          <div className="flex-1">
            <div className={cn(
              "text-sm font-semibold",
              value >= 80 ? "text-green-600 dark:text-green-400" :
              value >= 60 ? "text-yellow-600 dark:text-yellow-400" :
              "text-red-600 dark:text-red-400"
            )}>
              {value.toFixed(1)}%
            </div>
            <div className="w-16 bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-1">
              <div 
                className={cn(
                  "h-2 rounded-full transition-all duration-300",
                  value >= 80 ? "bg-green-500" :
                  value >= 60 ? "bg-yellow-500" :
                  "bg-red-500"
                )}
                style={{ width: `${Math.min(value, 100)}%` }}
              />
            </div>
          </div>
        </div>
      )
    },
    {
      key: 'daysPresent',
      label: 'Days Present',
      render: (value: number, row: WeeklyEmployeeData) => (
        <div className="text-center">
          <span className="text-lg font-bold text-gray-900 dark:text-white">{value}</span>
          <span className="text-sm text-gray-500 dark:text-gray-400"> / 7</span>
        </div>
      )
    },
    {
      key: 'totalHours',
      label: 'Total Hours',
      render: (value: number) => (
        <span className="font-semibold text-gray-900 dark:text-white">{value.toFixed(1)}h</span>
      )
    },
    {
      key: 'avgHoursPerDay',
      label: 'Avg Hours/Day',
      render: (value: number) => (
        <span className="text-gray-700 dark:text-gray-300">{value.toFixed(1)}h</span>
      )
    },
    {
      key: 'overtimeHours',
      label: 'Overtime',
      render: (value: number) => (
        <span className={cn(
          "font-semibold",
          value > 0 ? "text-orange-600 dark:text-orange-400" : "text-gray-500 dark:text-gray-400"
        )}>
          {value.toFixed(1)}h
        </span>
      )
    },
    {
      key: 'totalLateMinutes',
      label: 'Late (min)',
      render: (value: number) => (
        <span className={cn(
          "font-medium",
          value > 0 ? "text-red-600 dark:text-red-400" : "text-gray-500 dark:text-gray-400"
        )}>
          {value}
        </span>
      )
    }
  ];

  const handleExport = () => {
    const csvData = weeklyData.map(record => ({
      'Employee ID': record.employeeId,
      'Employee Name': record.employeeName,
      'Email': record.email,
      'Week Starting': selectedWeek,
      'Days Present': record.daysPresent,
      'Days Absent': record.daysAbsent,
      'Attendance Rate': `${record.attendanceRate.toFixed(1)}%`,
      'Total Hours': record.totalHours.toFixed(2),
      'Regular Hours': record.regularHours.toFixed(2),
      'Overtime Hours': record.overtimeHours.toFixed(2),
      'Night Diff Hours': record.nightDiffHours.toFixed(2),
      'Average Hours Per Day': record.avgHoursPerDay.toFixed(2),
      'Total Late Minutes': record.totalLateMinutes,
      'Total Undertime Minutes': record.totalUndertimeMinutes,
      ...weekDates.reduce((acc, date, index) => {
        const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'short' });
        const dayData = record.dailyBreakdown[date] || { hours: 0, status: 'absent' };
        return {
          ...acc,
          [`${dayName} Hours`]: dayData.hours.toFixed(2),
          [`${dayName} Status`]: dayData.status.toUpperCase()
        };
      }, {})
    }));

    exportToCSV(csvData, { 
      filename: `weekly-report-${selectedWeek}.csv`
    });

    showToast({
      type: 'success',
      title: 'Export Started',
      message: 'Weekly report is being exported to CSV...'
    });
  };

  const handleRefresh = () => {
    loadWeeklyReport();
    showToast({
      type: 'info',
      title: 'Refreshing',
      message: 'Weekly report data is being refreshed...'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
            <BarChart3 className="w-6 h-6 mr-3" />
            Weekly Report
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Week of {formatDate(selectedWeek)} - {formatDate(weekEndDate)}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Input
            type="date"
            value={selectedWeek}
            onChange={(e) => setSelectedWeek(e.target.value)}
            className="w-auto"
          />
          <Button variant="outline" onClick={handleRefresh} disabled={loading}>
            <RefreshCw className={cn("w-4 h-4 mr-2", loading && "animate-spin")} />
            Refresh
          </Button>
          <Button variant="primary" onClick={handleExport}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card hover="lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Employees</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{weeklyStats.totalEmployees}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{weeklyStats.avgAttendanceRate.toFixed(1)}% avg attendance</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover="lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Hours</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{weeklyStats.totalHours.toFixed(1)}h</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Avg: {weeklyStats.avgHoursPerEmployee.toFixed(1)}h per employee</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-purple-100 dark:bg-purple-900/20 flex items-center justify-center">
                <Clock className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover="lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Overtime</p>
                <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{weeklyStats.totalOvertime.toFixed(1)}h</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Most productive: {weeklyStats.mostProductiveDay}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-orange-100 dark:bg-orange-900/20 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover="lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Productivity</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {weeklyStats.avgHoursPerEmployee > 0 ? '📈' : '📉'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Least productive: {weeklyStats.leastProductiveDay}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Weekly Summary Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <FileText className="w-5 h-5 mr-2" />
            Weekly Employee Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <PremiumTable
            data={weeklyData}
            columns={columns}
            searchable={true}
            exportable={false}
            loading={loading}
            emptyMessage="No weekly attendance data found for the selected week"
            className="border-0"
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default WeeklyReportView;