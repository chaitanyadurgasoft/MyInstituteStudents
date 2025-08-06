const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Service URLs from environment
const services = {
  user: process.env.USER_SERVICE_URL || 'http://user-service:3001',
  course: process.env.COURSE_SERVICE_URL || 'http://course-service:3002',
  enrollment: process.env.ENROLLMENT_SERVICE_URL || 'http://enrollment-service:3003',
  notification: process.env.NOTIFICATION_SERVICE_URL || 'http://notification-service:3004'
};

// Proxy configurations
const createProxy = (target) => createProxyMiddleware({
  target,
  changeOrigin: true,
  pathRewrite: {
    '^/api/v1/users': '/api/users',
    '^/api/v1/courses': '/api/courses',
    '^/api/v1/enrollments': '/api/enrollments',
    '^/api/v1/notifications': '/api/notifications'
  },
  onError: (err, req, res) => {
    console.error('Proxy Error:', err.message);
    res.status(503).json({ error: 'Service temporarily unavailable' });
  }
});

// Route proxying
app.use('/api/v1/users', createProxy(services.user));
app.use('/api/v1/courses', createProxy(services.course));
app.use('/api/v1/enrollments', createProxy(services.enrollment));
app.use('/api/v1/notifications', createProxy(services.notification));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    services: services 
  });
});

// Default route
app.get('/', (req, res) => {
  res.json({
    message: 'Edureka API Gateway',
    version: '1.0.0',
    endpoints: {
      users: '/api/v1/users',
      courses: '/api/v1/courses',
      enrollments: '/api/v1/enrollments',
      notifications: '/api/v1/notifications'
    }
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`API Gateway running on port ${PORT}`);
});

