const { body, param, query, validationResult } = require('express-validator');

// Validation error handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'Invalid input data',
      details: errors.array()
    });
  }
  next();
};

// User validation rules
const validateUserRegistration = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Must be a valid email address'),
  body('password')
    .isLength({ min: 6, max: 128 })
    .withMessage('Password must be between 6 and 128 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  body('fullName')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s\-'.]+$/)
    .withMessage('Full name can only contain letters, spaces, hyphens, apostrophes, and periods'),
  body('role')
    .optional()
    .isIn(['employee', 'admin'])
    .withMessage('Role must be either employee or admin'),
  handleValidationErrors
];

const validateUserUpdate = [
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Must be a valid email address'),
  body('fullName')
    .optional()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s\-'.]+$/)
    .withMessage('Full name can only contain letters, spaces, hyphens, apostrophes, and periods'),
  body('role')
    .optional()
    .isIn(['employee', 'admin'])
    .withMessage('Role must be either employee or admin'),
  handleValidationErrors
];

// Attendance validation rules
const validatePunchTime = [
  body('punchTime')
    .optional()
    .isISO8601()
    .withMessage('Punch time must be a valid ISO 8601 date'),
  body('type')
    .optional()
    .isIn(['in', 'out'])
    .withMessage('Type must be either in or out'),
  handleValidationErrors
];

const validateAttendanceEdit = [
  param('punchId')
    .isLength({ min: 1 })
    .withMessage('Punch ID is required'),
  body('punchIn')
    .optional()
    .isISO8601()
    .withMessage('Punch in time must be a valid ISO 8601 date'),
  body('punchOut')
    .optional()
    .isISO8601()
    .withMessage('Punch out time must be a valid ISO 8601 date'),
  handleValidationErrors
];

const validateDateRange = [
  param('startDate')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Start date must be in YYYY-MM-DD format'),
  param('endDate')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('End date must be in YYYY-MM-DD format'),
  handleValidationErrors
];

const validateDate = [
  param('date')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Date must be in YYYY-MM-DD format'),
  handleValidationErrors
];

const validateUserId = [
  param('userId')
    .isLength({ min: 1 })
    .withMessage('User ID is required'),
  handleValidationErrors
];

// Query parameter validation
const validatePagination = [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('startAfter')
    .optional()
    .isLength({ min: 1 })
    .withMessage('StartAfter must be a valid document ID'),
  handleValidationErrors
];

const validatePeriod = [
  query('period')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('Period must be between 1 and 365 days'),
  handleValidationErrors
];

// User preferences validation
const validateUserPreferences = [
  body('theme')
    .optional()
    .isIn(['light', 'dark', 'system'])
    .withMessage('Theme must be light, dark, or system'),
  body('timezone')
    .optional()
    .isLength({ min: 1, max: 50 })
    .withMessage('Timezone must be a valid timezone string'),
  body('dateFormat')
    .optional()
    .isIn(['MM/dd/yyyy', 'dd/MM/yyyy', 'yyyy-MM-dd'])
    .withMessage('Date format must be MM/dd/yyyy, dd/MM/yyyy, or yyyy-MM-dd'),
  body('timeFormat')
    .optional()
    .isIn(['12h', '24h'])
    .withMessage('Time format must be 12h or 24h'),
  body('notifications')
    .optional()
    .isObject()
    .withMessage('Notifications must be an object'),
  body('notifications.punchReminders')
    .optional()
    .isBoolean()
    .withMessage('Punch reminders must be a boolean'),
  body('notifications.weeklyReports')
    .optional()
    .isBoolean()
    .withMessage('Weekly reports must be a boolean'),
  body('notifications.overtimeAlerts')
    .optional()
    .isBoolean()
    .withMessage('Overtime alerts must be a boolean'),
  handleValidationErrors
];

// Activity logging validation
const validateActivity = [
  body('action')
    .isLength({ min: 1, max: 100 })
    .withMessage('Action must be between 1 and 100 characters'),
  body('details')
    .optional()
    .isObject()
    .withMessage('Details must be an object'),
  body('ipAddress')
    .optional()
    .isIP()
    .withMessage('IP address must be valid'),
  body('userAgent')
    .optional()
    .isLength({ max: 500 })
    .withMessage('User agent must be less than 500 characters'),
  handleValidationErrors
];

// File upload validation
const validateFileUpload = (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'File is required'
    });
  }

  const file = req.file;
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];
  const maxSize = 10 * 1024 * 1024; // 10MB

  // Check file type
  if (!allowedTypes.includes(file.mimetype)) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'File type not allowed'
    });
  }

  // Check file size
  if (file.size > maxSize) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'File size too large'
    });
  }

  // Check file name for suspicious patterns
  const suspiciousPatterns = [
    /\.exe$/i, /\.bat$/i, /\.cmd$/i, /\.scr$/i,
    /\.php$/i, /\.asp$/i, /\.jsp$/i, /\.js$/i
  ];

  if (suspiciousPatterns.some(pattern => pattern.test(file.originalname))) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'File type potentially dangerous'
    });
  }

  next();
};

// Custom validation functions
const validateTimeCalculations = (req, res, next) => {
  const { totalHours, regularHours, overtime, nightDifferential, lateMinutes, undertimeMinutes } = req.body;

  const errors = [];

  // Validate numeric ranges
  if (totalHours !== undefined) {
    if (typeof totalHours !== 'number' || totalHours < 0 || totalHours > 24) {
      errors.push('Total hours must be a number between 0 and 24');
    }
  }

  if (regularHours !== undefined) {
    if (typeof regularHours !== 'number' || regularHours < 0 || regularHours > 24) {
      errors.push('Regular hours must be a number between 0 and 24');
    }
  }

  if (overtime !== undefined) {
    if (typeof overtime !== 'number' || overtime < 0 || overtime > 24) {
      errors.push('Overtime must be a number between 0 and 24');
    }
  }

  if (nightDifferential !== undefined) {
    if (typeof nightDifferential !== 'number' || nightDifferential < 0 || nightDifferential > 24) {
      errors.push('Night differential must be a number between 0 and 24');
    }
  }

  if (lateMinutes !== undefined) {
    if (typeof lateMinutes !== 'number' || lateMinutes < 0 || lateMinutes > 1440) {
      errors.push('Late minutes must be a number between 0 and 1440');
    }
  }

  if (undertimeMinutes !== undefined) {
    if (typeof undertimeMinutes !== 'number' || undertimeMinutes < 0 || undertimeMinutes > 1440) {
      errors.push('Undertime minutes must be a number between 0 and 1440');
    }
  }

  // Business logic validation
  if (totalHours !== undefined && regularHours !== undefined && regularHours > totalHours) {
    errors.push('Regular hours cannot exceed total hours');
  }

  if (totalHours !== undefined && regularHours !== undefined && overtime !== undefined) {
    if (regularHours + overtime > totalHours + 0.01) { // Small tolerance for floating point
      errors.push('Regular hours plus overtime cannot exceed total hours');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'Invalid time calculations',
      details: errors
    });
  }

  next();
};

// Date range validation
const validateDateRangeLogic = (req, res, next) => {
  const { startDate, endDate } = req.params;
  
  const start = new Date(startDate);
  const end = new Date(endDate);
  const now = new Date();
  
  // Check if dates are valid
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'Invalid date format'
    });
  }
  
  // Check if start date is before end date
  if (start > end) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'Start date must be before end date'
    });
  }
  
  // Check if date range is not too large (max 1 year)
  const oneYear = 365 * 24 * 60 * 60 * 1000;
  if (end.getTime() - start.getTime() > oneYear) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'Date range cannot exceed one year'
    });
  }
  
  // Check if dates are not too far in the future
  const oneYearFromNow = new Date(now.getTime() + oneYear);
  if (start > oneYearFromNow || end > oneYearFromNow) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'Dates cannot be more than one year in the future'
    });
  }
  
  next();
};

// Sanitization middleware
const sanitizeInput = (req, res, next) => {
  const sanitizeString = (str) => {
    if (typeof str !== 'string') return str;
    return str
      .trim()
      .replace(/[<>]/g, '') // Remove potential HTML tags
      .replace(/[\x00-\x1f\x7f]/g, '') // Remove control characters
      .substring(0, 1000); // Limit length
  };

  const sanitizeObject = (obj) => {
    if (typeof obj !== 'object' || obj === null) return obj;
    
    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        sanitized[key] = sanitizeString(value);
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = sanitizeObject(value);
      } else {
        sanitized[key] = value;
      }
    }
    return sanitized;
  };

  // Sanitize request body
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }

  // Sanitize query parameters
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }

  next();
};

module.exports = {
  handleValidationErrors,
  validateUserRegistration,
  validateUserUpdate,
  validatePunchTime,
  validateAttendanceEdit,
  validateDateRange,
  validateDate,
  validateUserId,
  validatePagination,
  validatePeriod,
  validateUserPreferences,
  validateActivity,
  validateFileUpload,
  validateTimeCalculations,
  validateDateRangeLogic,
  sanitizeInput
};