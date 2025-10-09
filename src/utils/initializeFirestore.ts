import { doc, setDoc, collection, getDocs } from 'firebase/firestore';
import { db, auth } from '../config/firebase';
import { COLLECTIONS } from './firestoreHelpers';

/**
 * Initialize Firestore database with required collections and sample data
 * This should be run once to set up the database structure
 * IMPORTANT: User must be authenticated (preferably as admin) before running this
 */
export async function initializeFirestore(): Promise<void> {
  // Check if user is authenticated
  if (!auth.currentUser) {
    throw new Error('Authentication required: You must be logged in to initialize the database. Please log in and try again.');
  }

  try {
    console.log('🔧 Initializing Firestore database...');
    console.log(`👤 Authenticated as: ${auth.currentUser.email}`);
    
    // Check if users collection exists by trying to get it
    const usersSnapshot = await getDocs(collection(db, COLLECTIONS.USERS));
    const usersExist = !usersSnapshot.empty;
    
    // Check if attendance collection exists
    const attendanceSnapshot = await getDocs(collection(db, COLLECTIONS.ATTENDANCE));
    const attendanceExists = !attendanceSnapshot.empty;
    
    // Check if punches collection exists
    const punchesSnapshot = await getDocs(collection(db, COLLECTIONS.PUNCHES));
    const punchesExist = !punchesSnapshot.empty;
    
    console.log('📊 Current database status:');
    console.log(`   Users collection: ${usersExist ? '✅ Exists' : '❌ Missing'}`);
    console.log(`   Attendance collection: ${attendanceExists ? '✅ Exists' : '❌ Missing'}`);
    console.log(`   Punches collection: ${punchesExist ? '✅ Exists' : '❌ Missing'}`);
    
    // Create sample admin user if users collection is empty
    if (!usersExist) {
      console.log('🔨 Creating sample admin user...');
      const adminUserId = 'sample-admin-user-id';
      
      const adminUserData = {
        userId: adminUserId,
        email: 'admin@company.com',
        firstName: 'System',
        lastName: 'Administrator',
        role: 'admin',
        employeeId: 'ADM001',
        shift: {
          start: '09:00',
          end: '17:00'
        },
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      await setDoc(doc(db, COLLECTIONS.USERS, adminUserId), adminUserData);
      console.log('✅ Sample admin user created');
      console.log('   Email: admin@company.com');
      console.log('   Employee ID: ADM001');
      console.log('   Note: This is a placeholder. You can now register real users.');
    }
    
    // Create sample employee user if needed
    if (!usersExist) {
      console.log('🔨 Creating sample employee user...');
      const employeeUserId = 'sample-employee-user-id';
      
      const employeeUserData = {
        userId: employeeUserId,
        email: 'employee@company.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'employee',
        employeeId: 'EMP001',
        shift: {
          start: '09:00',
          end: '17:00'
        },
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      await setDoc(doc(db, COLLECTIONS.USERS, employeeUserId), employeeUserData);
      console.log('✅ Sample employee user created');
      console.log('   Email: employee@company.com');
      console.log('   Employee ID: EMP001');
    }
    
    // Create sample attendance record if needed
    if (!attendanceExists) {
      console.log('🔨 Creating sample attendance record...');
      const today = new Date().toISOString().split('T')[0];
      
      const attendanceData = {
        userId: 'sample-employee-user-id',
        employeeId: 'EMP001',
        employeeName: 'John Doe',
        date: today,
        punchIn: new Date(),
        punchOut: null,
        status: 'punched-in',
        regularHours: 0,
        overtimeHours: 0,
        nightDiffHours: 0,
        lateMinutes: 0,
        undertimeMinutes: 0,
        totalHours: 0,
        notes: 'Sample attendance record',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      await setDoc(doc(db, COLLECTIONS.ATTENDANCE, 'sample-attendance-record'), attendanceData);
      console.log('✅ Sample attendance record created');
    }
    
    // Create sample punch record if needed
    if (!punchesExist) {
      console.log('🔨 Creating sample punch record...');
      const today = new Date().toISOString().split('T')[0];
      
      const punchData = {
        userId: 'sample-employee-user-id',
        attendanceId: 'sample-attendance-record',
        employeeName: 'John Doe',
        date: today,
        type: 'in',
        timestamp: new Date(),
        createdAt: new Date()
      };
      
      await setDoc(doc(db, COLLECTIONS.PUNCHES, 'sample-punch-record'), punchData);
      console.log('✅ Sample punch record created');
    }
    
    console.log('🎉 Firestore database initialization complete!');
    console.log('');
    console.log('📝 What to do next:');
    console.log('   1. You can now register real users through the registration form');
    console.log('   2. The sample users are just placeholders for testing');
    console.log('   3. Real users will be created when they register with Firebase Auth');
    console.log('   4. Delete sample data once you have real users if desired');
    
  } catch (error: any) {
    console.error('❌ Error initializing Firestore:', error);
    
    // Provide more helpful error messages
    if (error.code === 'permission-denied') {
      console.error('⚠️  Permission denied: You need admin privileges to initialize the database.');
      console.error('   Solution: Log in as an admin user or update your Firestore security rules.');
    } else if (error.message?.includes('Missing or insufficient permissions')) {
      console.error('⚠️  Missing permissions: Check your Firestore security rules.');
      console.error('   Make sure you are logged in with appropriate credentials.');
    }
    
    throw error;
  }
}

/**
 * Check if the database needs initialization
 * This can be run without authentication to check status
 */
export async function checkDatabaseStatus(): Promise<{
  needsInitialization: boolean;
  issues: string[];
  isAuthenticated: boolean;
}> {
  const issues: string[] = [];
  const isAuthenticated = !!auth.currentUser;
  
  if (!isAuthenticated) {
    return {
      needsInitialization: true,
      issues: ['User is not authenticated - cannot check database status safely'],
      isAuthenticated: false
    };
  }
  
  try {
    // Check users collection
    const usersSnapshot = await getDocs(collection(db, COLLECTIONS.USERS));
    if (usersSnapshot.empty) {
      issues.push('Users collection is empty or missing');
    }
    
    // Check attendance collection
    const attendanceSnapshot = await getDocs(collection(db, COLLECTIONS.ATTENDANCE));
    if (attendanceSnapshot.empty) {
      issues.push('Attendance collection is empty or missing');
    }
    
    // Check punches collection
    const punchesSnapshot = await getDocs(collection(db, COLLECTIONS.PUNCHES));
    if (punchesSnapshot.empty) {
      issues.push('Punches collection is empty or missing');
    }
    
    return {
      needsInitialization: issues.length > 0,
      issues,
      isAuthenticated: true
    };
  } catch (error: any) {
    console.error('Error checking database status:', error);
    
    // Provide more context about permission errors
    if (error.code === 'permission-denied' || error.message?.includes('Missing or insufficient permissions')) {
      issues.push('Permission denied - you may need to log in as an admin or update security rules');
    } else {
      issues.push('Unable to check database status - connection error');
    }
    
    return {
      needsInitialization: true,
      issues,
      isAuthenticated
    };
  }
}

/**
 * Helper function to run database initialization from console
 * Usage: In browser console, type: window.initializeDatabase()
 */
export function setupDatabaseInitializer() {
  if (typeof window !== 'undefined') {
    (window as any).initializeDatabase = async () => {
      try {
        console.log('🚀 Starting database initialization...');
        
        // Check authentication first
        if (!auth.currentUser) {
          console.error('❌ Authentication required!');
          console.error('   Please log in first before running database initialization.');
          console.error('   Once logged in, run this command again.');
          return;
        }
        
        await initializeFirestore();
        console.log('✅ Database initialization completed successfully!');
      } catch (error: any) {
        console.error('❌ Database initialization failed:', error);
        console.error('');
        console.error('💡 Troubleshooting tips:');
        console.error('   1. Make sure you are logged in');
        console.error('   2. Check that your Firestore security rules allow initialization');
        console.error('   3. Verify your Firebase project settings');
        console.error('   4. Check browser console for detailed error messages');
      }
    };
    
    (window as any).checkDatabase = async () => {
      try {
        const status = await checkDatabaseStatus();
        console.log('📊 Database Status Check:');
        console.log(`   Authentication: ${status.isAuthenticated ? '✅ Logged in' : '❌ Not logged in'}`);
        console.log(`   Needs initialization: ${status.needsInitialization ? '⚠️ Yes' : '✅ No'}`);
        
        if (status.issues.length > 0) {
          console.log('   Issues found:');
          status.issues.forEach(issue => console.log(`     - ${issue}`));
          
          if (!status.isAuthenticated) {
            console.log('');
            console.log('💡 Please log in first to check full database status');
          }
        } else {
          console.log('   ✅ All collections appear to be properly set up');
        }
      } catch (error) {
        console.error('❌ Database status check failed:', error);
      }
    };
    
    console.log('🔧 Database utilities loaded!');
    console.log('   Run window.checkDatabase() to check database status');
    console.log('   Run window.initializeDatabase() to initialize missing collections');
    console.log('');
    console.log('⚠️  Note: You must be logged in to use these utilities');
  }
}