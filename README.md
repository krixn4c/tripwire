# Tripwire - IoT Intrusion Detection System

A comprehensive full-stack web application for managing IoT-based intrusion detection devices with real-time monitoring, alerting, and analytics.

## Features

### Backend
- **RESTful API** built with Express.js and MongoDB
- **Real-time Communication** using Socket.IO and MQTT
- **Authentication & Authorization** with JWT tokens
- **Device Management** - Register, monitor, and control Tripwire devices
- **Alert System** - Real-time intrusion detection alerts with severity levels
- **Analytics Dashboard** - Performance metrics and trend analysis
- **Security** - Rate limiting, helmet middleware, input validation

### Frontend
- **Modern React UI** with Vite and Tailwind CSS
- **Real-time Updates** via WebSocket connections
- **Interactive Dashboard** with charts and statistics
- **Device Management** - Arm/disarm devices, monitor status
- **Alert Management** - Acknowledge and resolve security alerts
- **Analytics** - Visualize trends and device performance
- **Responsive Design** - Works on desktop and mobile

## Tech Stack

**Backend:**
- Node.js + Express.js
- MongoDB with Mongoose
- Socket.IO for real-time communication
- MQTT for IoT device communication
- JWT for authentication
- Bcrypt for password hashing

**Frontend:**
- React 18
- Vite
- Tailwind CSS
- React Router
- Axios
- Recharts for data visualization
- Lucide React for icons

## Installation

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (local or cloud instance)
- MQTT Broker (optional, for IoT device integration)

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env with your configuration
# MONGODB_URI=mongodb://localhost:27017/tripwire
# JWT_SECRET=your-secret-key
# MQTT_BROKER_URL=mqtt://localhost:1883

# Start development server
npm run dev
```

The backend will run on `http://localhost:5000`

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will run on `http://localhost:3000` and proxy API requests to the backend.

## Usage

### 1. Register an Account
Navigate to `/register` and create a new account with:
- Username (min 3 characters)
- Email address
- Password (min 6 characters)
- Phone number (optional)

### 2. Add Devices
Once logged in, go to the Devices page and add your Tripwire IoT devices:
- Device ID (unique identifier)
- Device name
- Location/zone
- Configuration settings

### 3. Monitor Alerts
The system automatically receives alerts from connected devices via MQTT:
- Real-time notifications
- Severity-based categorization
- Acknowledge and resolve alerts
- View alert history

### 4. View Analytics
Access the Analytics page for:
- Alert trends over time
- Device performance metrics
- Zone-based statistics
- Battery levels and uptime

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile

### Devices
- `GET /api/devices` - List all devices
- `POST /api/devices` - Add new device
- `GET /api/devices/:id` - Get device details
- `PUT /api/devices/:id` - Update device
- `DELETE /api/devices/:id` - Delete device
- `PATCH /api/devices/:id/arm` - Arm/disarm device

### Alerts
- `GET /api/alerts` - List alerts
- `GET /api/alerts/:id` - Get alert details
- `POST /api/alerts` - Create alert (from devices)
- `PATCH /api/alerts/:id/acknowledge` - Acknowledge alert
- `PATCH /api/alerts/:id/resolve` - Resolve alert

### Analytics
- `GET /api/analytics/dashboard` - Dashboard statistics
- `GET /api/analytics/alerts/trends` - Alert trends
- `GET /api/analytics/devices/performance` - Device metrics

## MQTT Integration

Devices publish to these topics:
- `tripwire/{deviceId}/status` - Device status updates
- `tripwire/{deviceId}/alert` - Intrusion alerts
- `tripwire/{deviceId}/data` - Sensor data

Server publishes commands to:
- `tripwire/{deviceId}/command` - Device commands

### Message Format

**Status Update:**
```json
{
  "status": "online",
  "battery": {
    "level": 85,
    "isCharging": false
  },
  "firmware": {
    "version": "1.2.0"
  }
}
```

**Alert:**
```json
{
  "type": "intrusion",
  "severity": "high",
  "description": "Motion detected in Zone A",
  "sensorData": {
    "motion": true,
    "timestamp": "2026-11-27T10:30:00Z"
  },
  "imageUrl": "https://..."
}
```

## Deployment

### Backend
1. Set environment variables for production
2. Use a process manager like PM2
3. Set up MongoDB replica set for production
4. Configure SSL/TLS certificates
5. Set up reverse proxy (nginx)

### Frontend
```bash
npm run build
# Deploy the dist/ folder to your web server
```

## Security Features

- Password hashing with bcrypt
- JWT token-based authentication
- Rate limiting on API endpoints
- Helmet middleware for security headers
- Input validation and sanitization
- CORS protection
- MongoDB injection protection

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - See LICENSE file for details

## Support

For issues and questions, please open an issue on GitHub.

## Acknowledgments

Based on the Tripwire IoT Intrusion Detection System project specifications.
