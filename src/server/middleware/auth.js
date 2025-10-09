const { auth, db } = require('../config/firebase');

// Middleware to verify Firebase ID token
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'No valid authorization header provided'
      });
    }

    const idToken = authHeader.split(' ')[1];
    
    if (!idToken) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'No token provided'
      });
    }

    // Verify the ID token
    const decodedToken = await auth.verifyIdToken(idToken);
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      email_verified: decodedToken.email_verified
    };

    // Get user profile from Firestore
    const userDoc = await db.collection('users').doc(decodedToken.uid).get();
    if (userDoc.exists) {
      req.userProfile = {
        uid: decodedToken.uid,
        ...userDoc.data()
      };
    }

    next();
  } catch (error) {
    console.error('Token verification error:', error);
    
    if (error.code === 'auth/id-token-expired') {
      return res.status(401).json({
        error: 'Token expired',
        message: 'Please log in again'
      });
    }
    
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid token'
    });
  }
};

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
  if (!req.userProfile || req.userProfile.role !== 'admin') {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Admin access required'
    });
  }
  next();
};

// Middleware to check if user can access resource (admin or own resource)
const requireOwnershipOrAdmin = (req, res, next) => {
  const requestedUserId = req.params.userId || req.body.userId;
  
  if (req.userProfile?.role === 'admin' || req.user?.uid === requestedUserId) {
    return next();
  }
  
  return res.status(403).json({
    error: 'Forbidden',
    message: 'You can only access your own resources or need admin privileges'
  });
};

// Rate limiting middleware (simple in-memory implementation)
const rateLimitStore = new Map();

const rateLimit = (maxRequests = 100, windowMs = 15 * 60 * 1000) => {
  return (req, res, next) => {
    const identifier = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    const windowStart = now - windowMs;

    // Get or create request log for this identifier
    let requests = rateLimitStore.get(identifier) || [];
    
    // Filter out old requests
    requests = requests.filter(timestamp => timestamp > windowStart);
    
    // Check if limit exceeded
    if (requests.length >= maxRequests) {
      return res.status(429).json({
        error: 'Too Many Requests',
        message: `Rate limit exceeded. Try again later.`,
        retryAfter: Math.ceil(windowMs / 1000)
      });
    }
    
    // Add current request
    requests.push(now);
    rateLimitStore.set(identifier, requests);
    
    next();
  };
};

module.exports = {
  verifyToken,
  requireAdmin,
  requireOwnershipOrAdmin,
  rateLimit
};