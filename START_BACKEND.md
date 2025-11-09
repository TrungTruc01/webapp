# 🚀 How to Start the Backend Server

## Quick Start

The backend server runs on port **5175** by default. To start it:

### Option 1: Development Mode (Recommended)
```bash
cd backend
npm run dev
```

This will:
- Start the server on `http://localhost:5175`
- Watch for file changes and auto-reload
- Show detailed error messages

### Option 2: Production Mode
```bash
cd backend
npm run build
npm start
```

## Prerequisites

Before starting the backend, make sure you have:

1. **MySQL Database Running**
   - Default: `localhost:3306`
   - Database name: `tzone_app` (or configure in `.env`)

2. **Environment Variables** (Optional)
   Create `backend/.env` file:
   ```env
   PORT=5175
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=tzone_app
   NODE_ENV=development
   ```

3. **Firebase Admin SDK** (Optional)
   - File: `backend/firebase-admin.json`
   - Or configure via environment variables

## Verify Backend is Running

Once started, you should see:
```
T-Zone API listening on http://localhost:5175
Environment: development
✅ MySQL connection OK
```

Test the health endpoint:
```bash
curl http://localhost:5175/health
```

## Note

**The frontend works fine without the backend!** It automatically falls back to Firestore when the backend is unavailable. The connection errors you see are expected and won't affect functionality.

If you want to suppress these errors completely, the code has been updated to only log unexpected errors (not connection refused errors).

