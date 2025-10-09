const express = require('express');
const { auth, db } = require('../config/firebase');
const { verifyToken, rateLimit } = require('../middleware/auth');

const router = express.Router();

// Rate limiting for auth endpoints
router.use(rateLimit(10, 15 * 60 * 1000)); // 10 requests per 15 minutes

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { email, password, fullName, role = 'employee' } = req.body;

    // Validation
    if (!email || !password || !fullName) {
      return res.status(400).json({
        error: 'Validation failed',
        message: 'Email, password, and full name are required'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: 'Validation failed',
        message: 'Password must be at least 6 characters long'
      });
    }

    // Only allow admin role if request is from an existing admin
    let userRole = 'employee';
    if (role === 'admin') {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
          const idToken = authHeader.split(' ')[1];
          const decodedToken = await auth.verifyIdToken(idToken);
          const adminDoc = await db.collection('users').doc(decodedToken.uid).get();
          
          if (adminDoc.exists && adminDoc.data().role === 'admin') {
            userRole = 'admin';
          }
        } catch (error) {
          // If token verification fails, keep role as employee
          console.log('Admin verification failed during registration');
        }
      }
    }

    // Create user in Firebase Auth
    const userRecord = await auth.createUser({
      email,
      password,
      displayName: fullName,
      emailVerified: false
    });

    // Create user profile in Firestore
    const userProfile = {
      uid: userRecord.uid,
      email,
      fullName,
      role: userRole,
      createdAt: new Date(),
      isActive: true
    };

    await db.collection('users').doc(userRecord.uid).set(userProfile);

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        uid: userRecord.uid,
        email: userRecord.email,
        fullName,
        role: userRole
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    
    if (error.code === 'auth/email-already-exists') {
      return res.status(409).json({
        error: 'Registration failed',
        message: 'Email address is already in use'
      });
    }
    
    if (error.code === 'auth/weak-password') {
      return res.status(400).json({
        error: 'Registration failed',
        message: 'Password is too weak'
      });
    }
    
    res.status(500).json({
      error: 'Registration failed',
      message: 'An error occurred during registration'
    });
  }
});

// Verify user token and return profile
router.post('/verify', verifyToken, async (req, res) => {
  try {
    if (!req.userProfile) {
      return res.status(404).json({
        error: 'User profile not found',
        message: 'User profile not found in database'
      });
    }

    res.json({
      user: req.userProfile,
      authenticated: true
    });

  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({
      error: 'Verification failed',
      message: 'An error occurred during verification'
    });
  }
});

// Update user profile
router.put('/profile', verifyToken, async (req, res) => {
  try {
    const { fullName, email } = req.body;
    const userId = req.user.uid;

    const updates = {};
    if (fullName) updates.fullName = fullName;
    if (email && email !== req.userProfile.email) {
      // Update email in Firebase Auth
      await auth.updateUser(userId, { email });
      updates.email = email;
    }

    if (Object.keys(updates).length > 0) {
      updates.updatedAt = new Date();
      await db.collection('users').doc(userId).update(updates);
    }

    // Get updated profile
    const updatedDoc = await db.collection('users').doc(userId).get();
    const updatedProfile = updatedDoc.data();

    res.json({
      message: 'Profile updated successfully',
      user: updatedProfile
    });

  } catch (error) {
    console.error('Profile update error:', error);
    
    if (error.code === 'auth/email-already-exists') {
      return res.status(409).json({
        error: 'Update failed',
        message: 'Email address is already in use'
      });
    }
    
    res.status(500).json({
      error: 'Update failed',
      message: 'An error occurred while updating profile'
    });
  }
});

// Delete user account
router.delete('/account', verifyToken, async (req, res) => {
  try {
    const userId = req.user.uid;

    // Delete user from Firebase Auth
    await auth.deleteUser(userId);

    // Delete user profile from Firestore
    await db.collection('users').doc(userId).delete();

    // Clean up user's attendance records (mark as deleted rather than deleting)
    const attendanceQuery = db.collection('attendance').where('userId', '==', userId);
    const attendanceSnapshot = await attendanceQuery.get();
    
    const batch = db.batch();
    attendanceSnapshot.docs.forEach(doc => {
      batch.update(doc.ref, { 
        isDeleted: true, 
        deletedAt: new Date() 
      });
    });
    await batch.commit();

    res.json({
      message: 'Account deleted successfully'
    });

  } catch (error) {
    console.error('Account deletion error:', error);
    res.status(500).json({
      error: 'Deletion failed',
      message: 'An error occurred while deleting account'
    });
  }
});

// Revoke refresh tokens (logout from all devices)
router.post('/revoke-tokens', verifyToken, async (req, res) => {
  try {
    await auth.revokeRefreshTokens(req.user.uid);
    
    res.json({
      message: 'All sessions revoked successfully'
    });

  } catch (error) {
    console.error('Token revocation error:', error);
    res.status(500).json({
      error: 'Revocation failed',
      message: 'An error occurred while revoking tokens'
    });
  }
});

module.exports = router;