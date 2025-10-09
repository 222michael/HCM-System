import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { PremiumTable } from '../ui/table';
import { Input } from '../ui/input';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../ui/toast';
import EditPunchModal from './EditPunchModal';
import ViewPunchModal from './ViewPunchModal';
import type { AttendanceRecord } from '../../contexts/DataContext';
import { 
  Clock, 
  Download, 
  Search,
  TrendingUp,
  TrendingDown,
  Users,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Edit,
  Eye
} from 'lucide-react';
import { cn } from '../../lib/utils';



export const AttendanceView: React.FC = () => {
  const { attendanceRecords, employees, exportAttendanceData } = useData();
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<{ name: string; shift: { start: string; end: string } }>({ name: '', shift: { start: '09:00', end: '17:00' } });
  
  // Create enhanced attendance records with employee details
  const enhancedAttendanceRecords = useMemo(() => {
    return attendanceRecords.map(record => {
      const employee = employees.find(emp => emp.id === record.employeeId);
      return {
        ...record,
        employeeName: employee ? employee.name : 'Unknown Employee',
        totalHours: record.regularHours + record.overtime
      };
    });
  }, [attendanceRecords, employees]);

  // Filter attendance records
  const filteredRecords = useMemo(() => {
    return enhancedAttendanceRecords.filter(record => {
      const matchesSearch = searchQuery === '' || 
        record.employeeName.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesDate = dateFilter === '' || record.date === dateFilter;
      const matchesStatus = statusFilter === 'all' || record.status === statusFilter;
      
      return matchesSearch && matchesDate && matchesStatus;
    });
  }, [enhancedAttendanceRecords, searchQuery, dateFilter, statusFilter]);

  // Calculate attendance stats
  const attendanceStats = useMemo(() => {
    const total = enhancedAttendanceRecords.length;
    const present = enhancedAttendanceRecords.filter(r => r.status === 'present').length;
    const late = enhancedAttendanceRecords.filter(r => r.status === 'late').length;
    const absent = enhancedAttendanceRecords.filter(r => r.status === 'absent').length;
    const partial = enhancedAttendanceRecords.filter(r => r.status === 'partial').length;
    const totalHours = enhancedAttendanceRecords.reduce((sum, r) => sum + r.totalHours, 0);
    const totalOvertime = enhancedAttendanceRecords.reduce((sum, r) => sum + r.overtime, 0);

    return {
      total,
      present,
      late,
      absent,
      partial,
      presentRate: total > 0 ? ((present + late + partial) / total) * 100 : 0,
      totalHours,
      totalOvertime,
      avgHours: total > 0 ? totalHours / total : 0
    };
  }, [enhancedAttendanceRecords]);

  const attendanceColumns = [
    {
      key: 'employeeName',
      label: 'Employee',
      render: (value: string, row: AttendanceRecord) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-primary-gradient flex items-center justify-center text-white font-medium text-sm">
            {value.split(' ').map(n => n[0]).join('')}
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">{value}</div>
          </div>
        </div>
      )
    },

    {
      key: 'date',
      label: 'Date',
      render: (value: string) => (
        <span className="text-gray-600 dark:text-gray-400">{new Date(value).toLocaleDateString()}</span>
      )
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
      label: 'Hours',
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
      key: 'status',
      label: 'Status',
      render: (value: AttendanceRecord['status']) => {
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
            {value.replace('-', ' ').toUpperCase()}
          </span>
        );
      }
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (value: any, row: AttendanceRecord) => {
        const employee = employees.find(emp => emp.id === row.employeeId);
        return (
          <div className="flex items-center space-x-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => handleView(row, employee)}
              className="h-8 w-8 p-0 hover:bg-blue-50 dark:hover:bg-blue-900/20"
            >
              <Eye className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => handleEdit(row, employee)}
              className="h-8 w-8 p-0 hover:bg-purple-50 dark:hover:bg-purple-900/20"
            >
              <Edit className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            </Button>
          </div>
        );
      }
    }
  ];

  const handleExportAttendance = () => {
    exportAttendanceData();
    showToast({
      type: 'success',
      title: 'Export Started',
      message: 'Attendance records are being exported to CSV...'
    });
  };

  const handleView = (record: AttendanceRecord, employee: any) => {
    setSelectedRecord(record);
    setSelectedEmployee({
      name: employee ? employee.name : 'Unknown Employee',
      shift: employee && employee.firstName && employee.lastName 
        ? { start: '09:00', end: '17:00' }
        : { start: '09:00', end: '17:00' }
    });
    setViewModalOpen(true);
  };

  const handleEdit = (record: AttendanceRecord, employee: any) => {
    setSelectedRecord(record);
    setSelectedEmployee({
      name: employee ? employee.name : 'Unknown Employee',
      shift: employee && employee.firstName && employee.lastName 
        ? { start: '09:00', end: '17:00' }
        : { start: '09:00', end: '17:00' }
    });
    setEditModalOpen(true);
  };

  const handleModalClose = () => {
    setEditModalOpen(false);
    setViewModalOpen(false);
    setSelectedRecord(null);
    setSelectedEmployee({ name: '', shift: { start: '09:00', end: '17:00' } });
  };

  const handleUpdate = () => {
    // Force re-render by updating the date filter slightly (this will trigger useEffect in DataContext)
    showToast({
      type: 'success',
      title: 'Updated',
      message: 'Attendance records have been refreshed'
    });
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card hover="lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Employees</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{attendanceStats.total}</p>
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
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Present Rate</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {attendanceStats.presentRate.toFixed(1)}%
                </p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover="lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Hours</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {attendanceStats.totalHours.toFixed(1)}h
                </p>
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
                <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {attendanceStats.totalOvertime.toFixed(1)}h
                </p>
              </div>
              <div className="h-12 w-12 rounded-full bg-orange-100 dark:bg-orange-900/20 flex items-center justify-center">
                <TrendingDown className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Attendance Records</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search employees..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-auto"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              >
                <option value="all">All Status</option>
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="absent">Absent</option>
                <option value="half-day">Half Day</option>
              </select>
              <Button onClick={handleExportAttendance} variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>

          <PremiumTable
            data={filteredRecords}
            columns={attendanceColumns}
            searchable={false}
            exportable={false}
            loading={false}
            emptyMessage="No attendance records found"
            className="border-0"
          />
        </CardContent>
      </Card>
      
      {/* View Punch Modal */}
      <ViewPunchModal
        isOpen={viewModalOpen}
        onClose={handleModalClose}
        attendanceRecord={selectedRecord}
        employeeName={selectedEmployee.name}
      />

      {/* Edit Punch Modal */}
      <EditPunchModal
        isOpen={editModalOpen}
        onClose={handleModalClose}
        attendanceRecord={selectedRecord}
        employeeName={selectedEmployee.name}
        employeeShift={selectedEmployee.shift}
        onUpdate={handleUpdate}
      />
    </div>
  );
};

export default AttendanceView;