# HCM Time Tracking API Server

A RESTful API server for the Human Capital Management Time Tracking System built with Node.js, Express.js, and Firebase Admin SDK.

## Features

- **Authentication & Authorization**: Firebase Authentication with role-based access control
- **Time Tracking**: Employee punch in/out with automatic time calculations
- **Admin Management**: Employee management, punch editing, and comprehensive reporting
- **User Profiles**: Profile management, preferences, and activity logging
- **Security**: Rate limiting, request logging, and comprehensive error handling
- **GDPR Compliance**: User data export functionality

## Prerequisites

- Node.js (v16 or higher)
- Firebase Admin SDK credentials
- Firebase Firestore database

## Installation

1. Navigate to the server directory:
   ```bash
   cd server
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   - Copy `.env.example` to `.env`
   - Update with your Firebase Admin SDK credentials

4. Start the server:
   ```bash
   # Development
   npm run dev

   # Production
   npm start
   ```

## API Endpoints

### Authentication Routes (`/api/auth`)

#### POST `/api/auth/register`
Register a new user account.
```json
{
  "email": "user@example.com",
  "password": "password123",
  "fullName": "John Doe",
  "role": "employee" // optional, admin required for admin role
}
```

#### POST `/api/auth/verify`
Verify authentication token and return user profile.
- **Headers**: `Authorization: Bearer <firebase_id_token>`

#### PUT `/api/auth/profile`
Update user profile information.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
```json
{
  "fullName": "John Doe Updated",
  "email": "newemail@example.com"
}
```

#### DELETE `/api/auth/account`
Delete user account and all associated data.
- **Headers**: `Authorization: Bearer <firebase_id_token>`

#### POST `/api/auth/revoke-tokens`
Revoke all refresh tokens (logout from all devices).
- **Headers**: `Authorization: Bearer <firebase_id_token>`

### Attendance Routes (`/api/attendance`)

#### POST `/api/attendance/punch-in`
Record employee punch in.
- **Headers**: `Authorization: Bearer <firebase_id_token>`

#### POST `/api/attendance/punch-out`
Record employee punch out with automatic time calculations.
- **Headers**: `Authorization: Bearer <firebase_id_token>`

#### GET `/api/attendance/status`
Get current punch status (punched in or out).
- **Headers**: `Authorization: Bearer <firebase_id_token>`

#### GET `/api/attendance/today/:userId?`
Get today's punch records for user.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: `userId` (optional, defaults to authenticated user)

#### GET `/api/attendance/range/:userId/:startDate/:endDate`
Get punch records within date range.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: 
  - `userId`: User ID
  - `startDate`: Start date (YYYY-MM-DD)
  - `endDate`: End date (YYYY-MM-DD)

#### GET `/api/attendance/summary/:userId/:date`
Get daily summary for specific date.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: 
  - `userId`: User ID
  - `date`: Date (YYYY-MM-DD)

#### GET `/api/attendance/weekly/:userId/:startDate/:endDate`
Get weekly summary with totals.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: 
  - `userId`: User ID
  - `startDate`: Start date (YYYY-MM-DD)
  - `endDate`: End date (YYYY-MM-DD)

### Admin Routes (`/api/admin`)

**Note**: All admin routes require admin role.

#### GET `/api/admin/employees`
Get all employees list.
- **Headers**: `Authorization: Bearer <firebase_id_token>`

#### GET `/api/admin/dashboard/summary`
Get comprehensive employee dashboard summary.
- **Headers**: `Authorization: Bearer <firebase_id_token>`

#### GET `/api/admin/reports/daily/:date`
Generate daily report for all employees.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: `date`: Date (YYYY-MM-DD)

#### GET `/api/admin/reports/weekly/:startDate/:endDate`
Generate weekly reports.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: 
  - `startDate`: Start date (YYYY-MM-DD)
  - `endDate`: End date (YYYY-MM-DD)

#### PUT `/api/admin/punch/:punchId`
Edit existing punch record.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: `punchId`: Punch record ID
```json
{
  "punchIn": "2023-12-01T09:00:00Z", // optional
  "punchOut": "2023-12-01T17:00:00Z" // optional
}
```

#### DELETE `/api/admin/punch/:punchId`
Delete punch record.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: `punchId`: Punch record ID

#### POST `/api/admin/punch`
Add new punch record.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
```json
{
  "userId": "user_uid",
  "punchTime": "2023-12-01T09:00:00Z",
  "type": "in" // or "out"
}
```

#### POST `/api/admin/recalculate/:userId/:date`
Recalculate daily summary for specific user and date.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: 
  - `userId`: User ID
  - `date`: Date (YYYY-MM-DD)

### User Routes (`/api/user`)

#### GET `/api/user/profile/:userId?`
Get user profile.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: `userId` (optional, defaults to authenticated user)

#### PUT `/api/user/profile/:userId?`
Update user profile.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: `userId` (optional, defaults to authenticated user)
```json
{
  "fullName": "Updated Name",
  "email": "updated@example.com",
  "role": "admin" // admin only
}
```

#### GET `/api/user/preferences/:userId?`
Get user preferences.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: `userId` (optional, defaults to authenticated user)

#### PUT `/api/user/preferences/:userId?`
Update user preferences.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: `userId` (optional, defaults to authenticated user)
```json
{
  "theme": "dark",
  "timezone": "America/New_York",
  "dateFormat": "MM/dd/yyyy",
  "timeFormat": "12h",
  "notifications": {
    "punchReminders": true,
    "weeklyReports": true,
    "overtimeAlerts": true
  }
}
```

#### GET `/api/user/activity/:userId?`
Get user activity log.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: `userId` (optional, defaults to authenticated user)
- **Query**: 
  - `limit`: Number of records (default: 50)
  - `startAfter`: Pagination cursor

#### POST `/api/user/activity`
Log user activity.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
```json
{
  "action": "punch_in",
  "details": {
    "location": "Office"
  },
  "ipAddress": "192.168.1.1",
  "userAgent": "Mozilla/5.0..."
}
```

#### GET `/api/user/stats/:userId?`
Get user statistics.
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: `userId` (optional, defaults to authenticated user)
- **Query**: `period`: Number of days (default: 30)

#### GET `/api/user/export/:userId?`
Export user data (GDPR compliance).
- **Headers**: `Authorization: Bearer <firebase_id_token>`
- **Params**: `userId` (optional, defaults to authenticated user)

## Security Features

### Authentication
- Firebase ID token verification
- Role-based access control (employee/admin)
- Ownership validation for user resources

### Rate Limiting
- Authentication endpoints: 10 requests per 15 minutes
- General endpoints: 100 requests per 15 minutes

### Error Handling
- Comprehensive error responses
- Proper HTTP status codes
- Security-focused error messages in production

### Request Logging
- All requests logged with timestamp and method
- Activity logging for audit purposes

## Time Calculations

The system automatically calculates:
- **Regular Hours**: First 8 hours of work
- **Overtime**: Hours beyond 8 hours per day
- **Night Differential**: Work between 10 PM and 6 AM
- **Late Minutes**: Minutes late from 9:00 AM start time
- **Undertime**: Minutes short of 8-hour workday

## Database Collections

### users
User profiles and authentication data.

### attendance
Individual punch in/out records.

### dailySummaries
Aggregated daily time calculations.

### userPreferences
User-specific settings and preferences.

### userActivity
Audit log of user actions.

## Environment Variables

```bash
# Server Configuration
PORT=5001
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# Firebase Admin SDK
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_PRIVATE_KEY_ID=your_private_key_id
FIREBASE_PRIVATE_KEY=your_private_key
FIREBASE_CLIENT_EMAIL=your_client_email
FIREBASE_CLIENT_ID=your_client_id
FIREBASE_AUTH_URI=https://accounts.google.com/o/oauth2/auth
FIREBASE_TOKEN_URI=https://oauth2.googleapis.com/token
FIREBASE_AUTH_PROVIDER_X509_CERT_URL=https://www.googleapis.com/oauth2/v1/certs
```

## Development

### Running in Development Mode
```bash
npm run dev
```

### Running in Production Mode
```bash
npm start
```

### Health Check
```bash
curl http://localhost:5001/health
```

## Error Responses

All errors follow a consistent format:

```json
{
  "error": "Error Type",
  "message": "Detailed error message",
  "code": "specific_error_code" // when applicable
}
```

Common HTTP status codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request
- `401`: Unauthorized
- `403`: Forbidden
- `404`: Not Found
- `409`: Conflict
- `429`: Too Many Requests
- `500`: Internal Server Error

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the ISC License.