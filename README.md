# Real-Time Crypto Scraper & Dashboard

A full-stack real-time cryptocurrency dashboard with user authentication that scrapes the top 200 cryptocurrencies from LiveCoinWatch, stores historical data in PostgreSQL, and provides per-user analytics, watchlists, and alerts through a React frontend with WebSocket real-time updates.

## Setup Instructions

### Prerequisites
- Node.js (v18+)
- PostgreSQL (v12+)
- npm or yarn

> **Note:** This project uses Prisma for database management. The Prisma CLI is included as a dev dependency and accessed via `npx` commands.

### Database Setup
1. Create a PostgreSQL database:
```sql
CREATE DATABASE crypto_db;
CREATE USER crypto_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE crypto_db TO crypto_user;
```

### Backend Setup
1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp env.example .env
```

4. Update `.env` with your database credentials (see `env.example` for all available options):
```env
DATABASE_URL=postgresql://crypto_user:your_password@localhost:5432/crypto_db

PORT=3001
NODE_ENV=development

SCRAPING_INTERVAL_MINUTES=1
LIVECOINWATCH_URL=https://www.livecoinwatch.com

WEBSOCKET_PORT=3002

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
```

5. Generate Prisma client:
```bash
npm run db:generate
```

6. Run database migrations:
```bash
npm run db:migrate
```

7. Start the backend server:
```bash
npm run dev
```


The backend will be available at `http://localhost:3001`
WebSocket server will be available at `ws://localhost:3002`

### Frontend Setup
1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. (Optional) Create environment file for custom configuration:
```bash
cp .env.example .env
# Edit .env with your custom URLs if needed
```

4. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

## Environment Variables

### Backend Environment Variables
All backend environment variables are documented in `backend/env.example`. Key variables include:

- **DATABASE_URL**: PostgreSQL connection string
- **SCRAPING_INTERVAL_MINUTES**: How often to scrape data (supports decimals, e.g., 0.5 for 30 seconds)
- **JWT_SECRET** & **JWT_REFRESH_SECRET**: JWT signing secrets (change in production)
- **WEBSOCKET_PORT**: Port for WebSocket server (default: 3002)
- **PORT**: API server port (default: 3001)

### Frontend Environment Variables
Frontend environment variables are optional and documented in `frontend/.env.example`. The app uses sensible defaults if no `.env` file is provided:

- **VITE_API_URL**: Backend API base URL (defaults to `http://localhost:3001/api`)
- **VITE_WS_URL**: WebSocket server URL for real-time updates (defaults to `ws://localhost:3002`)

## API Documentation

### Base URL
```
http://localhost:3001/api
```

### Authentication
All authenticated endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <access_token>
```

### Standard Response Format
All API responses follow this format:
```json
{
  "success": boolean,
  "data": any,
  "error": string (only on error),
  "timestamp": string
}
```

### Endpoints

#### Authentication

##### POST `/auth/register`
Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "username": "username",
  "password": "SecurePass123!",
  "firstName": "John", // optional
  "lastName": "Doe"    // optional
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "username": "username",
      "firstName": "John",
      "lastName": "Doe",
      "role": "USER",
      "createdAt": "2024-01-01T12:00:00Z"
    },
    "accessToken": "jwt_token",
    "refreshToken": "refresh_token"
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

##### POST `/auth/login`
Authenticate a user.

**Request Body:**
```json
{
  "identifier": "username_or_email",
  "password": "SecurePass123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "username": "username",
      "firstName": "John",
      "lastName": "Doe",
      "role": "USER",
      "createdAt": "2024-01-01T12:00:00Z"
    },
    "accessToken": "jwt_token",
    "refreshToken": "refresh_token"
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

##### POST `/auth/refresh`
Refresh an expired access token.

**Request Body:**
```json
{
  "refreshToken": "refresh_token"
}
```

##### POST `/auth/logout` *(Requires Auth)*
Logout and revoke refresh token.

**Request Body:**
```json
{
  "refreshToken": "refresh_token"
}
```

##### GET `/auth/profile` *(Requires Auth)*
Get current user profile.

#### User Management

##### GET `/users/profile` *(Requires Auth)*
Get current user's profile (same as `/auth/profile`).

##### PATCH `/users/profile` *(Requires Auth)*
Update user profile.

**Request Body:**
```json
{
  "firstName": "John",    // optional
  "lastName": "Doe",      // optional
  "email": "new@email.com" // optional
}
```

##### PATCH `/users/change-password` *(Requires Auth)*
Change user password.

**Request Body:**
```json
{
  "currentPassword": "OldPass123!",
  "newPassword": "NewPass123!"
}
```

##### GET `/users/all` *(Admin Only)*
Get all users (admin access required).

#### Cryptocurrency Data

##### GET `/crypto/latest`
Get the latest cryptocurrency data with pagination.

**Query Parameters:**
- `page` (default: 1) - Page number
- `limit` (default: 50, max: 200) - Items per page

**Response:**
```json
{
  "success": true,
  "data": {
    "cryptos": [
      {
        "id": "uuid",
        "name": "Bitcoin",
        "symbol": "BTC",
        "price": 45000.50,
        "change_24h": 2.35,
        "market_cap": 850000000000,
        "volume_24h": 25000000000,
        "rank": 1,
        "scraped_at": "2024-01-01T12:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 200,
      "totalPages": 4,
      "hasNext": true,
      "hasPrev": false
    },
    "message": "Optional status message"
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

##### GET `/crypto/history/:crypto_id`
Get historical price data for a specific cryptocurrency.

**Query Parameters:**
- `start_date` (optional) - Start date (YYYY-MM-DD format)
- `end_date` (optional) - End date (YYYY-MM-DD format)
- `page` (default: 1) - Page number
- `limit` (default: 50) - Items per page

##### GET `/crypto/search/:symbol`
Search for cryptocurrencies by symbol.

#### Analytics

##### GET `/analytics`
Get market analytics and statistics.

**Response:**
```json
{
  "success": true,
  "data": {
    "total_market_cap": 2500000000000,
    "total_volume_24h": 75000000000,
    "average_change_24h": 1.25,
    "top_gainers": [...],
    "top_losers": [...],
    "market_dominance": {...}
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

#### Watchlist *(Requires Auth)*

##### GET `/watchlist`
Get current user's watchlist.

##### POST `/watchlist`
Add cryptocurrency to current user's watchlist.

**Request Body:**
```json
{
  "crypto_id": "uuid"
}
```

##### DELETE `/watchlist/:crypto_id`
Remove cryptocurrency from current user's watchlist.

#### Alerts *(Requires Auth)*

##### GET `/alerts`
Get current user's alerts.

##### POST `/alerts`
Create a new price/change alert.

**Request Body:**
```json
{
  "crypto_id": "uuid",
  "condition_type": "price_above", // price_above, price_below, change_above, change_below
  "threshold_value": 50000.00
}
```

##### PATCH `/alerts/:alert_id/toggle`
Toggle alert active status (activate/deactivate).

##### DELETE `/alerts/:alert_id`
Delete an alert.

#### Health Check

##### GET `/health`
Check service health status.

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-01T12:00:00Z",
  "services": {
    "api": "running",
    "websocket": "running",
    "database": "connected"
  }
}

## WebSocket Events

### Connection
The WebSocket server accepts connections at `ws://localhost:3002`

**Connection URL:**
```
ws://localhost:3002
```

### Message Format
All WebSocket messages follow this format:
```json
{
  "type": "message_type",
  "data": {...},
  "timestamp": "2024-01-01T12:00:00Z"
}
```

### Event Types

#### Client → Server Events

##### Subscribe to Updates
```json
{
  "type": "subscribe",
  "data": {}
}
```

##### Ping/Keep-Alive
```json
{
  "type": "ping",
  "data": {}
}
```

#### Server → Client Events

##### Connection Confirmation
Sent when client successfully subscribes:
```json
{
  "type": "subscription",
  "data": {
    "message": "Subscribed to updates"
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

##### Ping Response
```json
{
  "type": "pong",
  "data": {
    "message": "pong"
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

##### Crypto Data Updates
Sent when new cryptocurrency data is scraped (every 1 minute by default):
```json
{
  "type": "snapshot_update",
  "data": {
    "count": 200,
    "timestamp": "2024-01-01T12:00:00Z",
    "latest": [
      {
        "id": "uuid",
        "name": "Bitcoin",
        "symbol": "BTC",
        "price": 45000.50,
        "change_24h": 2.35,
        "market_cap": 850000000000,
        "volume_24h": 25000000000,
        "rank": 1,
        "scraped_at": "2024-01-01T12:00:00Z"
      }
      // ... up to 10 latest entries
    ]
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

##### Price/Change Alerts
Sent when a user's alert condition is triggered:
```json
{
  "type": "alert_triggered",
  "data": {
    "alert_id": "uuid",
    "crypto_symbol": "BTC",
    "crypto_name": "Bitcoin",
    "condition_type": "price_above",
    "threshold_value": 44000,
    "current_price": 45000,
    "current_change": 2.35,
    "message": "BTC price ($45000) is above your alert threshold of $44000"
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

**Alert Condition Types:**
- `price_above` - Crypto price is above threshold
- `price_below` - Crypto price is below threshold  
- `change_above` - 24h change percentage is above threshold
- `change_below` - 24h change percentage is below threshold

##### Error Messages
```json
{
  "type": "error",
  "data": {
    "message": "Unknown message type"
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

### WebSocket Usage Example

```javascript
const ws = new WebSocket('ws://localhost:3002');

ws.onopen = () => {
  // Subscribe to updates
  ws.send(JSON.stringify({
    type: 'subscribe',
    data: {}
  }));
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  
  switch (message.type) {
    case 'snapshot_update':
      console.log(`New crypto data: ${message.data.count} coins`);
      // Update UI with latest crypto data
      break;
      
    case 'alert_triggered':
      console.log(`Alert: ${message.data.message}`);
      // Show notification to user
      break;
      
    case 'subscription':
      console.log('Successfully subscribed to updates');
      break;
  }
};

// Keep connection alive
setInterval(() => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'ping', data: {} }));
  }
}, 30000);
```

## Database Schema

### Tables
- **cryptocurrencies** - Master list of cryptocurrencies
- **crypto_snapshots** - Historical price/volume data
- **users** - User accounts
- **watchlists** - User cryptocurrency watchlists
- **alerts** - Price and change alerts

### Indexes
- Optimized indexes on `scraped_at`, `rank`, `crypto_id` for fast queries
- Unique constraints on symbols and user-crypto relationships

## Design Decisions

### Backend Architecture
- **Express.js** for REST API with TypeScript for type safety
- **PostgreSQL** for reliable data storage with ACID properties
- **WebSocket** server for real-time updates to avoid polling
- **Joi validation** for comprehensive input validation
- **Cron jobs** for automated scraping every minute
- **Connection pooling** for database performance

### Frontend Architecture
- **React with TypeScript** for type-safe component development
- **Vite** for fast development and building
- **Tailwind CSS** for utility-first styling
- **Recharts** for responsive data visualization
- **Custom hooks** for WebSocket management and reusable logic

### Data Scraping Strategy
- **LiveCoinWatch API** for primary data collection
- **HTML parsing fallback** with Cheerio if API fails
- **Robust error handling** with retry mechanisms
- **Data normalization** for consistent number formatting

### Real-time Updates
- **WebSocket connections** for low-latency updates
- **Automatic reconnection** with exponential backoff
- **Message queueing** for offline resilience
- **Connection status indicators** for user feedback

### Performance Optimizations
- **Database indexes** on frequently queried columns
- **Pagination** for large datasets
- **Memoization** in React components
- **Lazy loading** of historical data
- **Connection pooling** for database efficiency

### Security Considerations
- **Input validation** on all endpoints
- **CORS configuration** for cross-origin requests
- **Helmet.js** for security headers
- **Environment variables** for sensitive configuration
- **SQL injection prevention** with parameterized queries

## Development Workflow

### First Time Setup (Complete Installation)
```bash
# 1. Clone the repository
git clone <repository-url>
cd techJarTask

# 2. Backend setup
cd backend
npm install                # Install dependencies
cp env.example .env        # Create environment file (edit with your database credentials)
npm run db:generate        # Generate Prisma client
npm run db:migrate         # Run database migrations
npm run dev               # Start backend server

# 3. Frontend setup (in a new terminal)
cd ../frontend
npm install               # Install dependencies
npm run dev              # Start frontend development server
```
