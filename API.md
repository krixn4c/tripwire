# API Documentation

Base URL: `http://localhost:5000/api`

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "password123",
  "phone": "+1234567890"
}

Response: 201 Created
{
  "success": true,
  "token": "jwt-token",
  "user": {
    "id": "user-id",
    "username": "johndoe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}

Response: 200 OK
{
  "success": true,
  "token": "jwt-token",
  "user": {
    "id": "user-id",
    "username": "johndoe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

### Get Current User
```http
GET /api/auth/me
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "user": {
    "id": "user-id",
    "username": "johndoe",
    "email": "john@example.com",
    "role": "user",
    "notificationPreferences": {
      "email": true,
      "sms": false,
      "push": true
    }
  }
}
```

## Devices

### List Devices
```http
GET /api/devices?status=online&zone=Zone A
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "count": 5,
  "devices": [
    {
      "_id": "device-id",
      "deviceId": "TRIP-001",
      "name": "Front Door Sensor",
      "type": "tripwire",
      "location": {
        "zone": "Zone A",
        "coordinates": {
          "latitude": 40.7128,
          "longitude": -74.0060
        }
      },
      "status": "online",
      "battery": {
        "level": 85,
        "lastCharged": "2026-11-20T10:00:00Z",
        "isCharging": false
      },
      "isArmed": true,
      "lastSeen": "2026-11-27T16:45:00Z"
    }
  ]
}
```

### Create Device
```http
POST /api/devices
Authorization: Bearer <token>
Content-Type: application/json

{
  "deviceId": "TRIP-002",
  "name": "Back Door Sensor",
  "type": "tripwire",
  "location": {
    "zone": "Zone B",
    "description": "Back entrance"
  },
  "settings": {
    "sensitivity": 7,
    "captureImages": true
  }
}

Response: 201 Created
{
  "success": true,
  "device": { ... }
}
```

### Update Device
```http
PUT /api/devices/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Updated Name",
  "settings": {
    "sensitivity": 8
  }
}

Response: 200 OK
{
  "success": true,
  "device": { ... }
}
```

### Arm/Disarm Device
```http
PATCH /api/devices/:id/arm
Authorization: Bearer <token>
Content-Type: application/json

{
  "isArmed": true
}

Response: 200 OK
{
  "success": true,
  "device": { ... }
}
```

### Delete Device
```http
DELETE /api/devices/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "message": "Device deleted"
}
```

## Alerts

### List Alerts
```http
GET /api/alerts?status=new&severity=high&limit=50
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "count": 10,
  "stats": {
    "new": 5,
    "acknowledged": 3,
    "resolved": 2
  },
  "alerts": [
    {
      "_id": "alert-id",
      "device": {
        "_id": "device-id",
        "name": "Front Door Sensor",
        "deviceId": "TRIP-001"
      },
      "type": "intrusion",
      "severity": "high",
      "status": "new",
      "description": "Motion detected",
      "details": {
        "sensorData": { ... },
        "imageUrl": "https://..."
      },
      "location": {
        "zone": "Zone A"
      },
      "createdAt": "2026-11-27T16:30:00Z"
    }
  ]
}
```

### Get Alert Details
```http
GET /api/alerts/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "alert": { ... }
}
```

### Create Alert (from IoT device)
```http
POST /api/alerts
Authorization: Bearer <token>
Content-Type: application/json

{
  "deviceId": "TRIP-001",
  "type": "intrusion",
  "severity": "high",
  "description": "Intrusion detected",
  "details": {
    "sensorData": {
      "motion": true,
      "timestamp": "2026-11-27T16:30:00Z"
    }
  }
}

Response: 201 Created
{
  "success": true,
  "alert": { ... }
}
```

### Acknowledge Alert
```http
PATCH /api/alerts/:id/acknowledge
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "alert": { ... }
}
```

### Resolve Alert
```http
PATCH /api/alerts/:id/resolve
Authorization: Bearer <token>
Content-Type: application/json

{
  "action": "Investigated - false alarm",
  "notes": "Wind triggered sensor"
}

Response: 200 OK
{
  "success": true,
  "alert": { ... }
}
```

## Analytics

### Dashboard Analytics
```http
GET /api/analytics/dashboard
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": {
    "devices": {
      "total": 10,
      "online": 8,
      "offline": 2,
      "armed": 7,
      "lowBattery": 1
    },
    "alerts": {
      "total": 50,
      "bySeverity": {
        "critical": 5,
        "high": 15,
        "medium": 20,
        "low": 10
      },
      "byStatus": {
        "new": 10,
        "acknowledged": 15,
        "resolved": 25
      },
      "timeline": [
        {
          "_id": "2026-11-20",
          "count": 8
        }
      ]
    },
    "topZones": [
      {
        "_id": "Zone A",
        "count": 25
      }
    ]
  }
}
```

### Alert Trends
```http
GET /api/analytics/alerts/trends?period=7d
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "period": "7d",
  "data": [
    {
      "_id": {
        "date": "2026-11-20",
        "severity": "high"
      },
      "count": 5
    }
  ]
}
```

### Device Performance
```http
GET /api/analytics/devices/performance
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "data": [
    {
      "deviceId": "TRIP-001",
      "name": "Front Door Sensor",
      "zone": "Zone A",
      "status": "online",
      "alerts30d": 15,
      "batteryLevel": 85,
      "uptime": 43200,
      "lastSeen": "2026-11-27T16:45:00Z"
    }
  ]
}
```

## WebSocket Events

Connect to WebSocket with authentication:
```javascript
const socket = io('http://localhost:5000', {
  auth: { token: 'jwt-token' }
});
```

### Events from Server

**New Alert:**
```javascript
socket.on('newAlert', (alert) => {
  console.log('New alert:', alert);
});
```

**Device Update:**
```javascript
socket.on('deviceUpdate', (data) => {
  console.log('Device update:', data);
});
```

**Status Update:**
```javascript
socket.on('statusUpdate', (status) => {
  console.log('Status update:', status);
});
```

### Events to Server

**Subscribe to Device:**
```javascript
socket.emit('subscribeToDevice', deviceId);
```

**Unsubscribe from Device:**
```javascript
socket.emit('unsubscribeFromDevice', deviceId);
```

## Error Responses

```http
400 Bad Request
{
  "error": "Validation error message",
  "errors": [ ... ]
}

401 Unauthorized
{
  "error": "Not authorized, no token"
}

403 Forbidden
{
  "error": "User role 'user' is not authorized"
}

404 Not Found
{
  "error": "Resource not found"
}

500 Internal Server Error
{
  "error": "Internal server error message"
}
```

## Rate Limiting

API endpoints are rate limited to 100 requests per 15 minutes per IP address.

Rate limit headers:
- `X-RateLimit-Limit`: Request limit
- `X-RateLimit-Remaining`: Remaining requests
- `X-RateLimit-Reset`: Time when limit resets
