const express = require('express');
const { Pool } = require('pg');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3004;

// Database connection
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'edureka_db',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASSWORD || 'password123'
});

// Email transporter setup
const transporter = nodemailer.createTransporter({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'notification-service',
    timestamp: new Date().toISOString() 
  });
});

// Get all notifications
app.get('/api/notifications', async (req, res) => {
  try {
    const { user_id, type, is_read } = req.query;
    let query = 'SELECT * FROM notifications WHERE 1=1';
    const params = [];
    let paramCount = 0;

    if (user_id) {
      paramCount++;
      query += ` AND user_id = ${paramCount}`;
      params.push(user_id);
    }

    if (type) {
      paramCount++;
      query += ` AND type = ${paramCount}`;
      params.push(type);
    }

    if (is_read !== undefined) {
      paramCount++;
      query += ` AND is_read = ${paramCount}`;
      params.push(is_read === 'true');
    }

    query += ' ORDER BY created_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new notification
app.post('/api/notifications', async (req, res) => {
  try {
    const { user_id, type, message, metadata } = req.body;
    
    // Store notification in database
    const result = await pool.query(
      'INSERT INTO notifications (user_id, type, message, metadata) VALUES ($1, $2, $3, $4) RETURNING *',
      [user_id, type, message, JSON.stringify(metadata || {})]
    );

    // Get user email for email notification
    if (type === 'enrollment' || type === 'course_completion') {
      try {
        const userResult = await pool.query('SELECT email, first_name FROM users WHERE id = $1', [user_id]);
        
        if (userResult.rows.length > 0) {
          const user = userResult.rows[0];
          
          await transporter.sendMail({
            from: process.env.SMTP_USER,
            to: user.email,
            subject: `Edureka - ${type === 'enrollment' ? 'Course Enrollment' : 'Course Completion'}`,
            html: `
              <h2>Hello ${user.first_name},</h2>
              <p>${message}</p>
              <p>Best regards,<br>Edureka Team</p>
            `
          });
        }
      } catch (emailError) {
        console.error('Failed to send email notification:', emailError.message);
      }
    }
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark notification as read
app.put('/api/notifications/:id/read', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      'UPDATE notifications SET is_read = true WHERE id = $1 RETURNING *',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating notification:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get notification count for user
app.get('/api/notifications/user/:userId/count', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const totalResult = await pool.query('SELECT COUNT(*) as total FROM notifications WHERE user_id = $1', [userId]);
    const unreadResult = await pool.query('SELECT COUNT(*) as unread FROM notifications WHERE user_id = $1 AND is_read = false', [userId]);
    
    res.json({
      total: parseInt(totalResult.rows[0].total),
      unread: parseInt(unreadResult.rows[0].unread)
    });
  } catch (error) {
    console.error('Error fetching notification count:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Notification Service running on port ${PORT}`);
});

