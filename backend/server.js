const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Connect to Database
connectDB();

const app = express();

// Middleware
app.use(helmet()); // Security
app.use(cors()); // CORS
app.use(express.json()); // Parse JSON bodies
app.use(morgan('dev')); // Logging in dev mode

// Routes
const testRoutes = require('./routes/testRoutes');
const paypalRoutes = require('./routes/paypalRoutes');
const donationRoutes = require('./routes/donationRoutes');
const authRoutes = require('./routes/authRoutes');
const inquiryRoutes = require('./routes/inquiryRoutes');
const newsletterRoutes = require('./routes/newsletterRoutes');
const settingRoutes = require('./routes/settingRoutes');
const emailLogRoutes = require('./routes/emailLogRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const eventRegistrationRoutes = require('./routes/eventRegistrationRoutes');

// Welcome route
app.get('/', (req, res) => {
  res.status(200).json({ message: 'Patel Foundation API is running...' });
});

// Ping endpoint for anti-sleep and monitoring
app.get('/ping', (req, res) => {
  const timestamp = new Date().toISOString();
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  const userAgent = req.headers['user-agent'] || 'unknown';
  
  console.log("🔥 UPTIME PING RECEIVED:", timestamp);
  console.log(`[Health Check] IP: ${ip} | User-Agent: ${userAgent}`);
  
  res.status(200).json({
    status: 'ok',
    message: 'Patel Foundation backend is alive'
  });
});

// Mount routes
app.use('/api', testRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/paypal', paypalRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/inquiries', inquiryRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/logs', emailLogRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/event-registration', eventRegistrationRoutes);
// Alias for clients that use the singular donation endpoint path
app.use('/api/donation', donationRoutes);

// Error Handling (Basic)
app.use((err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode).json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

const PORT = process.env.PORT || 5000;

// Setup HTTP server and Socket.io
const http = require('http');
const { Server } = require('socket.io');

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || '*',
    methods: ['GET', 'POST', 'PUT']
  }
});

// Configure Socket.IO connection
io.on('connection', (socket) => {
    console.log('[Socket.io] Admin client connected:', socket.id);
    socket.on('disconnect', () => {
        console.log('[Socket.io] Admin client disconnected:', socket.id);
    });
});

// Export io globally for controllers to use
app.set('io', io);

// --- KEEP ALIVE MECHANISM (Render Free Tier) ---
const https = require('https');

// Self-ping every 14 minutes to prevent sleep
setInterval(() => {
  if (process.env.NODE_ENV === 'production' && process.env.BACKEND_URL) {
    console.log('[Keep-Alive] Pinging self to stay awake...');
    const pingUrl = `${process.env.BACKEND_URL.replace(/\/$/, '')}/ping`;
    const protocolClient = pingUrl.startsWith('https') ? https : http;
    
    protocolClient.get(pingUrl, (res) => {
      console.log(`[Keep-Alive] Status: ${res.statusCode}`);
    }).on('error', (err) => {
      console.error(`[Keep-Alive] Error: ${err.message}`);
    });
  }
}, 14 * 60 * 1000); 

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
