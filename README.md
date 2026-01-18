# Backend API - Athlete Performance Tracker

## Quick Start

### Installation
```bash
npm install
```

### Database Setup
```bash
npm run init-db
```

### Development Server
```bash
npm run dev
```

### Production Server
```bash
npm start
```

## Default Credentials

**Coach Account**
- Username: `coach`
- Password: `coach123`
- Permissions: Full CRUD access

**Viewer Account**
- Username: `viewer`
- Password: `viewer123`
- Permissions: Read-only access

## API Endpoints

All endpoints (except login) require `Authorization: Bearer <token>` header.

### Authentication

**POST** `/api/auth/login`
```json
{
  "username": "coach",
  "password": "coach123"
}
```

**GET** `/api/auth/me`
Returns current user info

### Athletes

**GET** `/api/athletes` - Get all athletes

**GET** `/api/athletes/:id` - Get athlete by ID

**POST** `/api/athletes` (Coach only)
```json
{
  "name": "John Doe",
  "age": 25,
  "sport": "Track & Field"
}
```

**PUT** `/api/athletes/:id` (Coach only)

**DELETE** `/api/athletes/:id` (Coach only)

### Scores

**GET** `/api/scores/athlete/:athleteId` - Get all scores for athlete

**POST** `/api/scores` (Coach only)
```json
{
  "athlete_id": 1,
  "test_type_id": 1,
  "value": 4.2
}
```

**DELETE** `/api/scores/:id` (Coach only)

### Test Types

**GET** `/api/test-types` - Get all test types

Default test types:
1. 30m Sprint (seconds) - lower is better
2. Vertical Jump (cm) - higher is better
3. 1 Mile Run (minutes) - lower is better
4. Bench Press (kg) - higher is better

### Leaderboard

**GET** `/api/leaderboard` - Get complete leaderboard

**GET** `/api/leaderboard/athlete/:id` - Get detailed athlete stats

## Environment Variables

Create `.env` file:
```env
PORT=5000
JWT_SECRET=your_secret_key
NODE_ENV=development
```

## Database

SQLite database: `athlete_tracker.db`

To reset database:
```bash
rm athlete_tracker.db
npm run init-db
```

## Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with auto-reload
- `npm run init-db` - Initialize/reset database
