const express = require('express');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3002;

// Database connection
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'edureka_db',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASSWORD || 'password123'
});

app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'course-service',
    timestamp: new Date().toISOString() 
  });
});

// Get all courses
app.get('/api/courses', async (req, res) => {
  try {
    const { category, search, limit = 20, offset = 0 } = req.query;
    let query = 'SELECT * FROM courses WHERE 1=1';
    const params = [];
    let paramCount = 0;

    if (category) {
      paramCount++;
      query += ` AND category = $${paramCount}`;
      params.push(category);
    }

    if (search) {
      paramCount++;
      query += ` AND (title ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      params.push(`%${search}%`);
    }

    query += ' ORDER BY created_at DESC';
    
    paramCount++;
    query += ` LIMIT $${paramCount}`;
    params.push(limit);
    
    paramCount++;
    query += ` OFFSET $${paramCount}`;
    params.push(offset);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get course by ID
app.get('/api/courses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM courses WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new course
app.post('/api/courses', async (req, res) => {
  try {
    const { title, description, category, instructor, duration_hours, price, max_students } = req.body;
    
    const result = await pool.query(
      'INSERT INTO courses (title, description, category, instructor, duration_hours, price, max_students) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [title, description, category, instructor, duration_hours, price, max_students]
    );
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update course
app.put('/api/courses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, category, instructor, duration_hours, price, max_students, is_active } = req.body;
    
    const result = await pool.query(
      'UPDATE courses SET title = $1, description = $2, category = $3, instructor = $4, duration_hours = $5, price = $6, max_students = $7, is_active = $8 WHERE id = $9 RETURNING *',
      [title, description, category, instructor, duration_hours, price, max_students, is_active, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete course
app.delete('/api/courses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM courses WHERE id = $1 RETURNING id', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    console.error('Error deleting course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get course categories
app.get('/api/courses/categories/list', async (req, res) => {
  try {
    const result = await pool.query('SELECT DISTINCT category FROM courses WHERE is_active = true ORDER BY category');
    res.json(result.rows.map(row => row.category));
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get course statistics
app.get('/api/courses/stats/overview', async (req, res) => {
  try {
    const totalCoursesResult = await pool.query('SELECT COUNT(*) as total FROM courses WHERE is_active = true');
    const categoriesResult = await pool.query('SELECT COUNT(DISTINCT category) as total FROM courses WHERE is_active = true');
    const avgPriceResult = await pool.query('SELECT AVG(price) as avg_price FROM courses WHERE is_active = true');
    
    res.json({
      total_courses: parseInt(totalCoursesResult.rows[0].total),
      total_categories: parseInt(categoriesResult.rows[0].total),
      average_price: parseFloat(avgPriceResult.rows[0].avg_price || 0).toFixed(2)
    });
  } catch (error) {
    console.error('Error fetching course stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Course Service running on port ${PORT}`);
});
