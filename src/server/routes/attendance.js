const express = require('express');
const { db } = require('../config/firebase');
const { verifyToken, requireOwnershipOrAdmin } = require('../middleware/auth');

const router = express.Router();

// All attendance routes require authentication
router.use(verifyToken);

// Time calculation utility functions
const calculateTimeWorked = (punchIn, punchOut) => {
  if (!punchIn || !punchOut) return 0;
  return Math.max(0, (punchOut.getTime() - punchIn.getTime()) / (1000 * 60 * 60)); // hours
};

const calculateOvertimeAndDifferentials = (totalHours, punchIn, punchOut) => {
  const result = {
    regularHours: Math.min(totalHours, 8),
    overtime: Math.max(0, totalHours - 8),
    nightDifferential: 0,
    lateMinutes: 0,
    undertimeMinutes: 0
  };

  if (punchIn && punchOut) {
    // Calculate late minutes (assuming work starts at 9:00 AM)
    const workStart = new Date(punchIn);
    workStart.setHours(9, 0, 0, 0);
    if (punchIn > workStart) {
      result.lateMinutes = Math.round((punchIn.getTime() - workStart.getTime()) / (1000 * 60));
    }

    // Calculate undertime (assuming 8-hour workday)
    const expectedHours = 8;
    if (totalHours < expectedHours) {
      result.undertimeMinutes = Math.round((expectedHours - totalHours) * 60);
    }

    // Calculate night differential (10 PM to 6 AM gets 10% extra)
    const nightStart = 22; // 10 PM
    const nightEnd = 6; // 6 AM
    
    let nightHours = 0;
    const startHour = punchIn.getHours();
    const endHour = punchOut.getHours();
    
    if (startHour >= nightStart || startHour < nightEnd || endHour >= nightStart || endHour < nightEnd) {
      // Simplified night differential calculation
      if (startHour >= nightStart || endHour <= nightEnd) {
        nightHours = Math.min(totalHours, 2); // Max 2 hours night diff
      }
    }
    
    result.nightDifferential = nightHours;
  }

  return result;
};

// Punch in
router.post('/punch-in', async (req, res) => {
  try {
    const userId = req.user.uid;
    const now = new Date();
    const today = now.toISOString().split('T')[0];

    // Check if user is already punched in
    const activePunchQuery = db.collection('attendance')
      .where('userId', '==', userId)
      .where('punchOut', '==', null)
      .limit(1);
    
    const activePunchSnapshot = await activePunchQuery.get();
    
    if (!activePunchSnapshot.empty) {
      return res.status(400).json({
        error: 'Already punched in',
        message: 'You are already punched in. Please punch out first.'
      });
    }

    // Create punch in record
    const punchRecord = {
      userId,
      punchIn: now,
      punchOut: null,
      date: today,
      createdAt: now,
      updatedAt: now
    };

    const docRef = await db.collection('attendance').add(punchRecord);

    res.status(201).json({
      message: 'Punched in successfully',
      record: {
        id: docRef.id,
        ...punchRecord,
        punchIn: punchRecord.punchIn.toISOString()
      }
    });

  } catch (error) {
    console.error('Punch in error:', error);
    res.status(500).json({
      error: 'Punch in failed',
      message: 'An error occurred while punching in'
    });
  }
});

// Punch out
router.post('/punch-out', async (req, res) => {
  try {
    const userId = req.user.uid;
    const now = new Date();

    // Find active punch in record
    const activePunchQuery = db.collection('attendance')
      .where('userId', '==', userId)
      .where('punchOut', '==', null)
      .limit(1);
    
    const activePunchSnapshot = await activePunchQuery.get();
    
    if (activePunchSnapshot.empty) {
      return res.status(400).json({
        error: 'No active punch in',
        message: 'You are not currently punched in.'
      });
    }

    const punchDoc = activePunchSnapshot.docs[0];
    const punchData = punchDoc.data();
    const punchIn = punchData.punchIn.toDate();

    // Calculate work duration and differentials
    const totalHours = calculateTimeWorked(punchIn, now);
    const calculations = calculateOvertimeAndDifferentials(totalHours, punchIn, now);

    // Update punch record
    const updatedRecord = {
      punchOut: now,
      totalHours,
      ...calculations,
      updatedAt: now
    };

    await punchDoc.ref.update(updatedRecord);

    // Update or create daily summary
    await updateDailySummary(userId, punchData.date);

    res.json({
      message: 'Punched out successfully',
      record: {
        id: punchDoc.id,
        userId,
        punchIn: punchIn.toISOString(),
        punchOut: now.toISOString(),
        date: punchData.date,
        totalHours,
        ...calculations
      }
    });

  } catch (error) {
    console.error('Punch out error:', error);
    res.status(500).json({
      error: 'Punch out failed',
      message: 'An error occurred while punching out'
    });
  }
});

// Get punch status
router.get('/status', async (req, res) => {
  try {
    const userId = req.user.uid;

    // Check for active punch
    const activePunchQuery = db.collection('attendance')
      .where('userId', '==', userId)
      .where('punchOut', '==', null)
      .limit(1);
    
    const activePunchSnapshot = await activePunchQuery.get();
    
    if (activePunchSnapshot.empty) {
      return res.json({
        isPunchedIn: false,
        message: 'Not currently punched in'
      });
    }

    const punchDoc = activePunchSnapshot.docs[0];
    const punchData = punchDoc.data();

    res.json({
      isPunchedIn: true,
      punchIn: punchData.punchIn.toDate().toISOString(),
      currentDuration: calculateTimeWorked(punchData.punchIn.toDate(), new Date()),
      message: 'Currently punched in'
    });

  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({
      error: 'Status check failed',
      message: 'An error occurred while checking status'
    });
  }
});

// Get today's punches for current user
router.get('/today', async (req, res) => {
  try {
    const userId = req.user.uid;
    const today = new Date().toISOString().split('T')[0];

    const punchesQuery = db.collection('attendance')
      .where('userId', '==', userId)
      .where('date', '==', today)
      .orderBy('punchIn', 'asc');
    
    const punchesSnapshot = await punchesQuery.get();
    
    const punches = punchesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      punchIn: doc.data().punchIn?.toDate().toISOString(),
      punchOut: doc.data().punchOut?.toDate().toISOString()
    }));

    res.json({
      punches,
      date: today,
      count: punches.length
    });

  } catch (error) {
    console.error('Today punches error:', error);
    res.status(500).json({
      error: 'Failed to fetch punches',
      message: 'An error occurred while fetching today\'s punches'
    });
  }
});

// Get today's punches for specific user (admin only)
router.get('/today/:userId', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const userId = req.params.userId;
    const today = new Date().toISOString().split('T')[0];

    const punchesQuery = db.collection('attendance')
      .where('userId', '==', userId)
      .where('date', '==', today)
      .orderBy('punchIn', 'asc');
    
    const punchesSnapshot = await punchesQuery.get();
    
    const punches = punchesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      punchIn: doc.data().punchIn?.toDate().toISOString(),
      punchOut: doc.data().punchOut?.toDate().toISOString()
    }));

    res.json({
      punches,
      date: today,
      count: punches.length
    });

  } catch (error) {
    console.error('Today punches error:', error);
    res.status(500).json({
      error: 'Failed to fetch punches',
      message: 'An error occurred while fetching today\'s punches'
    });
  }
});

// Get punches in date range
router.get('/range/:userId/:startDate/:endDate', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const { userId, startDate, endDate } = req.params;

    const punchesQuery = db.collection('attendance')
      .where('userId', '==', userId)
      .where('date', '>=', startDate)
      .where('date', '<=', endDate)
      .orderBy('date', 'desc')
      .orderBy('punchIn', 'asc');
    
    const punchesSnapshot = await punchesQuery.get();
    
    const punches = punchesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      punchIn: doc.data().punchIn?.toDate().toISOString(),
      punchOut: doc.data().punchOut?.toDate().toISOString()
    }));

    res.json({
      punches,
      startDate,
      endDate,
      count: punches.length
    });

  } catch (error) {
    console.error('Range punches error:', error);
    res.status(500).json({
      error: 'Failed to fetch punches',
      message: 'An error occurred while fetching punches in range'
    });
  }
});

// Get daily summary
router.get('/summary/:userId/:date', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const { userId, date } = req.params;

    const summaryDoc = await db.collection('dailySummaries')
      .doc(`${userId}_${date}`)
      .get();

    if (!summaryDoc.exists) {
      // Generate summary if it doesn't exist
      await updateDailySummary(userId, date);
      const newSummaryDoc = await db.collection('dailySummaries')
        .doc(`${userId}_${date}`)
        .get();
      
      if (!newSummaryDoc.exists) {
        return res.json({
          summary: null,
          message: 'No attendance data for this date'
        });
      }
      
      return res.json({
        summary: {
          ...newSummaryDoc.data(),
          firstPunchIn: newSummaryDoc.data().firstPunchIn?.toDate().toISOString(),
          lastPunchOut: newSummaryDoc.data().lastPunchOut?.toDate().toISOString()
        }
      });
    }

    const summaryData = summaryDoc.data();
    res.json({
      summary: {
        ...summaryData,
        firstPunchIn: summaryData.firstPunchIn?.toDate().toISOString(),
        lastPunchOut: summaryData.lastPunchOut?.toDate().toISOString()
      }
    });

  } catch (error) {
    console.error('Summary fetch error:', error);
    res.status(500).json({
      error: 'Failed to fetch summary',
      message: 'An error occurred while fetching daily summary'
    });
  }
});

// Get weekly summary
router.get('/weekly/:userId/:startDate/:endDate', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const { userId, startDate, endDate } = req.params;

    const summariesQuery = db.collection('dailySummaries')
      .where('userId', '==', userId)
      .where('date', '>=', startDate)
      .where('date', '<=', endDate)
      .orderBy('date', 'asc');
    
    const summariesSnapshot = await summariesQuery.get();
    
    const summaries = summariesSnapshot.docs.map(doc => ({
      ...doc.data(),
      firstPunchIn: doc.data().firstPunchIn?.toDate().toISOString(),
      lastPunchOut: doc.data().lastPunchOut?.toDate().toISOString()
    }));

    const totals = summaries.reduce((acc, summary) => {
      acc.totalHours += summary.totalHours || 0;
      acc.regularHours += summary.regularHours || 0;
      acc.overtime += summary.overtime || 0;
      acc.nightDifferential += summary.nightDifferential || 0;
      acc.lateMinutes += summary.lateMinutes || 0;
      acc.undertimeMinutes += summary.undertimeMinutes || 0;
      return acc;
    }, {
      totalHours: 0,
      regularHours: 0,
      overtime: 0,
      nightDifferential: 0,
      lateMinutes: 0,
      undertimeMinutes: 0
    });

    res.json({
      summaries,
      totals,
      startDate,
      endDate,
      daysCount: summaries.length
    });

  } catch (error) {
    console.error('Weekly summary error:', error);
    res.status(500).json({
      error: 'Failed to fetch weekly summary',
      message: 'An error occurred while fetching weekly summary'
    });
  }
});

// Helper function to update daily summary
async function updateDailySummary(userId, date) {
  try {
    // Get all punches for the date
    const punchesQuery = db.collection('attendance')
      .where('userId', '==', userId)
      .where('date', '==', date)
      .orderBy('punchIn', 'asc');
    
    const punchesSnapshot = await punchesQuery.get();
    const punches = punchesSnapshot.docs.map(doc => doc.data());

    if (punches.length === 0) {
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
    console.error('Update daily summary error:', error);
    throw error;
  }
}

module.exports = router;