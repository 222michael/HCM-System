import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { PremiumTable } from '../ui/table';
import { useToast } from '../ui/toast';
import { 
  Calendar, 
  Download, 
  Clock,
  Users,
  TrendingUp,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  FileText,
  Edit,
  Eye,
  Trash2
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { 
  getTodaysAttendanceForAllEmployees,
  getAllEmployees,
  getTodayDate,
  formatDate,
  FirestoreAttendance,
  updateAttendanceRecord,
  deleteAttendanceRecord
} from '../../utils/firestoreHelpers';
import { exportToCSV } from '../../utils/csvExport';

interface DailyAttendanceRecord {
  attendanceId?: string;
  employeeId: string;
  employeeName: string;
  email: string;
  punchIn?: Date;
  punchOut?: Date;
  regularHours: number;
  overtimeHours: number;
  nightDiffHours: number;
  lateMinutes: number;
  undertimeMinutes: number;
  totalHours: number;
  status: 'present' | 'absent' | 'late' | 'partial';
  notes: string;
}

interface DailyStats {
  totalEmployees: number;
  presentEmployees: number;
  absentEmployees: number;
  lateEmployees: number;
  totalHours: number;
  totalOvertime: number;
  avgHours: number;
  attendanceRate: number;
}

export const DailyReportView: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState(getTodayDate());
  const [loading, setLoading] = useState(false);
  const [attendanceData, setAttendanceData] = useState<DailyAttendanceRecord[]>([]);
  const [editingRow, setEditingRow] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<DailyAttendanceRecord>>({});
  const [viewingRow, setViewingRow] = useState<DailyAttendanceRecord | null>(null);
  const { showToast } = useToast();

  // Load data when component mounts or date changes
  useEffect(() => {
    loadDailyReport();
  }, [selectedDate]);

  const loadDailyReport = async () => {
    setLoading(true);
    try {
      const allEmployees = await getAllEmployees();
      let attendanceRecords: FirestoreAttendance[] = [];
      
      if (selectedDate === getTodayDate()) {
        attendanceRecords = await getTodaysAttendanceForAllEmployees();
      } else {
        attendanceRecords = [];
      }

      const processedData: DailyAttendanceRecord[] = allEmployees.map(employee => {
        const attendance = attendanceRecords.find(record => record.userId === employee.userId);
        
        if (attendance) {
          return {
            attendanceId: attendance.attendanceId,
            employeeId: employee.employeeId,
            employeeName: `${employee.firstName} ${employee.lastName}`,
            email: employee.email,
            punchIn: attendance.punchIn instanceof Date ? attendance.punchIn : attendance.punchIn?.toDate(),
            punchOut: attendance.punchOut instanceof Date ? attendance.punchOut : attendance.punchOut?.toDate(),
            regularHours: attendance.regularHours || 0,
            overtimeHours: attendance.overtimeHours || 0,
            nightDiffHours: attendance.nightDiffHours || 0,
            lateMinutes: attendance.lateMinutes || 0,
            undertimeMinutes: attendance.undertimeMinutes || 0,
            totalHours: attendance.totalHours || 0,
            status: attendance.status === 'punched-in' || attendance.status === 'punched-out' ? 'present' : 'absent',
            notes: attendance.notes || ''
          };
        } else {
          return {
            employeeId: employee.employeeId,
            employeeName: `${employee.firstName} ${employee.lastName}`,
            email: employee.email,
            regularHours: 0,
            overtimeHours: 0,
            nightDiffHours: 0,
            lateMinutes: 0,
            undertimeMinutes: 0,
            totalHours: 0,
            status: 'absent',
            notes: ''
          };
        }
      });

      setAttendanceData(processedData);
    } catch (error) {
      console.error('Error loading daily report:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to load daily report data'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (row: DailyAttendanceRecord) => {
    setViewingRow(row);
  };

  const handleEditRow = (employeeId: string, row: DailyAttendanceRecord) => {
    if (!row.attendanceId) {
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Cannot edit: No attendance record found'
      });
      return;
    }
    setEditingRow(employeeId);
    setEditValues(row);
  };

  const handleSaveEdit = async () => {
    if (!editingRow || !editValues.attendanceId) {
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Cannot save: No attendance record found'
      });
      return;
    }

    try {
      await updateAttendanceRecord(editValues.attendanceId, {
        regularHours: editValues.regularHours,
        overtimeHours: editValues.overtimeHours,
        nightDiffHours: editValues.nightDiffHours,
        lateMinutes: editValues.lateMinutes,
        undertimeMinutes: editValues.undertimeMinutes,
        totalHours: editValues.totalHours,
        notes: editValues.notes
      });

      showToast({
        type: 'success',
        title: 'Success',
        message: 'Attendance record updated successfully'
      });

      setEditingRow(null);
      setEditValues({});
      await loadDailyReport();
    } catch (error) {
      console.error('Error saving edit:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to update attendance record'
      });
    }
  };

  const handleCancelEdit = () => {
    setEditingRow(null);
    setEditValues({});
  };

  const handleDeleteRecord = async (row: DailyAttendanceRecord) => {
    if (!row.attendanceId) {
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Cannot delete: No attendance record found'
      });
      return;
    }

    if (!confirm(`Are you sure you want to delete the attendance record for ${row.employeeName}?`)) {
      return;
    }

    try {
      await deleteAttendanceRecord(row.attendanceId);
      
      showToast({
        type: 'success',
        title: 'Success',
        message: 'Attendance record deleted successfully'
      });

      await loadDailyReport();
    } catch (error) {
      console.error('Error deleting record:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to delete attendance record'
      });
    }
  };

  const dailyStats: DailyStats = useMemo(() => {
    const totalEmployees = attendanceData.length;
    const presentEmployees = attendanceData.filter(record => record.status === 'present').length;
    const absentEmployees = attendanceData.filter(record => record.status === 'absent').length;
    const lateEmployees = attendanceData.filter(record => record.lateMinutes > 0).length;
    const totalHours = attendanceData.reduce((sum, record) => sum + record.totalHours, 0);
    const totalOvertime = attendanceData.reduce((sum, record) => sum + record.overtimeHours, 0);
    const avgHours = totalEmployees > 0 ? totalHours / totalEmployees : 0;
    const attendanceRate = totalEmployees > 0 ? (presentEmployees / totalEmployees) * 100 : 0;

    return {
      totalEmployees,
      presentEmployees,
      absentEmployees,
      lateEmployees,
      totalHours,
      totalOvertime,
      avgHours,
      attendanceRate
    };
  }, [attendanceData]);

  const columns = [
    {
      key: 'employeeName',
      label: 'Employee',
      render: (value: string, row: DailyAttendanceRecord) => (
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
      key: 'status',
      label: 'Status',
      render: (value: DailyAttendanceRecord['status']) => {
        const statusConfig = {
          present: { bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-400', icon: CheckCircle },
          late: { bg: 'bg-yellow-100 dark:bg-yellow-900/20', text: 'text-yellow-700 dark:text-yellow-400', icon: AlertTriangle },
          absent: { bg: 'bg-red-100 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-400', icon: XCircle },
          partial: { bg: 'bg-blue-100 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-400', icon: Clock }
        };
        const config = statusConfig[value];
        const Icon = config.icon;
        return (
          <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium", config.bg, config.text)}>
            <Icon className="w-3 h-3 mr-1" />
            {value.toUpperCase()}
          </span>
        );
      }
    },
    {
      key: 'punchIn',
      label: 'Punch In',
      render: (value: Date | undefined) => (
        <span className="font-mono text-sm text-gray-900 dark:text-white">
          {value ? value.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '-'}
        </span>
      )
    },
    {
      key: 'punchOut',
      label: 'Punch Out',
      render: (value: Date | undefined) => (
        <span className="font-mono text-sm text-gray-900 dark:text-white">
          {value ? value.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '-'}
        </span>
      )
    },
    {
      key: 'totalHours',
      label: 'Total',
      render: (value: number, row: DailyAttendanceRecord) => {
        if (editingRow === row.employeeId) {
          return (
            <Input
              type="number"
              step="0.1"
              value={editValues.totalHours || 0}
              onChange={(e) => setEditValues({ ...editValues, totalHours: parseFloat(e.target.value) || 0 })}
              className="w-20 h-8"
            />
          );
        }
        return <span className="font-semibold text-gray-900 dark:text-white">{value.toFixed(1)}h</span>;
      }
    },
    {
      key: 'regularHours',
      label: 'Regular',
      render: (value: number, row: DailyAttendanceRecord) => {
        if (editingRow === row.employeeId) {
          return (
            <Input
              type="number"
              step="0.1"
              value={editValues.regularHours || 0}
              onChange={(e) => setEditValues({ ...editValues, regularHours: parseFloat(e.target.value) || 0 })}
              className="w-20 h-8"
            />
          );
        }
        return <span className="text-gray-700 dark:text-gray-300">{value.toFixed(1)}h</span>;
      }
    },
    {
      key: 'overtimeHours',
      label: 'OT',
      render: (value: number, row: DailyAttendanceRecord) => {
        if (editingRow === row.employeeId) {
          return (
            <Input
              type="number"
              step="0.1"
              value={editValues.overtimeHours || 0}
              onChange={(e) => setEditValues({ ...editValues, overtimeHours: parseFloat(e.target.value) || 0 })}
              className="w-20 h-8"
            />
          );
        }
        return (
          <span className={cn(
            "font-semibold",
            value > 0 ? "text-orange-600 dark:text-orange-400" : "text-gray-500 dark:text-gray-400"
          )}>
            {value.toFixed(1)}h
          </span>
        );
      }
    },
    {
      key: 'nightDiffHours',
      label: 'ND',
      render: (value: number, row: DailyAttendanceRecord) => {
        if (editingRow === row.employeeId) {
          return (
            <Input
              type="number"
              step="0.1"
              value={editValues.nightDiffHours || 0}
              onChange={(e) => setEditValues({ ...editValues, nightDiffHours: parseFloat(e.target.value) || 0 })}
              className="w-20 h-8"
            />
          );
        }
        return (
          <span className={cn(
            "font-medium",
            value > 0 ? "text-purple-600 dark:text-purple-400" : "text-gray-500 dark:text-gray-400"
          )}>
            {value.toFixed(1)}h
          </span>
        );
      }
    },
    {
      key: 'lateMinutes',
      label: 'Late (min)',
      render: (value: number, row: DailyAttendanceRecord) => {
        if (editingRow === row.employeeId) {
          return (
            <Input
              type="number"
              value={editValues.lateMinutes || 0}
              onChange={(e) => setEditValues({ ...editValues, lateMinutes: parseInt(e.target.value) || 0 })}
              className="w-20 h-8"
            />
          );
        }
        return (
          <span className={cn(
            "font-medium",
            value > 0 ? "text-red-600 dark:text-red-400" : "text-gray-500 dark:text-gray-400"
          )}>
            {value}
          </span>
        );
      }
    },
    {
      key: 'undertimeMinutes',
      label: 'UT (min)',
      render: (value: number, row: DailyAttendanceRecord) => {
        if (editingRow === row.employeeId) {
          return (
            <Input
              type="number"
              value={editValues.undertimeMinutes || 0}
              onChange={(e) => setEditValues({ ...editValues, undertimeMinutes: parseInt(e.target.value) || 0 })}
              className="w-20 h-8"
            />
          );
        }
        return (
          <span className={cn(
            "font-medium",
            value > 0 ? "text-yellow-600 dark:text-yellow-400" : "text-gray-500 dark:text-gray-400"
          )}>
            {value}
          </span>
        );
      }
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_: any, row: DailyAttendanceRecord) => {
        if (editingRow === row.employeeId) {
          return (
            <div className="flex items-center space-x-2">
              <Button size="sm" variant="primary" onClick={handleSaveEdit} className="h-8">
                Save
              </Button>
              <Button size="sm" variant="outline" onClick={handleCancelEdit} className="h-8">
                Cancel
              </Button>
            </div>
          );
        }
        return (
          <div className="flex items-center space-x-1">
            <Button 
              size="sm" 
              variant="ghost" 
              onClick={() => handleViewDetails(row)}
              className="h-8 w-8 p-0"
              title="View Details"
            >
              <Eye className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </Button>
            <Button 
              size="sm" 
              variant="ghost" 
              onClick={() => handleEditRow(row.employeeId, row)}
              disabled={!row.attendanceId}
              className="h-8 w-8 p-0"
              title="Edit Record"
            >
              <Edit className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            </Button>
            <Button 
              size="sm" 
              variant="ghost" 
              onClick={() => handleDeleteRecord(row)}
              disabled={!row.attendanceId}
              className="h-8 w-8 p-0"
              title="Delete Record"
            >
              <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" />
            </Button>
          </div>
        );
      }
    }
  ];

  const handleExport = () => {
    const csvData = attendanceData.map(record => ({
      'Employee ID': record.employeeId,
      'Employee Name': record.employeeName,
      'Email': record.email,
      'Date': selectedDate,
      'Status': record.status.toUpperCase(),
      'Punch In': record.punchIn ? record.punchIn.toLocaleTimeString() : '',
      'Punch Out': record.punchOut ? record.punchOut.toLocaleTimeString() : '',
      'Total Hours': record.totalHours.toFixed(2),
      'Regular Hours': record.regularHours.toFixed(2),
      'Overtime Hours': record.overtimeHours.toFixed(2),
      'Night Diff Hours': record.nightDiffHours.toFixed(2),
      'Late Minutes': record.lateMinutes,
      'Undertime Minutes': record.undertimeMinutes,
      'Notes': record.notes
    }));

    exportToCSV(csvData, { 
      filename: `daily-report-${selectedDate}.csv`
    });

    showToast({
      type: 'success',
      title: 'Export Started',
      message: 'Daily report is being exported to CSV...'
    });
  };

  const handleRefresh = () => {
    loadDailyReport();
    showToast({
      type: 'info',
      title: 'Refreshing',
      message: 'Daily report data is being refreshed...'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
            <Calendar className="w-6 h-6 mr-3" />
            Daily Report
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Attendance summary for {formatDate(selectedDate)}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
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
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{dailyStats.totalEmployees}</p>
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
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Present</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{dailyStats.presentEmployees}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{dailyStats.attendanceRate.toFixed(1)}% attendance</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover="lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Hours</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{dailyStats.totalHours.toFixed(1)}h</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Avg: {dailyStats.avgHours.toFixed(1)}h</p>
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
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Overtime</p>
                <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{dailyStats.totalOvertime.toFixed(1)}h</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{dailyStats.lateEmployees} late arrivals</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-orange-100 dark:bg-orange-900/20 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Attendance Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <FileText className="w-5 h-5 mr-2" />
            Daily Attendance Records
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <PremiumTable
            data={attendanceData}
            columns={columns}
            searchable={true}
            exportable={false}
            loading={loading}
            emptyMessage={
              selectedDate === getTodayDate() 
                ? "No attendance records found for today" 
                : "Historical attendance data is not available for this date"
            }
            className="border-0"
          />
        </CardContent>
      </Card>

      {/* View Details Modal */}
      {viewingRow && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center">
                  <Eye className="w-5 h-5 mr-2" />
                  Attendance Details
                </CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setViewingRow(null)}
                  className="h-8 w-8 p-0"
                >
                  <XCircle className="w-5 h-5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Employee Info */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Employee Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Employee Name</p>
                    <p className="font-medium text-gray-900 dark:text-white">{viewingRow.employeeName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Employee ID</p>
                    <p className="font-medium text-gray-900 dark:text-white">{viewingRow.employeeId}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Email</p>
                    <p className="font-medium text-gray-900 dark:text-white">{viewingRow.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Status</p>
                    <p className="font-medium text-gray-900 dark:text-white capitalize">{viewingRow.status}</p>
                  </div>
                </div>
              </div>

              {/* Time Info */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Time Records</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Punch In</p>
                    <p className="font-medium text-gray-900 dark:text-white font-mono">
                      {viewingRow.punchIn ? viewingRow.punchIn.toLocaleString() : 'Not recorded'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Punch Out</p>
                    <p className="font-medium text-gray-900 dark:text-white font-mono">
                      {viewingRow.punchOut ? viewingRow.punchOut.toLocaleString() : 'Not recorded'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Hours Breakdown */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Hours Breakdown</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                    <p className="text-sm text-blue-600 dark:text-blue-400">Total Hours</p>
                    <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{viewingRow.totalHours.toFixed(2)}h</p>
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                    <p className="text-sm text-green-600 dark:text-green-400">Regular Hours</p>
                    <p className="text-2xl font-bold text-green-700 dark:text-green-300">{viewingRow.regularHours.toFixed(2)}h</p>
                  </div>
                  <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg">
                    <p className="text-sm text-orange-600 dark:text-orange-400">Overtime</p>
                    <p className="text-2xl font-bold text-orange-700 dark:text-orange-300">{viewingRow.overtimeHours.toFixed(2)}h</p>
                  </div>
                  <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
                    <p className="text-sm text-purple-600 dark:text-purple-400">Night Differential</p>
                    <p className="text-2xl font-bold text-purple-700 dark:text-purple-300">{viewingRow.nightDiffHours.toFixed(2)}h</p>
                  </div>
                </div>
              </div>

              {/* Deductions */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Deductions</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
                    <p className="text-sm text-red-600 dark:text-red-400">Late Minutes</p>
                    <p className="text-2xl font-bold text-red-700 dark:text-red-300">{viewingRow.lateMinutes} min</p>
                  </div>
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
                    <p className="text-sm text-yellow-600 dark:text-yellow-400">Undertime Minutes</p>
                    <p className="text-2xl font-bold text-yellow-700 dark:text-yellow-300">{viewingRow.undertimeMinutes} min</p>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {viewingRow.notes && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Notes</h3>
                  <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                    <p className="text-gray-700 dark:text-gray-300">{viewingRow.notes}</p>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3 pt-4 border-t">
                <Button variant="outline" onClick={() => setViewingRow(null)}>
                  Close
                </Button>
                {viewingRow.attendanceId && (
                  <>
                    <Button 
                      variant="primary" 
                      onClick={() => {
                        handleEditRow(viewingRow.employeeId, viewingRow);
                        setViewingRow(null);
                      }}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Record
                    </Button>
                    <Button 
                      variant="destructive" 
                      onClick={() => {
                        handleDeleteRecord(viewingRow);
                        setViewingRow(null);
                      }}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default DailyReportView;