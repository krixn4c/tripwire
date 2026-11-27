# Tripwire Deployment Guide

## Prerequisites

- Node.js 18+ installed
- MongoDB instance (local or cloud)
- MQTT broker (optional, for IoT devices)
- Git

## Quick Start

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your configuration
npm run dev
```

**Required Environment Variables:**
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT tokens (use strong random string)
- `PORT` - Backend port (default: 5000)
- `MQTT_BROKER_URL` - MQTT broker URL (optional)

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:3000`

### 3. Access the Application

1. Open `http://localhost:3000`
2. Register a new account
3. Add your Tripwire devices
4. Start monitoring!

## Production Deployment

### Backend (Node.js)

**Using PM2:**

```bash
cd backend
npm install -g pm2
pm2 start server.js --name tripwire-api
pm2 save
pm2 startup
```

**Environment Variables for Production:**
```bash
NODE_ENV=production
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/tripwire
JWT_SECRET=your-very-long-secure-random-string
JWT_EXPIRE=7d
FRONTEND_URL=https://yourdomain.com
MQTT_BROKER_URL=mqtt://your-broker:1883
```

**Nginx Configuration:**

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # WebSocket support
    location /socket.io/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

### Frontend (React)

**Build for Production:**

```bash
cd frontend
npm run build
```

**Deploy to Nginx:**

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    root /var/www/tripwire/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

**Deploy to Vercel/Netlify:**

1. Connect your GitHub repository
2. Set build command: `npm run build`
3. Set output directory: `dist`
4. Add environment variable: `VITE_API_URL=https://api.yourdomain.com`

### Database (MongoDB)

**Local MongoDB:**
```bash
mongod --dbpath /data/tripwire
```

**MongoDB Atlas (Cloud):**
1. Create cluster at mongodb.com/cloud/atlas
2. Create database user
3. Whitelist IP addresses
4. Get connection string
5. Update `MONGODB_URI` in backend .env

### SSL/TLS (Let's Encrypt)

```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d api.yourdomain.com
sudo certbot renew --dry-run
```

## Docker Deployment

**Backend Dockerfile:**

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["node", "server.js"]
```

**Docker Compose:**

```yaml
version: '3.8'
services:
  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      - MONGODB_URI=mongodb://mongo:27017/tripwire
      - JWT_SECRET=${JWT_SECRET}
    depends_on:
      - mongo

  frontend:
    build: ./frontend
    ports:
      - "3000:80"
    depends_on:
      - backend

  mongo:
    image: mongo:7
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db

volumes:
  mongodb_data:
```

## MQTT Broker Setup

**Using Mosquitto:**

```bash
# Install
sudo apt-get install mosquitto mosquitto-clients

# Configure
sudo nano /etc/mosquitto/mosquitto.conf

# Add:
listener 1883
allow_anonymous false
password_file /etc/mosquitto/passwd

# Create user
sudo mosquitto_passwd -c /etc/mosquitto/passwd tripwire

# Restart
sudo systemctl restart mosquitto
```

## Monitoring & Logging

**PM2 Logs:**
```bash
pm2 logs tripwire-api
pm2 monit
```

**Application Logs:**
- Backend logs to console (capture with PM2)
- Frontend logs to browser console
- MongoDB logs: `/var/log/mongodb/mongod.log`

## Backup Strategy

**MongoDB Backup:**
```bash
# Daily backup
mongodump --uri="mongodb://localhost:27017/tripwire" --out=/backups/$(date +%Y%m%d)

# Restore
mongorestore --uri="mongodb://localhost:27017/tripwire" /backups/20261127
```

## Troubleshooting

**Backend won't start:**
- Check MongoDB connection
- Verify environment variables
- Check port 5000 availability: `lsof -i :5000`

**Frontend API errors:**
- Verify VITE_API_URL or proxy configuration
- Check CORS settings in backend
- Ensure backend is running

**WebSocket connection failed:**
- Check firewall rules
- Verify nginx WebSocket proxy config
- Check JWT token validity

**MQTT devices not connecting:**
- Verify broker URL and credentials
- Check firewall port 1883
- Test with mosquitto_pub: `mosquitto_pub -h localhost -t test -m "hello"`

## Performance Optimization

**Backend:**
- Enable MongoDB indexes (automatically created)
- Use Redis for session storage (optional)
- Enable gzip compression
- Implement rate limiting (included)

**Frontend:**
- Code splitting (Vite default)
- Image optimization
- CDN for static assets
- Service worker for caching

## Security Checklist

- [ ] Strong JWT_SECRET (32+ characters)
- [ ] MongoDB authentication enabled
- [ ] HTTPS/TLS certificates installed
- [ ] Rate limiting configured
- [ ] CORS properly configured
- [ ] Environment variables secured
- [ ] Regular security updates
- [ ] Firewall rules configured
- [ ] Strong user passwords enforced
- [ ] Regular backups scheduled

## Scaling

**Horizontal Scaling:**
- Load balancer (nginx/HAProxy)
- Multiple backend instances
- MongoDB replica set
- Redis for session sharing

**Vertical Scaling:**
- Increase server resources
- Optimize database queries
- Implement caching strategy

## Support

For issues and questions:
- GitHub Issues: [repository-url]
- Documentation: [docs-url]
- Email: support@tripwire.com
