# Mini HCM - Time Tracking System

A modern, enterprise-grade Human Capital Management (HCM) Time Tracking System built with React, TypeScript, Vite, and Firebase. Features automatic time calculations, role-based access control, and comprehensive reporting.

## 🌟 Features

### For Employees
- **Punch In/Out**: Simple one-click time tracking
- **Real-time Status**: See current work session status
- **Daily Summary**: View today's hours with detailed breakdown
- **Weekly History**: 7-day attendance history with statistics
- **Automatic Calculations**: Regular hours, overtime, night differential, late/undertime tracking
- **Profile Management**: Update personal information and preferences
- **Dark Mode**: Toggle between light and dark themes

### For Administrators
- **Employee Dashboard**: Real-time overview of all employees
- **Punch Management**: Edit, add, or delete punch records
- **Comprehensive Reports**: Daily and weekly reports with visual charts
- **CSV Export**: Export attendance data for external analysis
- **User Management**: View and manage employee accounts
- **Data Recalculation**: Recalculate summaries when needed

### Technical Highlights
- **Lightning Fast**: Vite-powered development with instant HMR
- **Type-Safe**: Full TypeScript implementation
- **Responsive Design**: Works seamlessly on desktop and mobile
- **Real-time Sync**: Firebase Firestore for live data updates
- **Secure**: Role-based access control with Firebase Authentication
- **Modern UI**: Tailwind CSS with custom animations and glassmorphism effects
- **Performance Optimized**: Code splitting, lazy loading, and optimized builds

## 🛠️ Tech Stack

### Frontend
- **React 19** - Latest React with concurrent features
- **TypeScript** - Type-safe development
- **Vite 5** - Next-generation frontend tooling
- **Tailwind CSS 3** - Utility-first CSS framework
- **React Router 7** - Client-side routing
- **Lucide React** - Beautiful icon library
- **Recharts** - Composable charting library
- **Firebase SDK** - Authentication and Firestore client

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web application framework
- **Firebase Admin SDK** - Server-side Firebase operations
- **Firebase Firestore** - NoSQL cloud database
- **Firebase Authentication** - User authentication service

### Development Tools
- **Vitest** - Unit testing framework
- **ESLint** - Code linting
- **PostCSS** - CSS processing
- **Concurrently** - Run multiple commands simultaneously

## 📋 Prerequisites

- Node.js 16+ and npm
- Firebase project with:
  - Firestore Database enabled
  - Authentication enabled (Email/Password provider)
  - Admin SDK service account credentials

## 🚀 Quick Start

### 1. Clone and Install

```bash
# Clone the repository
git clone <repository-url>
cd mini-hcm-vite

# Install all dependencies (frontend + backend)
npm run install-all
```

### 2. Configure Environment

Create a `.env` file in the root directory:

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 3. Configure Backend

Create `src/server/.env`:

```env
PORT=5001
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# Firebase Admin SDK
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_PRIVATE_KEY_ID=your_private_key_id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=your_service_account@your_project.iam.gserviceaccount.com
FIREBASE_CLIENT_ID=your_client_id
FIREBASE_AUTH_URI=https://accounts.google.com/o/oauth2/auth
FIREBASE_TOKEN_URI=https://oauth2.googleapis.com/token
FIREBASE_AUTH_PROVIDER_X509_CERT_URL=https://www.googleapis.com/oauth2/v1/certs
```

### 4. Deploy Firebase Security Rules

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Deploy Firestore rules
firebase deploy --only firestore:rules,firestore:indexes
```

### 5. Run the Application

```bash
# Start both frontend and backend
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5001

## 📁 Project Structure

```
mini-hcm-vite/
├── public/                    # Static assets
│   ├── favicon.ico
│   └── manifest.json
├── src/
│   ├── components/           # React components
│   │   ├── admin/           # Admin-specific components
│   │   ├── auth/            # Authentication components
│   │   ├── charts/          # Chart components
│   │   ├── dashboard/       # Dashboard components
│   │   ├── layout/          # Layout components
│   │   └── ui/              # Reusable UI components
│   ├── config/              # Configuration files
│   │   └── firebase.ts      # Firebase configuration
│   ├── contexts/            # React Context providers
│   │   ├── AuthContext.tsx  # Authentication state
│   │   ├── DataContext.tsx  # Data management
│   │   └── ThemeContext.tsx # Theme management
│   ├── lib/                 # Utility libraries
│   │   ├── hooks/          # Custom React hooks
│   │   └── utils.ts        # Helper functions
│   ├── server/             # Backend API
│   │   ├── config/         # Server configuration
│   │   ├── middleware/     # Express middleware
│   │   ├── routes/         # API routes
│   │   └── index.js        # Server entry point
│   ├── services/           # Business logic services
│   │   ├── adminService.ts
│   │   └── attendanceService.ts
│   ├── utils/              # Utility functions
│   │   ├── csvExport.ts
│   │   ├── firestoreHelpers.ts
│   │   ├── initializeFirestore.ts
│   │   ├── performance.ts
│   │   ├── security.ts
│   │   └── validation.ts
│   ├── App.tsx             # Main App component
│   ├── main.tsx            # Application entry point
│   └── index.css           # Global styles
├── firestore.rules         # Firestore security rules
├── firestore.indexes.json  # Firestore indexes
├── firebase.json           # Firebase configuration
├── tailwind.config.js      # Tailwind CSS configuration
├── vite.config.ts          # Vite configuration
├── tsconfig.json           # TypeScript configuration
└── package.json            # Project dependencies
```

## 🎯 How It Works

### Authentication Flow

1. **User Registration**: New users register with email/password
2. **Firebase Auth**: Credentials stored securely in Firebase Authentication
3. **User Profile**: Profile created in Firestore with role (employee/admin)
4. **Protected Routes**: Routes protected based on authentication and role
5. **Token Management**: Firebase handles token refresh automatically

### Time Tracking Flow

1. **Punch In**: Employee clicks "Punch In" button
   - Creates attendance record with timestamp
   - Stores in Firestore `attendance` collection
   - Updates UI to show "Punched In" status

2. **Punch Out**: Employee clicks "Punch Out" button
   - Updates attendance record with punch out time
   - Calculates total hours, overtime, night differential
   - Calculates late minutes and undertime
   - Creates/updates daily summary

3. **Automatic Calculations**:
   - **Regular Hours**: First 8 hours of work
   - **Overtime**: Hours beyond 8 hours/day
   - **Night Differential**: Hours between 10 PM - 6 AM
   - **Late**: Minutes after scheduled start time (9:00 AM)
   - **Undertime**: Minutes short of 8-hour workday

### Data Structure

#### Users Collection
```typescript
{
  userId: string
  email: string
  firstName: string
  lastName: string
  role: 'employee' | 'admin'
  employeeId: string
  shift: {
    start: string  // "09:00"
    end: string    // "17:00"
  }
  status: 'active' | 'inactive'
  createdAt: Timestamp
  updatedAt: Timestamp
}
```

#### Attendance Collection
```typescript
{
  userId: string
  punchIn: Timestamp
  punchOut: Timestamp | null
  date: string  // "YYYY-MM-DD"
  totalHours: number
  regularHours: number
  overtime: number
  nightDifferential: number
  lateMinutes: number
  undertimeMinutes: number
  createdAt: Timestamp
  updatedAt: Timestamp
}
```

#### Daily Summaries Collection
```typescript
{
  userId: string
  date: string  // "YYYY-MM-DD"
  totalHours: number
  regularHours: number
  overtime: number
  nightDifferential: number
  lateMinutes: number
  undertimeMinutes: number
  firstPunchIn: Timestamp
  lastPunchOut: Timestamp
  updatedAt: Timestamp
}
```

## 🔐 Security

### Firestore Security Rules
- Users can only read/write their own data
- Admins have full access to all data
- Strict validation on all write operations
- Role-based access control enforced at database level

### API Security
- Firebase token verification on all endpoints
- Role-based middleware for admin routes
- Input validation and sanitization
- Rate limiting (configurable)
- CORS protection
- Security headers with Helmet.js

### Authentication
- Secure password requirements (min 6 characters)
- Firebase handles password hashing
- Token-based authentication
- Automatic token refresh
- Secure session management

## 📊 Available Scripts

```bash
# Development
npm run dev              # Start frontend + backend concurrently
npm run dev:frontend     # Start Vite dev server only
npm run dev:backend      # Start Express API server only

# Build & Preview
npm run build           # Build for production
npm run preview         # Preview production build

# Testing & Quality
npm run test            # Run Vitest tests
npm run lint            # Run ESLint

# Installation
npm run install-all     # Install all dependencies
```

## 🎨 UI Features

### Theme System
- **Light Mode**: Clean, professional light theme
- **Dark Mode**: Eye-friendly dark theme
- **System Preference**: Automatically detects system theme
- **Persistent**: Theme preference saved to localStorage
- **Smooth Transitions**: Animated theme switching

### Design Elements
- **Glassmorphism**: Modern glass-effect cards
- **Gradient Backgrounds**: Beautiful gradient overlays
- **Animations**: Smooth transitions and micro-interactions
- **Responsive**: Mobile-first responsive design
- **Accessibility**: ARIA labels and keyboard navigation

## 🔧 Configuration

### Time Calculation Settings
Located in `src/services/attendanceService.ts`:

```typescript
const WORK_HOURS_PER_DAY = 8
const WORK_START_TIME = '09:00'
const WORK_END_TIME = '17:00'
const NIGHT_SHIFT_START = 22  // 10 PM
const NIGHT_SHIFT_END = 6     // 6 AM
```

### Firebase Configuration
- Frontend: `.env` file in root
- Backend: `src/server/.env` file
- Security Rules: `firestore.rules`
- Indexes: `firestore.indexes.json`

## 📱 Usage Guide

### First Time Setup

1. **Start the application**: `npm run dev`
2. **Register first user**: Go to http://localhost:5173
3. **Create admin account**: Register with your email
4. **Promote to admin**: 
   - Go to Firebase Console → Firestore
   - Find your user document
   - Change `role` from `"employee"` to `"admin"`
5. **Login as admin**: Access admin features

### Employee Daily Workflow

1. **Login**: Enter email and password
2. **Punch In**: Click "Punch In" when starting work
3. **Work**: System tracks time automatically
4. **Punch Out**: Click "Punch Out" when ending work
5. **View Summary**: Check daily/weekly statistics

### Admin Workflow

1. **Login**: Use admin credentials
2. **Dashboard**: View all employee status
3. **Manage Attendance**: Edit/add/delete punch records
4. **Generate Reports**: View daily/weekly reports
5. **Export Data**: Download CSV reports

## 🚀 Deployment

### Frontend (Vercel/Netlify)

```bash
# Build the app
npm run build

# Deploy the dist/ folder
```

Environment variables needed:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

### Backend (Railway/Heroku/Render)

Deploy the `src/server` directory with environment variables from `src/server/.env`

### Firebase

```bash
# Deploy security rules and indexes
firebase deploy --only firestore:rules,firestore:indexes
```

## 🐛 Troubleshooting

### Common Issues

**Issue**: Firebase authentication errors
- **Solution**: Check Firebase project configuration in `.env`
- Verify Email/Password provider is enabled in Firebase Console

**Issue**: Backend connection errors
- **Solution**: Ensure backend is running on port 5001
- Check CORS configuration in `src/server/index.js`

**Issue**: Dark mode not working
- **Solution**: Clear browser cache and localStorage
- Check if `dark` class is applied to `<html>` element

**Issue**: Punch records not saving
- **Solution**: Check Firestore security rules are deployed
- Verify user is authenticated
- Check browser console for errors

## 📄 License

ISC License - See LICENSE file for details

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

## 📞 Support

For issues and questions:
- Check this README
- Review Firebase Console for service status
- Check browser console for errors
- Review `src/server/README.md` for API documentation

---

**Built with ❤️ using React, TypeScript, Vite, and Firebase**
