import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { PremiumTable } from '../ui/table';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../ui/toast';
import { 
  Calendar, 
  Clock, 
  Users, 
  Plus,
  Edit,
  Trash2,
  CalendarDays,
  UserCheck,
  MapPin,
  AlertCircle
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface Schedule {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  shiftType: 'morning' | 'afternoon' | 'night' | 'full-day';
  startTime: string;
  endTime: string;
  location: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'missed';
  notes?: string;
}

// Mock schedule data
const mockSchedules: Schedule[] = [
  {
    id: '1',
    employeeId: 'EMP001',
    employeeName: 'John Smith',
    date: '2024-01-11',
    shiftType: 'full-day',
    startTime: '09:00',
    endTime: '18:00',
    location: 'Office - Floor 3',
    status: 'scheduled'
  },
  {
    id: '2',
    employeeId: 'EMP002',
    employeeName: 'Sarah Wilson',
    date: '2024-01-11',
    shiftType: 'morning',
    startTime: '09:00',
    endTime: '13:00',
    location: 'Office - Floor 2',
    status: 'confirmed'
  },
  {
    id: '3',
    employeeId: 'EMP003',
    employeeName: 'Mike Johnson',
    date: '2024-01-11',
    shiftType: 'afternoon',
    startTime: '14:00',
    endTime: '22:00',
    location: 'Remote',
    status: 'scheduled'
  },
  {
    id: '4',
    employeeId: 'EMP004',
    employeeName: 'Emily Brown',
    date: '2024-01-11',
    shiftType: 'full-day',
    startTime: '08:30',
    endTime: '17:30',
    location: 'Office - Floor 1',
    status: 'completed'
  },
  {
    id: '5',
    employeeId: 'EMP005',
    employeeName: 'David Lee',
    date: '2024-01-11',
    shiftType: 'night',
    startTime: '22:00',
    endTime: '06:00',
    location: 'Office - Floor 3',
    status: 'missed',
    notes: 'Called in sick'
  }
];

export const ScheduleView: React.FC = () => {
  const { employees } = useData();
  const { showToast } = useToast();
  const [schedules] = useState<Schedule[]>(mockSchedules);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterShift, setFilterShift] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showAddScheduleModal, setShowAddScheduleModal] = useState(false);

  // Filter schedules
  const filteredSchedules = useMemo(() => {
    return schedules.filter(schedule => {
      const matchesDate = schedule.date === selectedDate;
      const matchesShift = filterShift === 'all' || schedule.shiftType === filterShift;
      const matchesStatus = filterStatus === 'all' || schedule.status === filterStatus;
      
      return matchesDate && matchesShift && matchesStatus;
    });
  }, [schedules, selectedDate, filterShift, filterStatus]);

  // Calculate schedule stats
  const scheduleStats = useMemo(() => {
    const todaySchedules = schedules.filter(s => s.date === selectedDate);
    const total = todaySchedules.length;
    const confirmed = todaySchedules.filter(s => s.status === 'confirmed').length;
    const completed = todaySchedules.filter(s => s.status === 'completed').length;
    const missed = todaySchedules.filter(s => s.status === 'missed').length;
    const totalHours = todaySchedules.reduce((sum, s) => {
      const start = new Date(`2024-01-01 ${s.startTime}`);
      const end = new Date(`2024-01-01 ${s.endTime}`);
      const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      return sum + hours;
    }, 0);

    return {
      total,
      confirmed,
      completed,
      missed,
      totalHours,
      confirmationRate: total > 0 ? (confirmed / total) * 100 : 0
    };
  }, [schedules, selectedDate]);

  const scheduleColumns = [
    {
      key: 'employeeName',
      label: 'Employee',
      render: (value: string, row: Schedule) => (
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
      key: 'shiftType',
      label: 'Shift',
      render: (value: Schedule['shiftType']) => {
        const shiftConfig = {
          'morning': { bg: 'bg-yellow-100 dark:bg-yellow-900/20', text: 'text-yellow-700 dark:text-yellow-400' },
          'afternoon': { bg: 'bg-orange-100 dark:bg-orange-900/20', text: 'text-orange-700 dark:text-orange-400' },
          'night': { bg: 'bg-purple-100 dark:bg-purple-900/20', text: 'text-purple-700 dark:text-purple-400' },
          'full-day': { bg: 'bg-blue-100 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-400' }
        };
        const config = shiftConfig[value];
        return (
          <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium", config.bg, config.text)}>
            {value.replace('-', ' ').toUpperCase()}
          </span>
        );
      }
    },
    {
      key: 'startTime',
      label: 'Start Time',
      render: (value: string) => (
        <span className="font-mono text-sm text-gray-900 dark:text-white">{value}</span>
      )
    },
    {
      key: 'endTime',
      label: 'End Time',
      render: (value: string) => (
        <span className="font-mono text-sm text-gray-900 dark:text-white">{value}</span>
      )
    },
    {
      key: 'location',
      label: 'Location',
      render: (value: string) => (
        <div className="flex items-center">
          <MapPin className="w-4 h-4 mr-1 text-gray-400" />
          <span className="text-sm text-gray-600 dark:text-gray-400">{value}</span>
        </div>
      )
    },
    {
      key: 'status',
      label: 'Status',
      render: (value: Schedule['status']) => {
        const statusConfig = {
          scheduled: { bg: 'bg-gray-100 dark:bg-gray-900/20', text: 'text-gray-700 dark:text-gray-400', icon: Clock },
          confirmed: { bg: 'bg-blue-100 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-400', icon: UserCheck },
          completed: { bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-400', icon: UserCheck },
          missed: { bg: 'bg-red-100 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-400', icon: AlertCircle }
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
      key: 'actions',
      label: 'Actions',
      render: (_: any, row: Schedule) => (
        <div className="flex items-center space-x-2">
          <Button 
            size="sm" 
            variant="ghost" 
            className="h-8 w-8 p-0"
            onClick={() => handleEditSchedule(row.id)}
          >
            <Edit className="w-4 h-4" />
          </Button>
          <Button 
            size="sm" 
            variant="ghost" 
            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
            onClick={() => handleDeleteSchedule(row.id)}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      )
    }
  ];

  const handleAddSchedule = () => {
    setShowAddScheduleModal(true);
    showToast({
      type: 'info',
      title: 'Add Schedule',
      message: 'Schedule creation modal would open here'
    });
  };

  const handleEditSchedule = (scheduleId: string) => {
    showToast({
      type: 'info',
      title: 'Edit Schedule',
      message: `Edit modal for schedule ${scheduleId} would open here`
    });
  };

  const handleDeleteSchedule = (scheduleId: string) => {
    showToast({
      type: 'warning',
      title: 'Delete Schedule',
      message: `Schedule ${scheduleId} would be deleted after confirmation`
    });
  };

  const handleBulkSchedule = () => {
    showToast({
      type: 'info',
      title: 'Bulk Schedule',
      message: 'Bulk scheduling feature would open here'
    });
  };

  return (
    <div className="space-y-6">
      {/* Schedule Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card hover="lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Today's Schedules</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{scheduleStats.total}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                <CalendarDays className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover="lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Confirmed</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{scheduleStats.confirmed}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center">
                <UserCheck className="h-6 w-6 text-green-600 dark:text-green-400" />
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
                  {scheduleStats.totalHours.toFixed(1)}h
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
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Missed</p>
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">{scheduleStats.missed}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Schedule Management */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <Calendar className="w-5 h-5 mr-2" />
              Schedule Management
            </CardTitle>
            <div className="flex space-x-2">
              <Button onClick={handleBulkSchedule} variant="outline">
                <Users className="w-4 h-4 mr-2" />
                Bulk Schedule
              </Button>
              <Button onClick={handleAddSchedule}>
                <Plus className="w-4 h-4 mr-2" />
                Add Schedule
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Date
              </label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Shift Type
              </label>
              <select
                value={filterShift}
                onChange={(e) => setFilterShift(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              >
                <option value="all">All Shifts</option>
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="night">Night</option>
                <option value="full-day">Full Day</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status
              </label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              >
                <option value="all">All Status</option>
                <option value="scheduled">Scheduled</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="missed">Missed</option>
              </select>
            </div>
          </div>

          <PremiumTable
            data={filteredSchedules}
            columns={scheduleColumns}
            searchable={false}
            exportable={false}
            loading={false}
            emptyMessage={`No schedules found for ${new Date(selectedDate).toLocaleDateString()}`}
            className="border-0"
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default ScheduleView;