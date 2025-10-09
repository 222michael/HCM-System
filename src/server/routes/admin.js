const express = require('express');
const { db } = require('../config/firebase');
const { verifyToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All admin routes require authentication and admin role
router.use(verifyToken);
router.use(requireAdmin);

// Get all employees
router.get('/employees', async (req, res) => {
  try {
    const usersQuery = db.collection('users').orderBy('fullName', 'asc');
    const usersSnapshot = await usersQuery.get();
    
    const employees = usersSnapshot.docs.map(doc => ({
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate().toISOString()
    }));

    res.json({
      employees,
      count: employees.length
    });

  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({
      error: 'Failed to fetch employees',
      message: 'An error occurred while fetching employees'
    });
  }
});

// Get employee summary dashboard
router.get('/dashboard/summary', async (req, res) => {
  try {
    const employees = await getAllEmployees();
    const today = new Date().toISOString().split('T')[0];
    
    const employeeSummaries = [];

    for (const employee of employees) {
      try {
        // Get today's summary
        const todaySummary = await getDailySummaryByDate(employee.uid, today);
        
        // Get current punch status
        const isPunchedIn = await isUserPunchedIn(employee.uid);
        
        // Get today's punches for last punch time
        const todaysPunches = await getTodaysPunches(employee.uid);
        const lastPunchTime = todaysPunches.length > 0 
          ? todaysPunches[todaysPunches.length - 1].punchIn || todaysPunches[todaysPunches.length - 1].punchOut
          : null;

        // Determine today's status
        let todayStatus = 'absent';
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
        
        const weeklySummaries = await getWeeklySummary(employee.uid, weekStartString, today);
        const weeklyHours = weeklySummaries.reduce((sum, summary) => sum + summary.totalHours, 0);

        employeeSummaries.push({
          userProfile: employee,
          todayStatus,
          todayHours: todaySummary?.totalHours || 0,
          weeklyHours,
          lastPunchTime: lastPunchTime?.toISOString(),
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

    res.json({
      employeeSummaries,
      date: today,
      totalEmployees: employees.length
    });

  } catch (error) {
    console.error('Dashboard summary error:', error);
    res.status(500).json({
      error: 'Failed to fetch dashboard summary',
      message: 'An error occurred while fetching dashboard summary'
    });
  }
});

// Get daily report for all employees
router.get('/reports/daily/:date', async (req, res) => {
  try {
    const { date } = req.params;
    const employees = await getAllEmployees();
    
    const employeeReports = [];
    let totalHours = 0;
    let presentEmployees = 0;
    let lateEmployees = 0;
    let overtimeHours = 0;

    for (const employee of employees) {
      try {
        const summary = await getDailySummaryByDate(employee.uid, date);
        
        if (summary) {
          employeeReports.push(summary);
          totalHours += summary.totalHours;
          overtimeHours += summary.overtime;
          
          if (summary.totalHours > 0) {
            presentEmployees++;
          }
          
          if (summary.lateMinutes > 0) {
            lateEmployees++;
          }
        } else {
          // Add empty summary for absent employees
          employeeReports.push({
            userId: employee.uid,
            date,
            totalHours: 0,
            regularHours: 0,
            overtime: 0,
            nightDifferential: 0,
            lateMinutes: 0,
            undertimeMinutes: 0,
            firstPunchIn: null,
            lastPunchOut: null
          });
        }
      } catch (error) {
        console.error(`Failed to get report for employee ${employee.uid}:`, error);
      }
    }

    const report = {
      date,
      totalEmployees: employees.length,
      presentEmployees,
      totalHours,
      averageHours: presentEmployees > 0 ? totalHours / presentEmployees : 0,
      lateEmployees,
      overtimeHours,
      employeeReports
    };

    res.json({
      report
    });

  } catch (error) {
    console.error('Daily report error:', error);
    res.status(500).json({
      error: 'Failed to generate daily report',
      message: 'An error occurred while generating daily report'
    });
  }
});

// Get weekly reports
router.get('/reports/weekly/:startDate/:endDate', async (req, res) => {
  try {
    const { startDate, endDate } = req.params;
    
    // Generate date range
    const dates = [];
    const currentDate = new Date(startDate);
    const end = new Date(endDate);
    
    while (currentDate <= end) {
      dates.push(currentDate.toISOString().split('T')[0]);
      currentDate.setDate(currentDate.getDate() + 1);
    }

    const reports = [];
    
    for (const date of dates) {
      const employees = await getAllEmployees();
      let totalHours = 0;
      let presentEmployees = 0;
      let lateEmployees = 0;
      let overtimeHours = 0;

      for (const employee of employees) {
        try {
          const summary = await getDailySummaryByDate(employee.uid, date);
          
          if (summary) {
            totalHours += summary.totalHours;
            overtimeHours += summary.overtime;
            
            if (summary.totalHours > 0) {
              presentEmployees++;
            }
            
            if (summary.lateMinutes > 0) {
              lateEmployees++;
            }
          }
        } catch (error) {
          console.error(`Failed to get summary for employee ${employee.uid} on ${date}:`, error);
        }
      }

      reports.push({
        date,
        totalEmployees: employees.length,
        presentEmployees,
        totalHours,
        averageHours: presentEmployees > 0 ? totalHours / presentEmployees : 0,
        lateEmployees,
        overtimeHours,
        employeeReports: [] // Not including individual reports for weekly view
      });
    }

    res.json({
      reports,
      startDate,
      endDate,
      totalDays: dates.length
    });

  } catch (error) {
    console.error('Weekly reports error:', error);
    res.status(500).json({
      error: 'Failed to generate weekly reports',
      message: 'An error occurred while generating weekly reports'
    });
  }
});

// Edit punch record
router.put('/punch/:punchId', async (req, res) => {
  try {
    const { punchId } = req.params;
    const { punchIn, punchOut } = req.body;

    if (!punchIn && !punchOut) {
      return res.status(400).json({
        error: 'Validation failed',
        message: 'At least punchIn or punchOut time must be provided'
      });
    }

    const punchDoc = await db.collection('attendance').doc(punchId).get();
    
    if (!punchDoc.exists) {
      return res.status(404).json({
        error: 'Punch record not found',
        message: 'The specified punch record does not exist'
      });
    }

    const updates = { updatedAt: new Date() };
    const punchData = punchDoc.data();
    
    if (punchIn) {
      updates.punchIn = new Date(punchIn);
    }
    
    if (punchOut) {
      updates.punchOut = new Date(punchOut);
    }

    // Recalculate time if both punch in and out are available
    const finalPunchIn = updates.punchIn || punchData.punchIn?.toDate();
    const finalPunchOut = updates.punchOut || punchData.punchOut?.toDate();
    
    if (finalPunchIn && finalPunchOut) {
      const totalHours = Math.max(0, (finalPunchOut.getTime() - finalPunchIn.getTime()) / (1000 * 60 * 60));
      updates.totalHours = totalHours;
      updates.regularHours = Math.min(totalHours, 8);
      updates.overtime = Math.max(0, totalHours - 8);
      
      // Recalculate late minutes
      const workStart = new Date(finalPunchIn);
      workStart.setHours(9, 0, 0, 0);
      updates.lateMinutes = finalPunchIn > workStart 
        ? Math.round((finalPunchIn.getTime() - workStart.getTime()) / (1000 * 60))
        : 0;
    }

    await punchDoc.ref.update(updates);

    // Recalculate daily summary
    await recalculateDailySummary(punchData.userId, punchData.date);

    res.json({
      message: 'Punch record updated successfully',
      punchId
    });

  } catch (error) {
    console.error('Edit punch error:', error);
    res.status(500).json({
      error: 'Failed to edit punch record',
      message: 'An error occurred while editing punch record'
    });
  }
});

// Delete punch record
router.delete('/punch/:punchId', async (req, res) => {
  try {
    const { punchId } = req.params;

    const punchDoc = await db.collection('attendance').doc(punchId).get();
    
    if (!punchDoc.exists) {
      return res.status(404).json({
        error: 'Punch record not found',
        message: 'The specified punch record does not exist'
      });
    }

    const punchData = punchDoc.data();
    
    await punchDoc.ref.delete();

    // Recalculate daily summary
    await recalculateDailySummary(punchData.userId, punchData.date);

    res.json({
      message: 'Punch record deleted successfully',
      punchId
    });

  } catch (error) {
    console.error('Delete punch error:', error);
    res.status(500).json({
      error: 'Failed to delete punch record',
      message: 'An error occurred while deleting punch record'
    });
  }
});

// Add punch record
router.post('/punch', async (req, res) => {
  try {
    const { userId, punchTime, type } = req.body;

    if (!userId || !punchTime || !type) {
      return res.status(400).json({
        error: 'Validation failed',
        message: 'userId, punchTime, and type are required'
      });
    }

    if (!['in', 'out'].includes(type)) {
      return res.status(400).json({
        error: 'Validation failed',
        message: 'type must be either "in" or "out"'
      });
    }

    const punchDateTime = new Date(punchTime);
    const date = punchDateTime.toISOString().split('T')[0];

    const punchRecord = {
      userId,
      date,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    if (type === 'in') {
      punchRecord.punchIn = punchDateTime;
      punchRecord.punchOut = null;
    } else {
      // For punch out, we need to find the corresponding punch in
      // For simplicity, we'll create a complete record
      punchRecord.punchIn = punchDateTime;
      punchRecord.punchOut = punchDateTime;
      punchRecord.totalHours = 0; // Admin should edit this
    }

    const docRef = await db.collection('attendance').add(punchRecord);

    // Recalculate daily summary
    await recalculateDailySummary(userId, date);

    res.status(201).json({
      message: 'Punch record added successfully',
      punchId: docRef.id
    });

  } catch (error) {
    console.error('Add punch error:', error);
    res.status(500).json({
      error: 'Failed to add punch record',
      message: 'An error occurred while adding punch record'
    });
  }
});

// Recalculate daily summary
router.post('/recalculate/:userId/:date', async (req, res) => {
  try {
    const { userId, date } = req.params;

    await recalculateDailySummary(userId, date);

    res.json({
      message: 'Daily summary recalculated successfully',
      userId,
      date
    });

  } catch (error) {
    console.error('Recalculate summary error:', error);
    res.status(500).json({
      error: 'Failed to recalculate summary',
      message: 'An error occurred while recalculating daily summary'
    });
  }
});

// Helper functions
async function getAllEmployees() {
  const usersQuery = db.collection('users').orderBy('fullName', 'asc');
  const usersSnapshot = await usersQuery.get();
  
  return usersSnapshot.docs.map(doc => ({
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate() || new Date()
  }));
}

async function getDailySummaryByDate(userId, date) {
  const summaryDoc = await db.collection('dailySummaries')
    .doc(`${userId}_${date}`)
    .get();

  if (!summaryDoc.exists) {
    return null;
  }

  const data = summaryDoc.data();
  return {
    ...data,
    firstPunchIn: data.firstPunchIn?.toDate(),
    lastPunchOut: data.lastPunchOut?.toDate()
  };
}

async function isUserPunchedIn(userId) {
  const activePunchQuery = db.collection('attendance')
    .where('userId', '==', userId)
    .where('punchOut', '==', null)
    .limit(1);
  
  const activePunchSnapshot = await activePunchQuery.get();
  return !activePunchSnapshot.empty;
}

async function getTodaysPunches(userId) {
  const today = new Date().toISOString().split('T')[0];
  
  const punchesQuery = db.collection('attendance')
    .where('userId', '==', userId)
    .where('date', '==', today)
    .orderBy('punchIn', 'asc');
  
  const punchesSnapshot = await punchesQuery.get();
  
  return punchesSnapshot.docs.map(doc => ({
    ...doc.data(),
    punchIn: doc.data().punchIn?.toDate(),
    punchOut: doc.data().punchOut?.toDate()
  }));
}

async function getWeeklySummary(userId, startDate, endDate) {
  const summariesQuery = db.collection('dailySummaries')
    .where('userId', '==', userId)
    .where('date', '>=', startDate)
    .where('date', '<=', endDate)
    .orderBy('date', 'asc');
  
  const summariesSnapshot = await summariesQuery.get();
  
  return summariesSnapshot.docs.map(doc => doc.data());
}

async function recalculateDailySummary(userId, date) {
  try {
    // Get all punches for the date
    const punchesQuery = db.collection('attendance')
      .where('userId', '==', userId)
      .where('date', '==', date)
      .orderBy('punchIn', 'asc');
    
    const punchesSnapshot = await punchesQuery.get();
    const punches = punchesSnapshot.docs.map(doc => doc.data());

    if (punches.length === 0) {
      // Delete summary if no punches
      await db.collection('dailySummaries').doc(`${userId}_${date}`).delete();
      return;
    }

    // Calculate daily totals
    let totalHours = 0;
    let regularHours = 0;
    let overtime = 0;
    let nightDifferential = 0;
    let lateMinutes = 0;
    let undertimeMinutes = 0;
    
    const firstPunchIn = punches[0].punchIn?.toDate();
    let lastPunchOut = null;

    punches.forEach(punch => {
      if (punch.punchOut) {
        totalHours += punch.totalHours || 0;
        regularHours += punch.regularHours || 0;
        overtime += punch.overtime || 0;
        nightDifferential += punch.nightDifferential || 0;
        lateMinutes += punch.lateMinutes || 0;
        undertimeMinutes += punch.undertimeMinutes || 0;
        
        const punchOutDate = punch.punchOut.toDate();
        if (!lastPunchOut || punchOutDate > lastPunchOut) {
          lastPunchOut = punchOutDate;
        }
      }
    });

    // Create or update daily summary
    const summaryDoc = db.collection('dailySummaries').doc(`${userId}_${date}`);
    const summaryData = {
      userId,
      date,
      totalHours,
      regularHours,
      overtime,
      nightDifferential,
      lateMinutes,
      undertimeMinutes,
      firstPunchIn,
      lastPunchOut,
      updatedAt: new Date()
    };

    await summaryDoc.set(summaryData, { merge: true });

  } catch (error) {
    console.error('Recalculate daily summary error:', error);
    throw error;
  }
}

module.exports = router;