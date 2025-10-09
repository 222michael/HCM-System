import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { exportToCSV } from '../utils/csvExport';
import { useAuth } from './AuthContext';
import {
  FirestoreUser,
  FirestoreAttendance,
  createAttendanceRecord,
  createPunchRecord,
  getTodaysAttendance,
  updateAttendanceRecord,
  updateAttendanceForPunchOut,
  getAllEmployees,
  getWeeklyHistory,
  getTodaysAttendanceForAllEmployees,
  debounce,
  getTodayDate
} from '../utils/firestoreHelpers';
import { logPunchState } from '../utils/punchDebug';

// Types
export interface PunchRecord {
  id: string;
  type: 'in' | 'out';
  timestamp: Date;
  location?: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  position?: string;
  status: 'active' | 'inactive' | 'on-leave' | 'absent';
  lastLogin?: Date;
  totalHours: number;
  overtime: number;
  regularHours: number;
  nightDiff: number;
  late: number;
  undertime: number;
  // Additional fields from Firestore
  firstName?: string;
  lastName?: string;
  employeeId?: string;
  role?: 'employee' | 'admin';
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  punchIn?: Date;
  punchOut?: Date;
  regularHours: number;
  overtime: number;
  nightDiff: number;
  late: number;
  undertime: number;
  status: 'present' | 'absent' | 'late' | 'partial';
}

export interface KPIData {
  regularHours: number;
  overtime: number;
  nightDiff: number;
  late: number;
  undertime: number;
}

interface DataContextType {
  // Current user state
  isPunchedIn: boolean;
  currentSessionStart: Date | null;
  todaysPunches: PunchRecord[];
  todaysKPI: KPIData;
  
  // Employee data (for admin)
  employees: Employee[];
  attendanceRecords: AttendanceRecord[];
  filteredEmployees: Employee[];
  
  // Actions
  punchIn: () => Promise<void>;
  punchOut: () => Promise<void>;
  updateEmployeeStatus: (employeeId: string, status: Employee['status']) => void;
  searchEmployees: (query: string) => void;
  filterEmployees: (filters: { status?: string; dateRange?: [Date, Date] }) => void;
  exportEmployeeData: () => void;
  exportAttendanceData: () => void;
  exportPunchRecords: () => void;
  resetData: () => void;
  
  // Current hours worked (live counter)
  currentHoursWorked: number;
  
  // Loading states
  loading: boolean;
  error: string | null;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, userProfile } = useAuth();
  
  // Punch state
  const [isPunchedIn, setIsPunchedIn] = useState(false);
  const [currentSessionStart, setCurrentSessionStart] = useState<Date | null>(null);
  const [todaysPunches, setTodaysPunches] = useState<PunchRecord[]>([]);
  const [currentHoursWorked, setCurrentHoursWorked] = useState(0);
  const [currentAttendance, setCurrentAttendance] = useState<FirestoreAttendance | null>(null);
  
  // Employee data
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  
  // Loading and error states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Calculate today's KPI from current attendance
  const todaysKPI: KPIData = currentAttendance ? {
    regularHours: currentAttendance.regularHours || 0,
    overtime: currentAttendance.overtimeHours || 0,
    nightDiff: currentAttendance.nightDiffHours || 0,
    late: currentAttendance.lateMinutes || 0,
    undertime: currentAttendance.undertimeMinutes || 0
  } : {
    regularHours: 0,
    overtime: 0,
    nightDiff: 0,
    late: 0,
    undertime: 0
  };

  // Real-time listeners setup
  useEffect(() => {
    if (!currentUser || !userProfile) return;

    // TEMPORARILY DISABLED: Real-time listeners causing WebSocket timeout errors
    // Using polling approach instead
    
    const fetchTodaysPunchesAndAttendance = async () => {
      try {
        // Fetch today's attendance
        const attendance = await getTodaysAttendance(currentUser.uid);
        setCurrentAttendance(attendance);
        setIsPunchedIn(attendance?.status === 'punched-in');
        if (attendance?.punchIn && attendance.status === 'punched-in') {
          setCurrentSessionStart(attendance.punchIn instanceof Date ? attendance.punchIn : new Date());
        } else {
          setCurrentSessionStart(null);
        }
        
        // Derive punches from attendance
        const punchRecords: PunchRecord[] = [];
        if (attendance?.punchIn) {
          punchRecords.push({
            id: 'punch-in',
            type: 'in',
            timestamp: attendance.punchIn instanceof Date ? attendance.punchIn : new Date(),
            location: 'Office'
          });
        }
        if (attendance?.punchOut) {
          punchRecords.push({
            id: 'punch-out',
            type: 'out',
            timestamp: attendance.punchOut instanceof Date ? attendance.punchOut : new Date(),
            location: 'Office'
          });
        }
        setTodaysPunches(punchRecords);
      } catch (err) {
        console.error('Error fetching attendance:', err);
      }
    };

    // Initial fetch
    fetchTodaysPunchesAndAttendance();
    
    // Poll every 5 seconds
    const pollInterval = setInterval(fetchTodaysPunchesAndAttendance, 5000);

    return () => {
      clearInterval(pollInterval);
    };
  }, [currentUser, userProfile]);

  // Real-time listeners for admin data
  useEffect(() => {
    if (!userProfile || userProfile.role !== 'admin') return;

    // TEMPORARILY DISABLED: Real-time listeners causing WebSocket timeout errors
    // Using polling approach instead
    
    const fetchAdminData = async () => {
      try {
        // Fetch all employees
        const allEmployees = await getAllEmployees();
        
        // Convert to Employee format with calculated totals
        const employeeList: Employee[] = allEmployees.map(emp => ({
          id: emp.userId,
          name: `${emp.firstName} ${emp.lastName}`,
          email: emp.email,
          position: '', // Not in Firestore schema
          status: emp.status,
          employeeId: emp.employeeId,
          firstName: emp.firstName,
          lastName: emp.lastName,
          role: emp.role,
          totalHours: 0, // Will be calculated from attendance
          overtime: 0,
          regularHours: 0,
          nightDiff: 0,
          late: 0,
          undertime: 0
        }));
        
        setEmployees(employeeList);
        setFilteredEmployees(employeeList);
        
        // Fetch today's attendance for all employees
        const todaysAttendance = await getTodaysAttendanceForAllEmployees();
        
        // Convert to attendance records
        const attendanceRecords: AttendanceRecord[] = todaysAttendance.map(record => ({
          id: record.attendanceId || '',
          employeeId: record.userId,
          date: record.date,
          punchIn: record.punchIn instanceof Date ? record.punchIn : undefined,
          punchOut: record.punchOut instanceof Date ? record.punchOut : undefined,
          regularHours: record.regularHours || 0,
          overtime: record.overtimeHours || 0,
          nightDiff: record.nightDiffHours || 0,
          late: record.lateMinutes || 0,
          undertime: record.undertimeMinutes || 0,
          status: record.status === 'punched-in' ? 'present' : 
                  record.status === 'punched-out' ? 'present' : 'absent'
        }));
        setAttendanceRecords(attendanceRecords);
        
        // Update employee list with today's attendance data
        const employeesWithAttendance = employeeList.map(emp => {
          const attendance = todaysAttendance.find(att => att.userId === emp.id);
          if (attendance) {
            return {
              ...emp,
              totalHours: attendance.totalHours || 0,
              regularHours: attendance.regularHours || 0,
              overtime: attendance.overtimeHours || 0,
              nightDiff: attendance.nightDiffHours || 0,
              late: attendance.lateMinutes || 0,
              undertime: attendance.undertimeMinutes || 0,
              status: attendance.status === 'punched-in' ? 'active' : 
                      attendance.status === 'punched-out' ? 'active' : 'absent'
            };
          }
          return emp;
        });
        
        setEmployees(employeesWithAttendance);
        setFilteredEmployees(employeesWithAttendance);
      } catch (err) {
        console.error('Error fetching admin data:', err);
      }
    };

    // Initial fetch
    fetchAdminData();
    
    // Poll every 10 seconds for admin data
    const pollInterval = setInterval(fetchAdminData, 10000);

    return () => {
      clearInterval(pollInterval);
    };
  }, [userProfile]);

  // Update current hours worked
  useEffect(() => {
    if (!isPunchedIn || !currentSessionStart) {
      setCurrentHoursWorked(0);
      return;
    }

    const timer = setInterval(() => {
      const now = new Date();
      const diffMs = now.getTime() - currentSessionStart.getTime();
      const hours = diffMs / (1000 * 60 * 60);
      setCurrentHoursWorked(hours);
    }, 1000);

    return () => clearInterval(timer);
  }, [isPunchedIn, currentSessionStart]);

  // Punch In action
  const punchIn = useCallback(async () => {
    logPunchState('PUNCH_IN_START', { 
      userId: currentUser?.uid, 
      isPunchedIn, 
      hasProfile: !!userProfile 
    });

    if (!currentUser || !userProfile) {
      const errorMsg = 'User not authenticated';
      logPunchState('PUNCH_IN_ERROR', { error: errorMsg });
      setError(errorMsg);
      return;
    }

    // Check if already punched in
    if (isPunchedIn) {
      const errorMsg = 'You are already punched in';
      logPunchState('PUNCH_IN_ERROR', { error: errorMsg });
      setError(errorMsg);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      logPunchState('CHECKING_EXISTING_ATTENDANCE', { userId: currentUser.uid });
      
      // Check if there's already an attendance record for today
      const existingAttendance = await getTodaysAttendance(currentUser.uid);
      
      logPunchState('EXISTING_ATTENDANCE_RESULT', { 
        found: !!existingAttendance,
        attendanceId: existingAttendance?.attendanceId 
      });
      
      let attendanceId: string;
      
      if (existingAttendance && existingAttendance.attendanceId) {
        // Use existing attendance record and update it for punch in
        attendanceId = existingAttendance.attendanceId;
        logPunchState('USING_EXISTING_ATTENDANCE', { attendanceId });
        
        // Update the existing attendance record status to punched-in
        await updateAttendanceRecord(attendanceId, {
          status: 'punched-in',
          punchIn: new Date()
        });
        
        logPunchState('UPDATED_EXISTING_ATTENDANCE_STATUS', { attendanceId, status: 'punched-in' });
      } else {
        // Create user profile compatible with Firestore schema
        const firestoreUser: FirestoreUser = {
          userId: currentUser.uid,
          email: userProfile.email,
          firstName: userProfile.fullName?.split(' ')[0] || userProfile.firstName || '',
          lastName: userProfile.fullName?.split(' ').slice(1).join(' ') || userProfile.lastName || '',
          employeeId: userProfile.employeeId || `EMP${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
          role: userProfile.role,
          shift: {
            start: userProfile.schedule?.startTime || '09:00',
            end: userProfile.schedule?.endTime || '17:00'
          },
          status: 'active',
          createdAt: userProfile.createdAt,
          updatedAt: new Date()
        };
        
        logPunchState('CREATING_NEW_ATTENDANCE', { firestoreUser });
        
        // Create attendance record
        attendanceId = await createAttendanceRecord(currentUser.uid, firestoreUser);
        
        logPunchState('ATTENDANCE_CREATED', { attendanceId });
      }
      
      logPunchState('CREATING_PUNCH_RECORD', { 
        userId: currentUser.uid,
        type: 'in',
        attendanceId 
      });
      
      // Create punch record
      await createPunchRecord(
        currentUser.uid, 
        `${userProfile.fullName}`, 
        'in', 
        attendanceId
      );
      
      logPunchState('PUNCH_IN_SUCCESS', { attendanceId });
      
      // UI will be updated by real-time listeners
    } catch (err) {
      logPunchState('PUNCH_IN_ERROR', { error: err });
      console.error('Error punching in:', err);
      setError(err instanceof Error ? err.message : 'Failed to punch in');
    } finally {
      setLoading(false);
    }
  }, [currentUser, userProfile, isPunchedIn]);

  // Punch Out action
  const punchOut = useCallback(async () => {
    logPunchState('PUNCH_OUT_START', { 
      userId: currentUser?.uid, 
      isPunchedIn,
      hasAttendance: !!currentAttendance 
    });

    if (!currentUser || !userProfile) {
      const errorMsg = 'User not authenticated';
      logPunchState('PUNCH_OUT_ERROR', { error: errorMsg });
      setError(errorMsg);
      return;
    }

    // Check if not punched in
    if (!isPunchedIn) {
      const errorMsg = 'You are not currently punched in';
      logPunchState('PUNCH_OUT_ERROR', { error: errorMsg });
      setError(errorMsg);
      return;
    }

    if (!currentAttendance) {
      const errorMsg = 'No active punch session found';
      logPunchState('PUNCH_OUT_ERROR', { error: errorMsg });
      setError(errorMsg);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      // Update attendance record
      if (currentAttendance.attendanceId && currentAttendance.punchIn) {
        // Create user profile compatible with Firestore schema
        const firestoreUser: FirestoreUser = {
          userId: currentUser.uid,
          email: userProfile.email,
          firstName: userProfile.fullName?.split(' ')[0] || userProfile.firstName || '',
          lastName: userProfile.fullName?.split(' ').slice(1).join(' ') || userProfile.lastName || '',
          employeeId: userProfile.employeeId || `EMP${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
          role: userProfile.role,
          shift: {
            start: userProfile.schedule?.startTime || '09:00',
            end: userProfile.schedule?.endTime || '17:00'
          },
          status: 'active',
          createdAt: userProfile.createdAt,
          updatedAt: new Date()
        };
        
        logPunchState('UPDATING_ATTENDANCE_FOR_PUNCH_OUT', { 
          attendanceId: currentAttendance.attendanceId,
          punchIn: currentAttendance.punchIn
        });

        await updateAttendanceForPunchOut(
          currentAttendance.attendanceId,
          firestoreUser,
          currentAttendance.punchIn instanceof Date ? currentAttendance.punchIn : new Date()
        );
      }
      
      logPunchState('CREATING_PUNCH_OUT_RECORD', { 
        userId: currentUser.uid,
        type: 'out',
        attendanceId: currentAttendance.attendanceId 
      });
      
      // Create punch out record
      await createPunchRecord(
        currentUser.uid, 
        `${userProfile.fullName}`, 
        'out', 
        currentAttendance.attendanceId
      );
      
      logPunchState('PUNCH_OUT_SUCCESS', { attendanceId: currentAttendance.attendanceId });
      
      // UI will be updated by real-time listeners
    } catch (err) {
      logPunchState('PUNCH_OUT_ERROR', { error: err });
      console.error('Error punching out:', err);
      setError(err instanceof Error ? err.message : 'Failed to punch out');
    } finally {
      setLoading(false);
    }
  }, [currentUser, userProfile, currentAttendance, isPunchedIn]);

  // Search employees
  const searchEmployees = useCallback(debounce((query: string) => {
    if (!query.trim()) {
      setFilteredEmployees(employees);
      return;
    }

    const filtered = employees.filter(emp => 
      emp.name.toLowerCase().includes(query.toLowerCase()) ||
      emp.email.toLowerCase().includes(query.toLowerCase())
    );
    
    setFilteredEmployees(filtered);
  }, 300), [employees]);

  // Filter employees
  const filterEmployees = useCallback((filters: { 
    status?: string; 
    dateRange?: [Date, Date] 
  }) => {
    let filtered = employees;
    
    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(emp => emp.status === filters.status);
    }
    
    setFilteredEmployees(filtered);
  }, [employees]);

  // Export functions
  const exportEmployeeData = useCallback(() => {
    const csvData = employees.map(emp => ({
      'Employee Name': emp.name,
      'Email': emp.email,
      'Status': emp.status,
      'Total Hours': emp.totalHours.toFixed(2),
      'Regular Hours': emp.regularHours.toFixed(2),
      'Overtime Hours': emp.overtime.toFixed(2),
      'Night Diff Hours': emp.nightDiff.toFixed(2),
      'Late Minutes': emp.late,
      'Undertime Minutes': emp.undertime
    }));
    
    exportToCSV(csvData, { filename: `employees_${getTodayDate()}.csv` });
  }, [employees]);

  const exportAttendanceData = useCallback(async () => {
    try {
      const todaysAttendance = await getTodaysAttendanceForAllEmployees();
      const csvData = await Promise.all(
        todaysAttendance.map(async (attendance) => {
          return {
            'Employee Name': attendance.employeeName,
            'Employee ID': attendance.employeeId,
            'Date': attendance.date,
            'Punch In': attendance.punchIn ? 
              (attendance.punchIn instanceof Date ? attendance.punchIn.toLocaleTimeString() : new Date(attendance.punchIn.toMillis()).toLocaleTimeString()) : '',
            'Punch Out': attendance.punchOut ? 
              (attendance.punchOut instanceof Date ? attendance.punchOut.toLocaleTimeString() : new Date(attendance.punchOut.toMillis()).toLocaleTimeString()) : '',
            'Regular Hours': attendance.regularHours.toFixed(2),
            'Overtime Hours': attendance.overtimeHours.toFixed(2),
            'Night Diff Hours': attendance.nightDiffHours.toFixed(2),
            'Late Minutes': attendance.lateMinutes,
            'Undertime Minutes': attendance.undertimeMinutes,
            'Total Hours': attendance.totalHours.toFixed(2),
            'Status': attendance.status
          };
        })
      );
      
      exportToCSV(csvData, { filename: `attendance_${getTodayDate()}.csv` });
    } catch (err) {
      console.error('Error exporting attendance data:', err);
      setError('Failed to export attendance data');
    }
  }, []);

  const exportPunchRecords = useCallback(() => {
    const csvData = todaysPunches.map(punch => ({
      'Type': punch.type.toUpperCase(),
      'Time': punch.timestamp.toLocaleTimeString(),
      'Date': punch.timestamp.toLocaleDateString(),
      'Location': punch.location || 'Office'
    }));
    
    exportToCSV(csvData, { filename: `punch_records_${getTodayDate()}.csv` });
  }, [todaysPunches]);

  // Update employee status (admin only)
  const updateEmployeeStatus = useCallback((employeeId: string, status: Employee['status']) => {
    setEmployees(prev => prev.map(emp => 
      emp.id === employeeId ? { ...emp, status } : emp
    ));
    setFilteredEmployees(prev => prev.map(emp => 
      emp.id === employeeId ? { ...emp, status } : emp
    ));
  }, []);

  // Reset data
  const resetData = useCallback(() => {
    setTodaysPunches([]);
    setCurrentHoursWorked(0);
    setCurrentSessionStart(null);
    setIsPunchedIn(false);
    setCurrentAttendance(null);
    setError(null);
  }, []);

  const value: DataContextType = {
    // Current user state
    isPunchedIn,
    currentSessionStart,
    todaysPunches,
    todaysKPI,
    currentHoursWorked,
    
    // Employee data
    employees,
    filteredEmployees,
    attendanceRecords,
    
    // Actions
    punchIn,
    punchOut,
    updateEmployeeStatus,
    searchEmployees,
    filterEmployees,
    exportEmployeeData,
    exportAttendanceData,
    exportPunchRecords,
    resetData,
    
    // Loading states
    loading,
    error
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
};