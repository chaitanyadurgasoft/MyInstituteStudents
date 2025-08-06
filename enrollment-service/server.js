const express = require('express');
const { Pool } = require('pg');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3003;

// Database connection
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'edureka_db',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASSWORD || 'password123'
});

const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:3001';
const COURSE_SERVICE_URL = process.env.COURSE_SERVICE_URL || 'http://course-service:3002';

app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'enrollment-service',
    timestamp: new Date().toISOString() 
  });
});

// Get all enrollments
app.get('/api/enrollments', async (req, res) => {
  try {
    const { user_id, course_id, status } = req.query;
    let query = `
      SELECT e.*, u.username, u.email, c.title as course_title 
      FROM enrollments e
      JOIN users u ON e.user_id = u.id
      JOIN courses c ON e.course_id = c.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (user_id) {
      paramCount++;
      query += ` AND e.user_id = ${paramCount}`;
      params.push(user_id);
    }

    if (course_id) {
      paramCount++;
      query += ` AND e.course_id = ${paramCount}`;
      params.push(course_id);
    }

    if (status) {
      paramCount++;
      query += ` AND e.status = ${paramCount}`;
      params.push(status);
    }

    query += ' ORDER BY e.enrolled_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching enrollments:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new enrollment
app.post('/api/enrollments', async (req, res) => {
  try {
    const { user_id, course_id } = req.body;

    // Check if user exists
    const userResponse = await axios.get(`${USER_SERVICE_URL}/api/users/${user_id}`);
    if (!userResponse.data) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if course exists
    const courseResponse = await axios.get(`${COURSE_SERVICE_URL}/api/courses/${course_id}`);
    if (!courseResponse.data) {
      return res.status(404).json({ error: 'Course not found' });
    }

    // Check if already enrolled
    const existingEnrollment = await pool.query(
      'SELECT * FROM enrollments WHERE user_id = $1 AND course_id = $2',
      [user_id, course_id]
    );

    if (existingEnrollment.rows.length > 0) {
      return res.status(409).json({ error: 'User already enrolled in this course' });
    }

    // Create enrollment
    const result = await pool.query(
      'INSERT INTO enrollments (user_id, course_id, status) VALUES ($1, $2, $3) RETURNING *',
      [user_id, course_id, 'enrolled']
    );

    // Send notification (fire and forget)
    try {
      await axios.post('http://notification-service:3004/api/notifications', {
        user_id: user_id,
        type: 'enrollment',
        message: `Successfully enrolled in ${courseResponse.data.title}`,
        metadata: { course_id: course_id, enrollment_id: result.rows[0].id }
      });
    } catch (notificationError) {
      console.error('Failed to send notification:', notificationError.message);
    }

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating enrollment:', error);
    if (error.response && error.response.status === 404) {
      res.status(404).json({ error: error.response.data.error });
    } else {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

// Update enrollment status
app.put('/api/enrollments/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, progress, completion_date } = req.body;
    
    const result = await pool.query(
      'UPDATE enrollments SET status = $1, progress = $2, completion_date = $3 WHERE id = $4 RETURNING *',
      [status, progress, completion_date, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Enrollment not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating enrollment:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's enrolled courses
app.get('/api/enrollments/user/:userId/courses', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const result = await pool.query(`
      SELECT e.*, c.title, c.description, c.instructor, c.duration_hours, c.price
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      WHERE e.user_id = $1
      ORDER BY e.enrolled_at DESC
    `, [userId]);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching user enrollments:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Enrollment Service running on port ${PORT}`);
});
