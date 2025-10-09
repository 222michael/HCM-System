import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  getDocs, 
  getDoc,
  query, 
  where, 
  orderBy, 
  limit,
  onSnapshot,
  Timestamp,
  serverTimestamp,
  // QuerySnapshot,
  // DocumentData
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { logFirestoreOperation, logPunchState } from './punchDebug';

// Helper function to get today's date in YYYY-MM-DD format
export function getTodayDate(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Calculate hours between two dates
export function calculateHours(startTime: Date, endTime: Date): number {
  const diffMs = endTime.getTime() - startTime.getTime();
  return diffMs / (1000 * 60 * 60);
}

// Calculate night differential hours (10 PM - 6 AM)
export function calculateNightDiffHours(punchIn: Date, punchOut: Date): number {
  let nightHours = 0;
  const current = new Date(punchIn);
  
  while (current < punchOut) {
    const hour = current.getHours();
    if (hour >= 22 || hour < 6) {
      nightHours += 1/60; // Add 1 minute
    }
    current.setMinutes(current.getMinutes() + 1);
  }
  
  return nightHours;
}

// Calculate late minutes
export function calculateLateMinutes(punchInTime: Date, scheduledStart: string): number {
  const scheduled = new Date(punchInTime);
  const [hours, minutes] = scheduledStart.split(':');
  scheduled.setHours(parseInt(hours), parseInt(minutes), 0, 0);
  
  if (punchInTime > scheduled) {
    const diffMs = punchInTime.getTime() - scheduled.getTime();
    return Math.floor(diffMs / (1000 * 60));
  }
  return 0;
}

// Calculate undertime minutes
export function calculateUndertimeMinutes(punchOutTime: Date, scheduledEnd: string): number {
  const scheduled = new Date(punchOutTime);
  const [hours, minutes] = scheduledEnd.split(':');
  scheduled.setHours(parseInt(hours), parseInt(minutes), 0, 0);
  
  if (punchOutTime < scheduled) {
    const diffMs = scheduled.getTime() - punchOutTime.getTime();
    return Math.floor(diffMs / (1000 * 60));
  }
  return 0;
}

// Format date for display
export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric' 
  });
}

// Debounce function
export function debounce<T extends (...args: any[]) => any>(
  func: T, 
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Firestore Collections
export const COLLECTIONS = {
  USERS: 'users',
  ATTENDANCE: 'attendance',
  PUNCHES: 'punches'
} as const;

// User profile interface matching requirements
export interface FirestoreUser {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'employee' | 'admin';
  employeeId: string;
  shift: {
    start: string;
    end: string;
  };
  status: 'active' | 'inactive';
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
}

// Attendance record interface matching requirements
export interface FirestoreAttendance {
  attendanceId?: string;
  userId: string;
  employeeId: string;
  employeeName: string;
  date: string;
  punchIn: Timestamp | Date | null;
  punchOut: Timestamp | Date | null;
  status: 'punched-in' | 'punched-out' | 'absent';
  regularHours: number;
  overtimeHours: number;
  nightDiffHours: number;
  lateMinutes: number;
  undertimeMinutes: number;
  totalHours: number;
  notes: string;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
}

// Punch record interface matching requirements
export interface FirestorePunch {
  punchId?: string;
  userId: string;
  attendanceId?: string;
  employeeName: string;
  date: string;
  type: 'in' | 'out';
  timestamp: Timestamp | Date;
  createdAt: Timestamp | Date;
}

// Create user document
export async function createUser(userData: Omit<FirestoreUser, 'userId' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.USERS), {
    ...userData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return docRef.id;
}

// Get user by ID
export async function getUserById(userId: string): Promise<FirestoreUser | null> {
  const docRef = doc(db, COLLECTIONS.USERS, userId);
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    return {
      userId: docSnap.id,
      ...docSnap.data(),
      createdAt: docSnap.data().createdAt?.toDate() || new Date(),
      updatedAt: docSnap.data().updatedAt?.toDate() || new Date()
    } as FirestoreUser;
  }
  return null;
}

// Get user by email
export async function getUserByEmail(email: string): Promise<FirestoreUser | null> {
  const q = query(
    collection(db, COLLECTIONS.USERS),
    where('email', '==', email),
    limit(1)
  );
  
  const querySnapshot = await getDocs(q);
  if (!querySnapshot.empty) {
    const doc = querySnapshot.docs[0];
    return {
      userId: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    } as FirestoreUser;
  }
  return null;
}

// Create attendance record
export async function createAttendanceRecord(
  userId: string, 
  userProfile: FirestoreUser
): Promise<string> {
  logFirestoreOperation('attendance', 'create', undefined, {
    userId,
    employeeId: userProfile.employeeId,
    date: getTodayDate()
  });

  const attendanceData = {
    userId,
    employeeId: userProfile.employeeId,
    employeeName: `${userProfile.firstName} ${userProfile.lastName}`,
    date: getTodayDate(),
    punchIn: serverTimestamp(),
    punchOut: null,
    status: 'punched-in',
    regularHours: 0,
    overtimeHours: 0,
    nightDiffHours: 0,
    lateMinutes: 0,
    undertimeMinutes: 0,
    totalHours: 0,
    notes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  const docRef = await addDoc(collection(db, COLLECTIONS.ATTENDANCE), attendanceData);
  
  logFirestoreOperation('attendance', 'created', docRef.id);
  
  return docRef.id;
}

// Create punch record
export async function createPunchRecord(
  userId: string,
  employeeName: string,
  type: 'in' | 'out',
  attendanceId?: string
): Promise<string> {
  logFirestoreOperation('punches', 'create', undefined, {
    userId,
    type,
    attendanceId,
    date: getTodayDate()
  });

  const punchData = {
    userId,
    attendanceId,
    employeeName,
    date: getTodayDate(),
    type,
    timestamp: serverTimestamp(),
    createdAt: serverTimestamp()
  };

  const docRef = await addDoc(collection(db, COLLECTIONS.PUNCHES), punchData);
  
  logFirestoreOperation('punches', 'created', docRef.id);
  
  return docRef.id;
}

// Update punch record
export async function updatePunchRecord(
  punchId: string,
  updates: Partial<Pick<FirestorePunch, 'timestamp' | 'type'>>
): Promise<void> {
  const updateData = {
    ...updates,
    timestamp: updates.timestamp ? 
      (updates.timestamp instanceof Date ? Timestamp.fromDate(updates.timestamp) : updates.timestamp) 
      : undefined,
    updatedAt: serverTimestamp()
  };
  
  // Remove undefined values
  Object.keys(updateData).forEach(key => {
    if (updateData[key as keyof typeof updateData] === undefined) {
      delete updateData[key as keyof typeof updateData];
    }
  });

  await updateDoc(doc(db, COLLECTIONS.PUNCHES, punchId), updateData);
}

// Delete punch record
export async function deletePunchRecord(punchId: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTIONS.PUNCHES, punchId));
}

// Update attendance record
export async function updateAttendanceRecord(
  attendanceId: string,
  updates: Partial<Pick<FirestoreAttendance, 'punchIn' | 'punchOut' | 'regularHours' | 'overtimeHours' | 'nightDiffHours' | 'lateMinutes' | 'undertimeMinutes' | 'totalHours' | 'status' | 'notes'>>
): Promise<void> {
  const updateData = {
    ...updates,
    punchIn: updates.punchIn ? 
      (updates.punchIn instanceof Date ? Timestamp.fromDate(updates.punchIn) : updates.punchIn) 
      : undefined,
    punchOut: updates.punchOut ? 
      (updates.punchOut instanceof Date ? Timestamp.fromDate(updates.punchOut) : updates.punchOut) 
      : undefined,
    updatedAt: serverTimestamp()
  };
  
  // Remove undefined values
  Object.keys(updateData).forEach(key => {
    if (updateData[key as keyof typeof updateData] === undefined) {
      delete updateData[key as keyof typeof updateData];
    }
  });

  await updateDoc(doc(db, COLLECTIONS.ATTENDANCE, attendanceId), updateData);
}

// Delete attendance record
export async function deleteAttendanceRecord(attendanceId: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTIONS.ATTENDANCE, attendanceId));
}

// Get punch records for a specific attendance record
export async function getPunchRecordsForAttendance(attendanceId: string): Promise<FirestorePunch[]> {
  const q = query(
    collection(db, COLLECTIONS.PUNCHES),
    where('attendanceId', '==', attendanceId),
    orderBy('timestamp', 'asc')
  );

  const querySnapshot = await getDocs(q);
  const punches: FirestorePunch[] = [];
  querySnapshot.forEach((doc) => {
    const data = doc.data();
    punches.push({
      punchId: doc.id,
      ...data,
      timestamp: data.timestamp?.toDate() || new Date(),
      createdAt: data.createdAt?.toDate() || new Date()
    } as FirestorePunch);
  });
  return punches;
}

// Get today's attendance record for user
export async function getTodaysAttendance(userId: string): Promise<FirestoreAttendance | null> {
  const q = query(
    collection(db, COLLECTIONS.ATTENDANCE),
    where('userId', '==', userId),
    where('date', '==', getTodayDate()),
    limit(1)
  );

  const querySnapshot = await getDocs(q);
  if (!querySnapshot.empty) {
    const doc = querySnapshot.docs[0];
    return {
      attendanceId: doc.id,
      ...doc.data(),
      punchIn: doc.data().punchIn?.toDate() || null,
      punchOut: doc.data().punchOut?.toDate() || null,
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    } as FirestoreAttendance;
  }
  return null;
}

// Update attendance record for punch out
export async function updateAttendanceForPunchOut(
  attendanceId: string,
  userProfile: FirestoreUser,
  punchInTime: Date
): Promise<void> {
  logFirestoreOperation('attendance', 'update_for_punch_out', attendanceId, {
    punchInTime: punchInTime.toISOString()
  });

  const punchOutTime = new Date();
  const totalHours = calculateHours(punchInTime, punchOutTime);
  const regularHours = Math.min(totalHours, 8);
  const overtimeHours = Math.max(0, totalHours - 8);
  const nightDiffHours = calculateNightDiffHours(punchInTime, punchOutTime);
  const lateMinutes = calculateLateMinutes(punchInTime, userProfile.shift.start);
  const undertimeMinutes = calculateUndertimeMinutes(punchOutTime, userProfile.shift.end);

  const updateData = {
    punchOut: serverTimestamp(),
    status: 'punched-out',
    totalHours,
    regularHours,
    overtimeHours,
    nightDiffHours,
    lateMinutes,
    undertimeMinutes,
    updatedAt: serverTimestamp()
  };

  logPunchState('CALCULATED_HOURS', {
    totalHours,
    regularHours,
    overtimeHours,
    nightDiffHours,
    lateMinutes,
    undertimeMinutes
  });

  await updateDoc(doc(db, COLLECTIONS.ATTENDANCE, attendanceId), updateData);
  
  logFirestoreOperation('attendance', 'updated', attendanceId);
}

// Real-time listener for today's punches
export function listenToTodaysPunches(
  userId: string,
  callback: (punches: FirestorePunch[]) => void
): () => void {
  const q = query(
    collection(db, COLLECTIONS.PUNCHES),
    where('userId', '==', userId),
    where('date', '==', getTodayDate()),
    orderBy('timestamp', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const punches: FirestorePunch[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      punches.push({
        punchId: doc.id,
        ...data,
        timestamp: data.timestamp?.toDate() || new Date(),
        createdAt: data.createdAt?.toDate() || new Date()
      } as FirestorePunch);
    });
    callback(punches);
  });
}

// Real-time listener for today's attendance status
export function listenToTodaysAttendance(
  userId: string,
  callback: (attendance: FirestoreAttendance | null) => void
): () => void {
  logFirestoreOperation('attendance', 'listen_todays_attendance', undefined, { userId });

  const q = query(
    collection(db, COLLECTIONS.ATTENDANCE),
    where('userId', '==', userId),
    where('date', '==', getTodayDate())
  );

  return onSnapshot(q, (snapshot) => {
    if (!snapshot.empty) {
      const doc = snapshot.docs[0];
      const data = doc.data();
      
      logPunchState('ATTENDANCE_LISTENER_UPDATE', {
        attendanceId: doc.id,
        status: data.status,
        hasPunchIn: !!data.punchIn,
        hasPunchOut: !!data.punchOut
      });
      
      callback({
        attendanceId: doc.id,
        ...data,
        punchIn: data.punchIn?.toDate() || null,
        punchOut: data.punchOut?.toDate() || null,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      } as FirestoreAttendance);
    } else {
      logPunchState('ATTENDANCE_LISTENER_UPDATE', { status: 'NO_ATTENDANCE' });
      callback(null);
    }
  });
}

// Get weekly history
export async function getWeeklyHistory(userId: string): Promise<FirestoreAttendance[]> {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

  const q = query(
    collection(db, COLLECTIONS.ATTENDANCE),
    where('userId', '==', userId),
    where('date', '>=', sevenDaysAgoStr),
    orderBy('date', 'desc')
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    attendanceId: doc.id,
    ...doc.data(),
    punchIn: doc.data().punchIn?.toDate() || null,
    punchOut: doc.data().punchOut?.toDate() || null,
    createdAt: doc.data().createdAt?.toDate() || new Date(),
    updatedAt: doc.data().updatedAt?.toDate() || new Date()
  })) as FirestoreAttendance[];
}

// Get all employees for admin
export async function getAllEmployees(): Promise<FirestoreUser[]> {
  const q = query(
    collection(db, COLLECTIONS.USERS),
    where('role', '==', 'employee'),
    orderBy('firstName', 'asc')
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    userId: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate() || new Date(),
    updatedAt: doc.data().updatedAt?.toDate() || new Date()
  })) as FirestoreUser[];
}

// Get today's attendance for all employees (admin)
export async function getTodaysAttendanceForAllEmployees(): Promise<FirestoreAttendance[]> {
  const q = query(
    collection(db, COLLECTIONS.ATTENDANCE),
    where('date', '==', getTodayDate()),
    orderBy('createdAt', 'desc')
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    attendanceId: doc.id,
    ...doc.data(),
    punchIn: doc.data().punchIn?.toDate() || null,
    punchOut: doc.data().punchOut?.toDate() || null,
    createdAt: doc.data().createdAt?.toDate() || new Date(),
    updatedAt: doc.data().updatedAt?.toDate() || new Date()
  })) as FirestoreAttendance[];
}

// Real-time listener for all employees (admin)
export function listenToAllEmployees(
  callback: (employees: FirestoreUser[]) => void
): () => void {
  const q = query(
    collection(db, COLLECTIONS.USERS),
    where('role', '==', 'employee'),
    orderBy('firstName', 'asc')
  );

  return onSnapshot(q, (snapshot) => {
    const employees: FirestoreUser[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      employees.push({
        userId: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      } as FirestoreUser);
    });
    callback(employees);
  });
}

// Real-time listener for all today's attendance records (admin)
export function listenToTodaysAllAttendance(
  callback: (attendanceRecords: FirestoreAttendance[]) => void
): () => void {
  const q = query(
    collection(db, COLLECTIONS.ATTENDANCE),
    where('date', '==', getTodayDate()),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const attendanceRecords: FirestoreAttendance[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      attendanceRecords.push({
        attendanceId: doc.id,
        ...data,
        punchIn: data.punchIn?.toDate() || null,
        punchOut: data.punchOut?.toDate() || null,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      } as FirestoreAttendance);
    });
    callback(attendanceRecords);
  });
}

// Get weekly chart data for employee dashboard
export async function getWeeklyChartData(userId: string): Promise<{
  day: string;
  regular: number;
  overtime: number;
  nightDiff: number;
  total: number;
  // Additional fields for table view
  date: string;
  late: number;
  undertime: number;
}[]> {
  console.log('[getWeeklyChartData] Starting for userId:', userId);
  
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6); // Get last 7 days including today
    const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];
    
    console.log('[getWeeklyChartData] Querying from date:', sevenDaysAgoStr);
    
    // Make ONE query for all days instead of 7 separate queries
    const q = query(
      collection(db, COLLECTIONS.ATTENDANCE),
      where('userId', '==', userId),
      where('date', '>=', sevenDaysAgoStr),
      orderBy('date', 'asc')
    );
    
    console.log('[getWeeklyChartData] Executing query...');
    const querySnapshot = await getDocs(q);
    console.log('[getWeeklyChartData] Query returned', querySnapshot.size, 'documents');
    
    // Create a map of date to attendance data
    const attendanceMap = new Map<string, any>();
    querySnapshot.forEach(doc => {
      const data = doc.data();
      console.log('[getWeeklyChartData] Document data:', { date: data.date, hours: data.regularHours });
      attendanceMap.set(data.date, data);
    });
    
    // Build weekly data array
    const weeklyData = [];
    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(sevenDaysAgo);
      currentDate.setDate(sevenDaysAgo.getDate() + i);
      const dateStr = currentDate.toISOString().split('T')[0];
      
      const data = attendanceMap.get(dateStr);
      const regular = data?.regularHours || 0;
      const overtime = data?.overtimeHours || 0;
      const nightDiff = data?.nightDiffHours || 0;
      
      weeklyData.push({
        day: currentDate.toLocaleDateString('en-US', { weekday: 'short' }),
        date: currentDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        regular,
        overtime,
        nightDiff,
        total: regular + overtime + nightDiff,
        late: data?.lateMinutes || 0,
        undertime: data?.undertimeMinutes || 0
      });
    }
    
    console.log('[getWeeklyChartData] Returning weekly data:', weeklyData);
    return weeklyData;
  } catch (error) {
    console.error('[getWeeklyChartData] Error fetching weekly chart data:', error);
    console.error('[getWeeklyChartData] Error details:', {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
    
    // Return empty data instead of throwing
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const weeklyData = [];
    
    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(sevenDaysAgo);
      currentDate.setDate(sevenDaysAgo.getDate() + i);
      
      weeklyData.push({
        day: currentDate.toLocaleDateString('en-US', { weekday: 'short' }),
        date: currentDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        regular: 0,
        overtime: 0,
        nightDiff: 0,
        total: 0,
        late: 0,
        undertime: 0
      });
    }
    
    console.log('[getWeeklyChartData] Returning empty weekly data');
    return weeklyData;
  }
}

// Get monthly chart data for employee dashboard
export async function getMonthlyChartData(userId: string): Promise<{
  month: string;
  hours: number;
  target: number;
  efficiency: number;
}[]> {
  console.log('[getMonthlyChartData] Starting for userId:', userId);
  
  try {
    // Get last 6 months of data aggregated by month
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1); // Start from first day of month
    const sixMonthsAgoStr = sixMonthsAgo.toISOString().split('T')[0];
    
    console.log('[getMonthlyChartData] Querying from date:', sixMonthsAgoStr);
    
    const q = query(
      collection(db, COLLECTIONS.ATTENDANCE),
      where('userId', '==', userId),
      where('date', '>=', sixMonthsAgoStr),
      orderBy('date', 'asc')
    );
    
    console.log('[getMonthlyChartData] Executing query...');
    const querySnapshot = await getDocs(q);
    console.log('[getMonthlyChartData] Query returned', querySnapshot.size, 'documents');
    
    // Group by month
    const monthlyMap = new Map<string, { hours: number; count: number }>();
    
    querySnapshot.forEach(doc => {
      const data = doc.data();
      const date = new Date(data.date + 'T00:00:00');
      const monthKey = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      
      const totalHours = (data.regularHours || 0) + (data.overtimeHours || 0);
      
      console.log('[getMonthlyChartData] Processing document:', { 
        date: data.date, 
        monthKey, 
        totalHours 
      });
      
      if (monthlyMap.has(monthKey)) {
        const existing = monthlyMap.get(monthKey)!;
        monthlyMap.set(monthKey, {
          hours: existing.hours + totalHours,
          count: existing.count + 1
        });
      } else {
        monthlyMap.set(monthKey, { hours: totalHours, count: 1 });
      }
    });
    
    // Generate monthly data for last 6 months
    const monthlyData = [];
    for (let i = 0; i < 6; i++) {
      const currentDate = new Date();
      currentDate.setMonth(currentDate.getMonth() - (5 - i));
      const monthKey = currentDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      
      const data = monthlyMap.get(monthKey);
      const hours = data?.hours || 0;
      const target = 160; // 8 hours * 20 working days
      const efficiency = target > 0 ? Math.round((hours / target) * 100) : 0;
      
      monthlyData.push({
        month: currentDate.toLocaleDateString('en-US', { month: 'short' }),
        hours: Math.round(hours),
        target,
        efficiency
      });
    }
    
    console.log('[getMonthlyChartData] Returning monthly data:', monthlyData);
    return monthlyData;
  } catch (error) {
    console.error('[getMonthlyChartData] Error fetching monthly chart data:', error);
    console.error('[getMonthlyChartData] Error details:', {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
    
    // Return empty data instead of throwing
    const monthlyData = [];
    for (let i = 0; i < 6; i++) {
      const currentDate = new Date();
      currentDate.setMonth(currentDate.getMonth() - (5 - i));
      
      monthlyData.push({
        month: currentDate.toLocaleDateString('en-US', { month: 'short' }),
        hours: 0,
        target: 160,
        efficiency: 0
      });
    }
    
    console.log('[getMonthlyChartData] Returning empty monthly data');
    return monthlyData;
  }
}