import { 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  getDocs, 
  doc, 
  getDoc,
  setDoc,
  Timestamp 
} from 'firebase/firestore';
import { db } from '../config/firebase';

export interface AttendanceRecord {
  id?: string;
  userId: string;
  timestamp: Date;
  punchType: 'in' | 'out';
  date: string; // YYYY-MM-DD format
  createdAt: Date;
}

export interface DailySummary {
  id?: string;
  userId: string;
  date: string; // YYYY-MM-DD format
  totalHours: number;
  regularHours: number;
  overtime: number;
  nightDifferential: number;
  lateMinutes: number;
  undertimeMinutes: number;
  firstPunchIn: Date | null;
  lastPunchOut: Date | null;
  calculatedAt: Date;
}

class AttendanceService {
  // Get today's date in YYYY-MM-DD format
  private getTodayString(): string {
    return new Date().toISOString().split('T')[0];
  }

  // Add a punch record
  async addPunch(userId: string, punchType: 'in' | 'out'): Promise<string> {
    const now = new Date();
    const dateString = this.getTodayString();

    const punchData: Omit<AttendanceRecord, 'id'> = {
      userId,
      timestamp: now,
      punchType,
      date: dateString,
      createdAt: now
    };

    const docRef = await addDoc(collection(db, 'attendance'), {
      ...punchData,
      timestamp: Timestamp.fromDate(now),
      createdAt: Timestamp.fromDate(now)
    });

    return docRef.id;
  }

  // Get today's punches for a user
  async getTodaysPunches(userId: string): Promise<AttendanceRecord[]> {
    const dateString = this.getTodayString();
    
    const q = query(
      collection(db, 'attendance'),
      where('userId', '==', userId),
      where('date', '==', dateString),
      orderBy('timestamp', 'asc')
    );

    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      timestamp: doc.data().timestamp.toDate(),
      createdAt: doc.data().createdAt.toDate()
    })) as AttendanceRecord[];
  }

  // Get punches for a specific date range
  async getPunchesInRange(userId: string, startDate: string, endDate: string): Promise<AttendanceRecord[]> {
    const q = query(
      collection(db, 'attendance'),
      where('userId', '==', userId),
      where('date', '>=', startDate),
      where('date', '<=', endDate),
      orderBy('date', 'asc'),
      orderBy('timestamp', 'asc')
    );

    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      timestamp: doc.data().timestamp.toDate(),
      createdAt: doc.data().createdAt.toDate()
    })) as AttendanceRecord[];
  }

  // Check if user is currently punched in
  async isUserPunchedIn(userId: string): Promise<boolean> {
    const todaysPunches = await this.getTodaysPunches(userId);
    
    if (todaysPunches.length === 0) return false;
    
    // Get the last punch of the day
    const lastPunch = todaysPunches[todaysPunches.length - 1];
    return lastPunch.punchType === 'in';
  }

  // Get today's daily summary
  async getTodaysSummary(userId: string): Promise<DailySummary | null> {
    const dateString = this.getTodayString();
    
    const docRef = doc(db, 'dailySummary', `${userId}_${dateString}`);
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

  // Calculate and save daily summary
  async calculateDailySummary(userId: string, userSchedule: { startTime: string; endTime: string }): Promise<DailySummary> {
    const dateString = this.getTodayString();
    const punches = await this.getTodaysPunches(userId);
    
    // Initialize summary
    const summary: Omit<DailySummary, 'id'> = {
      userId,
      date: dateString,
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
      // Save empty summary
      await setDoc(doc(db, 'dailySummary', `${userId}_${dateString}`), {
        ...summary,
        calculatedAt: Timestamp.fromDate(summary.calculatedAt)
      });
      return { id: `${userId}_${dateString}`, ...summary };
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
      summary.totalHours = totalMs / (1000 * 60 * 60); // Convert to hours

      // Calculate regular and overtime hours
      const scheduleStart = this.parseTime(userSchedule.startTime);
      const scheduleEnd = this.parseTime(userSchedule.endTime);
      const scheduledHours = scheduleEnd - scheduleStart;

      if (summary.totalHours <= scheduledHours) {
        summary.regularHours = summary.totalHours;
      } else {
        summary.regularHours = scheduledHours;
        summary.overtime = summary.totalHours - scheduledHours;
      }

      // Calculate night differential (10 PM to 6 AM)
      summary.nightDifferential = this.calculateNightDifferential(summary.firstPunchIn, summary.lastPunchOut);

      // Calculate late arrival
      const scheduledStartTime = new Date(summary.firstPunchIn);
      scheduledStartTime.setHours(scheduleStart, 0, 0, 0);
      
      if (summary.firstPunchIn > scheduledStartTime) {
        summary.lateMinutes = Math.floor((summary.firstPunchIn.getTime() - scheduledStartTime.getTime()) / (1000 * 60));
      }

      // Calculate undertime
      const scheduledEndTime = new Date(summary.lastPunchOut);
      scheduledEndTime.setHours(scheduleEnd, 0, 0, 0);
      
      if (summary.lastPunchOut < scheduledEndTime) {
        summary.undertimeMinutes = Math.floor((scheduledEndTime.getTime() - summary.lastPunchOut.getTime()) / (1000 * 60));
      }
    }

    // Round hours to 2 decimal places
    summary.totalHours = Math.round(summary.totalHours * 100) / 100;
    summary.regularHours = Math.round(summary.regularHours * 100) / 100;
    summary.overtime = Math.round(summary.overtime * 100) / 100;
    summary.nightDifferential = Math.round(summary.nightDifferential * 100) / 100;

    // Save summary to Firestore
    await setDoc(doc(db, 'dailySummary', `${userId}_${dateString}`), {
      ...summary,
      firstPunchIn: summary.firstPunchIn ? Timestamp.fromDate(summary.firstPunchIn) : null,
      lastPunchOut: summary.lastPunchOut ? Timestamp.fromDate(summary.lastPunchOut) : null,
      calculatedAt: Timestamp.fromDate(summary.calculatedAt)
    });

    return { id: `${userId}_${dateString}`, ...summary };
  }

  // Helper function to parse time string (HH:MM) to hour number
  private parseTime(timeString: string): number {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours + (minutes / 60);
  }

  // Calculate night differential hours between two dates
  private calculateNightDifferential(startTime: Date, endTime: Date): number {
    let nightHours = 0;
    const current = new Date(startTime);
    
    while (current < endTime) {
      const hour = current.getHours();
      
      // Night differential is between 22:00 (10 PM) and 06:00 (6 AM)
      if (hour >= 22 || hour < 6) {
        nightHours += 1/60; // Add 1 minute in hours
      }
      
      current.setMinutes(current.getMinutes() + 1);
    }
    
    return nightHours;
  }

  // Get weekly summary for a user
  async getWeeklySummary(userId: string, startDate: string, endDate: string): Promise<DailySummary[]> {
    const summaries: DailySummary[] = [];
    const current = new Date(startDate);
    const end = new Date(endDate);

    while (current <= end) {
      const dateString = current.toISOString().split('T')[0];
      const summary = await this.getTodaysSummary(userId);
      
      if (summary) {
        summaries.push(summary);
      } else {
        // Create empty summary for missing days
        summaries.push({
          userId,
          date: dateString,
          totalHours: 0,
          regularHours: 0,
          overtime: 0,
          nightDifferential: 0,
          lateMinutes: 0,
          undertimeMinutes: 0,
          firstPunchIn: null,
          lastPunchOut: null,
          calculatedAt: new Date()
        });
      }
      
      current.setDate(current.getDate() + 1);
    }

    return summaries;
  }
}

export const attendanceService = new AttendanceService();