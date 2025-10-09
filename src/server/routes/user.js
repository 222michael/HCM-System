const express = require('express');
const { db } = require('../config/firebase');
const { verifyToken, requireOwnershipOrAdmin } = require('../middleware/auth');

const router = express.Router();

// All user routes require authentication
router.use(verifyToken);

// Get current user profile
router.get('/profile', async (req, res) => {
  try {
    const userId = req.user.uid;

    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User profile not found'
      });
    }

    const userData = userDoc.data();
    res.json({
      user: {
        ...userData,
        createdAt: userData.createdAt?.toDate().toISOString()
      }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      error: 'Failed to fetch profile',
      message: 'An error occurred while fetching user profile'
    });
  }
});

// Get specific user profile (admin only)
router.get('/profile/:userId', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const userId = req.params.userId;

    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User profile not found'
      });
    }

    const userData = userDoc.data();
    res.json({
      user: {
        ...userData,
        createdAt: userData.createdAt?.toDate().toISOString()
      }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      error: 'Failed to fetch profile',
      message: 'An error occurred while fetching user profile'
    });
  }
});

// Update current user profile
router.put('/profile', async (req, res) => {
  try {
    const userId = req.user.uid;
    const { fullName, email, role } = req.body;

    const updates = { updatedAt: new Date() };
    
    if (fullName) updates.fullName = fullName;
    if (email) updates.email = email;
    
    // Regular users cannot change their role
    if (Object.keys(updates).length === 1) { // Only updatedAt
      return res.status(400).json({
        error: 'No updates provided',
        message: 'At least one field must be provided for update'
      });
    }

    await db.collection('users').doc(userId).update(updates);

    // Get updated profile
    const updatedDoc = await db.collection('users').doc(userId).get();
    const updatedProfile = updatedDoc.data();

    res.json({
      message: 'Profile updated successfully',
      user: {
        ...updatedProfile,
        createdAt: updatedProfile.createdAt?.toDate().toISOString()
      }
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      error: 'Failed to update profile',
      message: 'An error occurred while updating profile'
    });
  }
});

// Update specific user profile (admin only)
router.put('/profile/:userId', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const userId = req.params.userId;
    const { fullName, email, role } = req.body;

    const updates = { updatedAt: new Date() };
    
    if (fullName) updates.fullName = fullName;
    if (email) updates.email = email;
    
    // Only admins can change roles
    if (role && req.userProfile?.role === 'admin') {
      updates.role = role;
    }

    if (Object.keys(updates).length === 1) { // Only updatedAt
      return res.status(400).json({
        error: 'No updates provided',
        message: 'At least one field must be provided for update'
      });
    }

    await db.collection('users').doc(userId).update(updates);

    // Get updated profile
    const updatedDoc = await db.collection('users').doc(userId).get();
    const updatedProfile = updatedDoc.data();

    res.json({
      message: 'Profile updated successfully',
      user: {
        ...updatedProfile,
        createdAt: updatedProfile.createdAt?.toDate().toISOString()
      }
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      error: 'Failed to update profile',
      message: 'An error occurred while updating profile'
    });
  }
});

// Get current user preferences
router.get('/preferences', async (req, res) => {
  try {
    const userId = req.user.uid;

    const preferencesDoc = await db.collection('userPreferences').doc(userId).get();
    
    if (!preferencesDoc.exists) {
      // Return default preferences
      const defaultPreferences = {
        theme: 'light',
        timezone: 'America/New_York',
        dateFormat: 'MM/dd/yyyy',
        timeFormat: '12h',
        notifications: {
          punchReminders: true,
          weeklyReports: true,
          overtimeAlerts: true
        }
      };
      
      return res.json({
        preferences: defaultPreferences,
        isDefault: true
      });
    }

    res.json({
      preferences: preferencesDoc.data(),
      isDefault: false
    });

  } catch (error) {
    console.error('Get preferences error:', error);
    res.status(500).json({
      error: 'Failed to fetch preferences',
      message: 'An error occurred while fetching user preferences'
    });
  }
});

// Get specific user preferences (admin only)
router.get('/preferences/:userId', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const userId = req.params.userId;

    const preferencesDoc = await db.collection('userPreferences').doc(userId).get();
    
    if (!preferencesDoc.exists) {
      // Return default preferences
      const defaultPreferences = {
        theme: 'light',
        timezone: 'America/New_York',
        dateFormat: 'MM/dd/yyyy',
        timeFormat: '12h',
        notifications: {
          punchReminders: true,
          weeklyReports: true,
          overtimeAlerts: true
        }
      };
      
      return res.json({
        preferences: defaultPreferences,
        isDefault: true
      });
    }

    res.json({
      preferences: preferencesDoc.data(),
      isDefault: false
    });

  } catch (error) {
    console.error('Get preferences error:', error);
    res.status(500).json({
      error: 'Failed to fetch preferences',
      message: 'An error occurred while fetching user preferences'
    });
  }
});

// Update current user preferences
router.put('/preferences', async (req, res) => {
  try {
    const userId = req.user.uid;
    const preferences = req.body;

    if (!preferences || Object.keys(preferences).length === 0) {
      return res.status(400).json({
        error: 'No preferences provided',
        message: 'Preferences object is required'
      });
    }

    const updatedPreferences = {
      ...preferences,
      updatedAt: new Date()
    };

    await db.collection('userPreferences').doc(userId).set(updatedPreferences, { merge: true });

    res.json({
      message: 'Preferences updated successfully',
      preferences: updatedPreferences
    });

  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({
      error: 'Failed to update preferences',
      message: 'An error occurred while updating preferences'
    });
  }
});

// Update specific user preferences (admin only)
router.put('/preferences/:userId', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const userId = req.params.userId;
    const preferences = req.body;

    if (!preferences || Object.keys(preferences).length === 0) {
      return res.status(400).json({
        error: 'No preferences provided',
        message: 'Preferences object is required'
      });
    }

    const updatedPreferences = {
      ...preferences,
      updatedAt: new Date()
    };

    await db.collection('userPreferences').doc(userId).set(updatedPreferences, { merge: true });

    res.json({
      message: 'Preferences updated successfully',
      preferences: updatedPreferences
    });

  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({
      error: 'Failed to update preferences',
      message: 'An error occurred while updating preferences'
    });
  }
});

// Get current user activity log
router.get('/activity', async (req, res) => {
  try {
    const userId = req.user.uid;
    const { limit = 50, startAfter } = req.query;

    let query = db.collection('userActivity')
      .where('userId', '==', userId)
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit));

    if (startAfter) {
      const startAfterDoc = await db.collection('userActivity').doc(startAfter).get();
      if (startAfterDoc.exists) {
        query = query.startAfter(startAfterDoc);
      }
    }

    const activitySnapshot = await query.get();
    
    const activities = activitySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      timestamp: doc.data().timestamp?.toDate().toISOString()
    }));

    res.json({
      activities,
      count: activities.length,
      hasMore: activities.length === parseInt(limit)
    });

  } catch (error) {
    console.error('Get activity error:', error);
    res.status(500).json({
      error: 'Failed to fetch activity',
      message: 'An error occurred while fetching user activity'
    });
  }
});

// Get specific user activity log (admin only)
router.get('/activity/:userId', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const userId = req.params.userId;
    const { limit = 50, startAfter } = req.query;

    let query = db.collection('userActivity')
      .where('userId', '==', userId)
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit));

    if (startAfter) {
      const startAfterDoc = await db.collection('userActivity').doc(startAfter).get();
      if (startAfterDoc.exists) {
        query = query.startAfter(startAfterDoc);
      }
    }

    const activitySnapshot = await query.get();
    
    const activities = activitySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      timestamp: doc.data().timestamp?.toDate().toISOString()
    }));

    res.json({
      activities,
      count: activities.length,
      hasMore: activities.length === parseInt(limit)
    });

  } catch (error) {
    console.error('Get activity error:', error);
    res.status(500).json({
      error: 'Failed to fetch activity',
      message: 'An error occurred while fetching user activity'
    });
  }
});

// Log user activity (for audit purposes)
router.post('/activity', async (req, res) => {
  try {
    const { action, details, ipAddress, userAgent } = req.body;
    
    if (!action) {
      return res.status(400).json({
        error: 'Action required',
        message: 'Action field is required for activity logging'
      });
    }

    const activity = {
      userId: req.user.uid,
      action,
      details: details || {},
      ipAddress: ipAddress || req.ip,
      userAgent: userAgent || req.get('User-Agent'),
      timestamp: new Date()
    };

    const docRef = await db.collection('userActivity').add(activity);

    res.status(201).json({
      message: 'Activity logged successfully',
      activityId: docRef.id
    });

  } catch (error) {
    console.error('Log activity error:', error);
    res.status(500).json({
      error: 'Failed to log activity',
      message: 'An error occurred while logging activity'
    });
  }
});

// Get current user statistics
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.uid;
    const { period = '30' } = req.query; // days
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));
    const startDateString = startDate.toISOString().split('T')[0];
    const endDateString = new Date().toISOString().split('T')[0];

    // Get daily summaries for the period
    const summariesQuery = db.collection('dailySummaries')
      .where('userId', '==', userId)
      .where('date', '>=', startDateString)
      .where('date', '<=', endDateString)
      .orderBy('date', 'asc');
    
    const summariesSnapshot = await summariesQuery.get();
    const summaries = summariesSnapshot.docs.map(doc => doc.data());

    // Calculate statistics
    const stats = {
      period: parseInt(period),
      totalDays: summaries.length,
      totalHours: summaries.reduce((sum, s) => sum + (s.totalHours || 0), 0),
      totalRegularHours: summaries.reduce((sum, s) => sum + (s.regularHours || 0), 0),
      totalOvertime: summaries.reduce((sum, s) => sum + (s.overtime || 0), 0),
      totalNightDifferential: summaries.reduce((sum, s) => sum + (s.nightDifferential || 0), 0),
      totalLateMinutes: summaries.reduce((sum, s) => sum + (s.lateMinutes || 0), 0),
      totalUndertimeMinutes: summaries.reduce((sum, s) => sum + (s.undertimeMinutes || 0), 0),
      averageHoursPerDay: 0,
      attendanceRate: 0
    };

    if (stats.totalDays > 0) {
      stats.averageHoursPerDay = stats.totalHours / stats.totalDays;
      stats.attendanceRate = (stats.totalDays / parseInt(period)) * 100;
    }

    // Get recent punch patterns
    const recentPunches = await db.collection('attendance')
      .where('userId', '==', userId)
      .where('date', '>=', startDateString)
      .orderBy('date', 'desc')
      .limit(10)
      .get();
    
    const punchPatterns = recentPunches.docs.map(doc => {
      const data = doc.data();
      return {
        date: data.date,
        punchIn: data.punchIn?.toDate().toISOString(),
        punchOut: data.punchOut?.toDate().toISOString(),
        totalHours: data.totalHours || 0
      };
    });

    res.json({
      stats,
      punchPatterns,
      generatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch statistics',
      message: 'An error occurred while fetching user statistics'
    });
  }
});

// Get specific user statistics (admin only)
router.get('/stats/:userId', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const userId = req.params.userId;
    const { period = '30' } = req.query; // days
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));
    const startDateString = startDate.toISOString().split('T')[0];
    const endDateString = new Date().toISOString().split('T')[0];

    // Get daily summaries for the period
    const summariesQuery = db.collection('dailySummaries')
      .where('userId', '==', userId)
      .where('date', '>=', startDateString)
      .where('date', '<=', endDateString)
      .orderBy('date', 'asc');
    
    const summariesSnapshot = await summariesQuery.get();
    const summaries = summariesSnapshot.docs.map(doc => doc.data());

    // Calculate statistics
    const stats = {
      period: parseInt(period),
      totalDays: summaries.length,
      totalHours: summaries.reduce((sum, s) => sum + (s.totalHours || 0), 0),
      totalRegularHours: summaries.reduce((sum, s) => sum + (s.regularHours || 0), 0),
      totalOvertime: summaries.reduce((sum, s) => sum + (s.overtime || 0), 0),
      totalNightDifferential: summaries.reduce((sum, s) => sum + (s.nightDifferential || 0), 0),
      totalLateMinutes: summaries.reduce((sum, s) => sum + (s.lateMinutes || 0), 0),
      totalUndertimeMinutes: summaries.reduce((sum, s) => sum + (s.undertimeMinutes || 0), 0),
      averageHoursPerDay: 0,
      attendanceRate: 0
    };

    if (stats.totalDays > 0) {
      stats.averageHoursPerDay = stats.totalHours / stats.totalDays;
      stats.attendanceRate = (stats.totalDays / parseInt(period)) * 100;
    }

    // Get recent punch patterns
    const recentPunches = await db.collection('attendance')
      .where('userId', '==', userId)
      .where('date', '>=', startDateString)
      .orderBy('date', 'desc')
      .limit(10)
      .get();
    
    const punchPatterns = recentPunches.docs.map(doc => {
      const data = doc.data();
      return {
        date: data.date,
        punchIn: data.punchIn?.toDate().toISOString(),
        punchOut: data.punchOut?.toDate().toISOString(),
        totalHours: data.totalHours || 0
      };
    });

    res.json({
      stats,
      punchPatterns,
      generatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch statistics',
      message: 'An error occurred while fetching user statistics'
    });
  }
});

// Export current user data (GDPR compliance)
router.get('/export', async (req, res) => {
  try {
    const userId = req.user.uid;

    // Get user profile
    const userDoc = await db.collection('users').doc(userId).get();
    const userProfile = userDoc.exists ? userDoc.data() : null;

    // Get preferences
    const preferencesDoc = await db.collection('userPreferences').doc(userId).get();
    const preferences = preferencesDoc.exists ? preferencesDoc.data() : null;

    // Get all attendance records
    const attendanceQuery = db.collection('attendance').where('userId', '==', userId).orderBy('date', 'desc');
    const attendanceSnapshot = await attendanceQuery.get();
    const attendanceRecords = attendanceSnapshot.docs.map(doc => ({
      ...doc.data(),
      punchIn: doc.data().punchIn?.toDate().toISOString(),
      punchOut: doc.data().punchOut?.toDate().toISOString()
    }));

    // Get all daily summaries
    const summariesQuery = db.collection('dailySummaries').where('userId', '==', userId).orderBy('date', 'desc');
    const summariesSnapshot = await summariesQuery.get();
    const dailySummaries = summariesSnapshot.docs.map(doc => ({
      ...doc.data(),
      firstPunchIn: doc.data().firstPunchIn?.toDate().toISOString(),
      lastPunchOut: doc.data().lastPunchOut?.toDate().toISOString()
    }));

    // Get activity log
    const activityQuery = db.collection('userActivity').where('userId', '==', userId).orderBy('timestamp', 'desc');
    const activitySnapshot = await activityQuery.get();
    const activityLog = activitySnapshot.docs.map(doc => ({
      ...doc.data(),
      timestamp: doc.data().timestamp?.toDate().toISOString()
    }));

    const exportData = {
      exportedAt: new Date().toISOString(),
      userId,
      userProfile: {
        ...userProfile,
        createdAt: userProfile?.createdAt?.toDate().toISOString()
      },
      preferences,
      attendanceRecords,
      dailySummaries,
      activityLog,
      summary: {
        totalAttendanceRecords: attendanceRecords.length,
        totalDailySummaries: dailySummaries.length,
        totalActivityEntries: activityLog.length,
        accountCreated: userProfile?.createdAt?.toDate().toISOString()
      }
    };

    res.json({
      message: 'User data exported successfully',
      data: exportData
    });

  } catch (error) {
    console.error('Export data error:', error);
    res.status(500).json({
      error: 'Failed to export data',
      message: 'An error occurred while exporting user data'
    });
  }
});

// Export specific user data (admin only)
router.get('/export/:userId', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const userId = req.params.userId;

    // Get user profile
    const userDoc = await db.collection('users').doc(userId).get();
    const userProfile = userDoc.exists ? userDoc.data() : null;

    // Get preferences
    const preferencesDoc = await db.collection('userPreferences').doc(userId).get();
    const preferences = preferencesDoc.exists ? preferencesDoc.data() : null;

    // Get all attendance records
    const attendanceQuery = db.collection('attendance').where('userId', '==', userId).orderBy('date', 'desc');
    const attendanceSnapshot = await attendanceQuery.get();
    const attendanceRecords = attendanceSnapshot.docs.map(doc => ({
      ...doc.data(),
      punchIn: doc.data().punchIn?.toDate().toISOString(),
      punchOut: doc.data().punchOut?.toDate().toISOString()
    }));

    // Get all daily summaries
    const summariesQuery = db.collection('dailySummaries').where('userId', '==', userId).orderBy('date', 'desc');
    const summariesSnapshot = await summariesQuery.get();
    const dailySummaries = summariesSnapshot.docs.map(doc => ({
      ...doc.data(),
      firstPunchIn: doc.data().firstPunchIn?.toDate().toISOString(),
      lastPunchOut: doc.data().lastPunchOut?.toDate().toISOString()
    }));

    // Get activity log
    const activityQuery = db.collection('userActivity').where('userId', '==', userId).orderBy('timestamp', 'desc');
    const activitySnapshot = await activityQuery.get();
    const activityLog = activitySnapshot.docs.map(doc => ({
      ...doc.data(),
      timestamp: doc.data().timestamp?.toDate().toISOString()
    }));

    const exportData = {
      exportedAt: new Date().toISOString(),
      userId,
      userProfile: {
        ...userProfile,
        createdAt: userProfile?.createdAt?.toDate().toISOString()
      },
      preferences,
      attendanceRecords,
      dailySummaries,
      activityLog,
      summary: {
        totalAttendanceRecords: attendanceRecords.length,
        totalDailySummaries: dailySummaries.length,
        totalActivityEntries: activityLog.length,
        accountCreated: userProfile?.createdAt?.toDate().toISOString()
      }
    };

    res.json({
      message: 'User data exported successfully',
      data: exportData
    });

  } catch (error) {
    console.error('Export data error:', error);
    res.status(500).json({
      error: 'Failed to export data',
      message: 'An error occurred while exporting user data'
    });
  }
});

module.exports = router;