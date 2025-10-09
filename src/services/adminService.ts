import { 
  collection, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  doc,
  getDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  Timestamp 
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { AttendanceRecord, DailySummary, attendanceService } from './attendanceService';
import { UserProfile } from '../contexts/AuthContext';

export interface EmployeeSummary {
  userProfile: UserProfile;
  todayStatus: 'present' | 'absent' | 'late' | 'in_progress';
  todayHours: number;
  weeklyHours: number;
  lastPunchTime?: Date;
  isPunchedIn: boolean;
}

export interface AdminReport {
  date: string;
  totalEmployees: number;
  presentEmployees: number;
  totalHours: number;
  averageHours: number;
  lateEmployees: number;
  overtimeHours: number;
  employeeReports: DailySummary[];
}

class AdminService {
  // Get all employees
  async getAllEmployees(): Promise<UserProfile[]> {
    const usersQuery = query(
      collection(db, 'users'),
      orderBy('fullName', 'asc')
    );

    const querySnapshot = await getDocs(usersQuery);
    return querySnapshot.docs.map(doc => ({
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date()
    })) as UserProfile[];
  }

  // Get employee summary (for admin dashboard overview)
  async getEmployeeSummary(): Promise<EmployeeSummary[]> {
    const employees = await this.getAllEmployees();
    const today = new Date().toISOString().split('T')[0];
    
    const employeeSummaries: EmployeeSummary[] = [];

    for (const employee of employees) {
      try {
        // Get today's summary
        const todaySummary = await attendanceService.getTodaysSummary(employee.uid);
        
        // Get current punch status
        const isPunchedIn = await attendanceService.isUserPunchedIn(employee.uid);
        
        // Get today's punches for last punch time
        const todaysPunches = await attendanceService.getTodaysPunches(employee.uid);
        const lastPunchTime = todaysPunches.length > 0 
          ? todaysPunches[todaysPunches.length - 1].timestamp 
          : undefined;

        // Determine today's status
        let todayStatus: 'present' | 'absent' | 'late' | 'in_progress' = 'absent';
        if (todaySummary) {
          if (isPunchedIn) {
            todayStatus = 'in_progress';
          } else if (todaySummary.firstPunchIn && todaySummary.lastPunchOut) {
            todayStatus = todaySummary.lateMinutes > 0 ? 'late' : 'present';
          } else if (todaySummary.firstPunchIn) {
            todayStatus = 'in_progress';
          }
        }

        // Calculate weekly hours (last 7 days)
        const weekStart = new Date();
        weekStart.setDate(weekStart.getDate() - 6);
        const weekStartString = weekStart.toISOString().split('T')[0];
        
        const weeklySummaries = await attendanceService.getWeeklySummary(
          employee.uid, 
          weekStartString, 
          today
        );
        const weeklyHours = weeklySummaries.reduce((sum, summary) => sum + summary.totalHours, 0);

        employeeSummaries.push({
          userProfile: employee,
          todayStatus,
          todayHours: todaySummary?.totalHours || 0,
          weeklyHours,
          lastPunchTime,
          isPunchedIn
        });
      } catch (error) {
        console.error(`Failed to get summary for employee ${employee.uid}:`, error);
        // Add employee with default values if there's an error
        employeeSummaries.push({
          userProfile: employee,
          todayStatus: 'absent',
          todayHours: 0,
          weeklyHours: 0,
          isPunchedIn: false
        });
      }
    }

    return employeeSummaries;
  }

  // Get daily report for all employees
  async getDailyReport(date: string): Promise<AdminReport> {
    const employees = await this.getAllEmployees();
    const employeeReports: DailySummary[] = [];
    
    let totalHours = 0;
    let presentEmployees = 0;
    let lateEmployees = 0;
    let overtimeHours = 0;

    for (const employee of employees) {
      try {
        // Get or calculate daily summary for the specific date
        let summary = await this.getDailySummaryByDate(employee.uid, date);
        
        if (!summary) {
          // If no summary exists, create empty one
          summary = {
            userId: employee.uid,
            date,
            totalHours: 0,
            regularHours: 0,
            overtime: 0,
            nightDifferential: 0,
            lateMinutes: 0,
            undertimeMinutes: 0,
            firstPunchIn: null,
            lastPunchOut: null,
            calculatedAt: new Date()
          };
        }

        employeeReports.push(summary);

        if (summary.totalHours > 0) {
          presentEmployees++;
          totalHours += summary.totalHours;
          
          if (summary.lateMinutes > 0) {
            lateEmployees++;
          }
          
          overtimeHours += summary.overtime;
        }
      } catch (error) {
        console.error(`Failed to get daily report for employee ${employee.uid}:`, error);
      }
    }

    const averageHours = presentEmployees > 0 ? totalHours / presentEmployees : 0;

    return {
      date,
      totalEmployees: employees.length,
      presentEmployees,
      totalHours: Math.round(totalHours * 100) / 100,
      averageHours: Math.round(averageHours * 100) / 100,
      lateEmployees,
      overtimeHours: Math.round(overtimeHours * 100) / 100,
      employeeReports
    };
  }

  // Get daily summary by date (helper method)
  private async getDailySummaryByDate(userId: string, date: string): Promise<DailySummary | null> {
    const docRef = doc(db, 'dailySummary', `${userId}_${date}`);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        firstPunchIn: data.firstPunchIn?.toDate() || null,
        lastPunchOut: data.lastPunchOut?.toDate() || null,
        calculatedAt: data.calculatedAt.toDate()
      } as DailySummary;
    }
    
    return null;
  }

  // Edit punch record (admin only)
  async editPunchRecord(punchId: string, newTimestamp: Date): Promise<void> {
    const punchRef = doc(db, 'attendance', punchId);
    await updateDoc(punchRef, {
      timestamp: Timestamp.fromDate(newTimestamp)
    });
  }

  // Delete punch record (admin only)
  async deletePunchRecord(punchId: string): Promise<void> {
    await deleteDoc(doc(db, 'attendance', punchId));
  }

  // Add punch record (admin only)
  async addPunchRecord(userId: string, timestamp: Date, punchType: 'in' | 'out'): Promise<string> {
    const dateString = timestamp.toISOString().split('T')[0];
    
    const punchData = {
      userId,
      timestamp: Timestamp.fromDate(timestamp),
      punchType,
      date: dateString,
      createdAt: Timestamp.fromDate(new Date())
    };

    const docRef = await addDoc(collection(db, 'attendance'), punchData);
    return docRef.id;
  }

  // Get weekly report
  async getWeeklyReport(startDate: string, endDate: string): Promise<AdminReport[]> {
    const reports: AdminReport[] = [];
    const current = new Date(startDate);
    const end = new Date(endDate);

    while (current <= end) {
      const dateString = current.toISOString().split('T')[0];
      const dailyReport = await this.getDailyReport(dateString);
      reports.push(dailyReport);
      current.setDate(current.getDate() + 1);
    }

    return reports;
  }

  // Update employee profile (admin only)
  async updateEmployeeProfile(userId: string, updates: Partial<UserProfile>): Promise<void> {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, updates);
  }

  // Recalculate daily summary for a specific user and date (after manual edits)
  async recalculateDailySummary(userId: string, date: string): Promise<DailySummary> {
    // Get user profile for schedule
    const userDocRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userDocRef);
    if (!userDoc.exists()) {
      throw new Error('User not found');
    }
    
    const userProfile = userDoc.data() as UserProfile;
    
    // Get punches for the specific date
    const punchesQuery = query(
      collection(db, 'attendance'),
      where('userId', '==', userId),
      where('date', '==', date),
      orderBy('timestamp', 'asc')
    );

    const punchesSnapshot = await getDocs(punchesQuery);
    const punches = punchesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      timestamp: doc.data().timestamp.toDate(),
      createdAt: doc.data().createdAt.toDate()
    })) as AttendanceRecord[];

    // Use the attendance service to calculate the summary
    return this.calculateDailySummaryFromPunches(userId, date, punches, userProfile.schedule);
  }

  // Helper method to calculate daily summary from punches
  private calculateDailySummaryFromPunches(
    userId: string, 
    date: string, 
    punches: AttendanceRecord[], 
    schedule: { startTime: string; endTime: string }
  ): DailySummary {
    // This is a simplified version - you might want to move this logic to the attendance service
    const summary: DailySummary = {
      userId,
      date,
      totalHours: 0,
      regularHours: 0,
      overtime: 0,
      nightDifferential: 0,
      lateMinutes: 0,
      undertimeMinutes: 0,
      firstPunchIn: null,
      lastPunchOut: null,
      calculatedAt: new Date()
    };

    if (punches.length === 0) {
      return summary;
    }

    // Get first punch in and last punch out
    const punchIns = punches.filter(p => p.punchType === 'in');
    const punchOuts = punches.filter(p => p.punchType === 'out');

    if (punchIns.length > 0) {
      summary.firstPunchIn = punchIns[0].timestamp;
    }

    if (punchOuts.length > 0) {
      summary.lastPunchOut = punchOuts[punchOuts.length - 1].timestamp;
    }

    // Calculate total hours if we have both punch in and punch out
    if (summary.firstPunchIn && summary.lastPunchOut) {
      const totalMs = summary.lastPunchOut.getTime() - summary.firstPunchIn.getTime();
      summary.totalHours = totalMs / (1000 * 60 * 60);

      // Simple calculation for regular and overtime
      const scheduleHours = this.parseTimeToHours(schedule.endTime) - this.parseTimeToHours(schedule.startTime);
      
      if (summary.totalHours <= scheduleHours) {
        summary.regularHours = summary.totalHours;
      } else {
        summary.regularHours = scheduleHours;
        summary.overtime = summary.totalHours - scheduleHours;
      }

      // Calculate late minutes
      const scheduledStart = new Date(summary.firstPunchIn);
      scheduledStart.setHours(this.parseTimeToHours(schedule.startTime), 0, 0, 0);
      
      if (summary.firstPunchIn > scheduledStart) {
        summary.lateMinutes = Math.floor((summary.firstPunchIn.getTime() - scheduledStart.getTime()) / (1000 * 60));
      }
    }

    // Round to 2 decimal places
    summary.totalHours = Math.round(summary.totalHours * 100) / 100;
    summary.regularHours = Math.round(summary.regularHours * 100) / 100;
    summary.overtime = Math.round(summary.overtime * 100) / 100;

    return summary;
  }

  private parseTimeToHours(timeString: string): number {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours + (minutes / 60);
  }
}

export const adminService = new AdminService();