-- This file will be automatically executed when PostgreSQL container starts

-- Create database extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Courses table
CREATE TABLE IF NOT EXISTS courses (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL,
    instructor VARCHAR(100) NOT NULL,
    duration_hours INTEGER NOT NULL,
    price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    max_students INTEGER DEFAULT 50,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enrollments table
CREATE TABLE IF NOT EXISTS enrollments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'enrolled' CHECK (status IN ('enrolled', 'completed', 'dropped', 'suspended')),
    progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completion_date TIMESTAMP,
    UNIQUE(user_id, course_id)
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    metadata JSONB,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_courses_category ON courses(category);
CREATE INDEX IF NOT EXISTS idx_courses_active ON courses(is_active);
CREATE INDEX IF NOT EXISTS idx_enrollments_user_id ON enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id ON enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_status ON enrollments(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers to automatically update updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON courses 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data

-- Sample Users
INSERT INTO users (username, email, password_hash, first_name, last_name) VALUES
('john_doe', 'john.doe@email.com', '$2b$10$rQZ7vZZxBqOw9kK4VX1XKe7X7eX4fX3vX2wX5kX8jX9mX6nX7pX4q', 'John', 'Doe'),
('jane_smith', 'jane.smith@email.com', '$2b$10$rQZ7vZZxBqOw9kK4VX1XKe7X7eX4fX3vX2wX5kX8jX9mX6nX7pX4q', 'Jane', 'Smith'),
('mike_wilson', 'mike.wilson@email.com', '$2b$10$rQZ7vZZxBqOw9kK4VX1XKe7X7eX4fX3vX2wX5kX8jX9mX6nX7pX4q', 'Mike', 'Wilson'),
('sarah_davis', 'sarah.davis@email.com', '$2b$10$rQZ7vZZxBqOw9kK4VX1XKe7X7eX4fX3vX2wX5kX8jX9mX6nX7pX4q', 'Sarah', 'Davis'),
('alex_brown', 'alex.brown@email.com', '$2b$10$rQZ7vZZxBqOw9kK4VX1XKe7X7eX4fX3vX2wX5kX8jX9mX6nX7pX4q', 'Alex', 'Brown')
ON CONFLICT (username) DO NOTHING;

-- Sample Courses
INSERT INTO courses (title, description, category, instructor, duration_hours, price, max_students) VALUES
('Introduction to Python Programming', 'Learn Python from scratch with hands-on projects and real-world applications. Perfect for beginners who want to start their programming journey.', 'Programming', 'Dr. Rajesh Kumar', 40, 199.99, 100),
('Advanced JavaScript and React', 'Master modern JavaScript ES6+ features and build dynamic web applications using React.js framework with Redux state management.', 'Web Development', 'Sarah Johnson', 60, 299.99, 75),
('Data Science with Python', 'Comprehensive course covering data analysis, machine learning, and visualization using Python, NumPy, Pandas, and Scikit-learn.', 'Data Science', 'Prof. Anita Sharma', 80, 399.99, 50),
('DevOps and Cloud Computing', 'Learn Docker, Kubernetes, CI/CD pipelines, and cloud platforms like AWS and Azure for modern software deployment.', 'DevOps', 'Michael Chen', 70, 349.99, 60),
('Machine Learning Fundamentals', 'Introduction to ML algorithms, supervised and unsupervised learning, neural networks, and practical implementation.', 'Artificial Intelligence', 'Dr. Priya Patel', 90, 449.99, 40),
('Full Stack Web Development', 'Complete web development course covering HTML, CSS, JavaScript, Node.js, Express, and MongoDB for building full-stack applications.', 'Web Development', 'James Rodriguez', 120, 599.99, 80),
('Cybersecurity Essentials', 'Learn about network security, ethical hacking, penetration testing, and security best practices for modern applications.', 'Security', 'Lisa Wang', 50, 279.99, 45),
('Mobile App Development with Flutter', 'Build cross-platform mobile applications using Flutter and Dart for both iOS and Android platforms.', 'Mobile Development', 'Amit Verma', 65, 329.99, 55)
ON CONFLICT DO NOTHING;

-- Sample Enrollments
INSERT INTO enrollments (user_id, course_id, status, progress) VALUES
(1, 1, 'enrolled', 75),
(1, 3, 'completed', 100),
(2, 2, 'enrolled', 45),
(2, 6, 'enrolled', 20),
(3, 4, 'enrolled', 60),
(3, 7, 'completed', 100),
(4, 1, 'enrolled', 30),
(4, 5, 'enrolled', 85),
(5, 8, 'enrolled', 10),
(5, 3, 'enrolled', 55)
ON CONFLICT (user_id, course_id) DO NOTHING;

-- Sample Notifications
INSERT INTO notifications (user_id, type, message, metadata) VALUES
(1, 'enrollment', 'Successfully enrolled in Introduction to Python Programming', '{"course_id": 1, "enrollment_id": 1}'),
(1, 'course_completion', 'Congratulations! You have completed Data Science with Python', '{"course_id": 3, "enrollment_id": 2}'),
(2, 'enrollment', 'Successfully enrolled in Advanced JavaScript and React', '{"course_id": 2, "enrollment_id": 3}'),
(3, 'enrollment', 'Successfully enrolled in DevOps and Cloud Computing', '{"course_id": 4, "enrollment_id": 5}'),
(3, 'course_completion', 'Congratulations! You have completed Cybersecurity Essentials', '{"course_id": 7, "enrollment_id": 6}'),
(4, 'enrollment', 'Successfully enrolled in Machine Learning Fundamentals', '{"course_id": 5, "enrollment_id": 8}'),
(5, 'enrollment', 'Successfully enrolled in Mobile App Development with Flutter', '{"course_id": 8, "enrollment_id": 9}')
ON CONFLICT DO NOTHING;

-- Create views for better data access
CREATE OR REPLACE VIEW enrollment_details AS
SELECT 
    e.id as enrollment_id,
    e.status,
    e.progress,
    e.enrolled_at,
    e.completion_date,
    u.id as user_id,
    u.username,
    u.email,
    u.first_name,
    u.last_name,
    c.id as course_id,
    c.title as course_title,
    c.category,
    c.instructor,
    c.duration_hours,
    c.price
FROM enrollments e
JOIN users u ON e.user_id = u.id
JOIN courses c ON e.course_id = c.id;

-- Create a view for course statistics
CREATE OR REPLACE VIEW course_statistics AS
SELECT 
    c.id,
    c.title,
    c.category,
    c.instructor,
    c.price,
    COUNT(e.id) as total_enrollments,
    COUNT(CASE WHEN e.status = 'completed' THEN 1 END) as completed_count,
    COUNT(CASE WHEN e.status = 'enrolled' THEN 1 END) as active_enrollments,
    AVG(CASE WHEN e.progress > 0 THEN e.progress END) as average_progress
FROM courses c
LEFT JOIN enrollments e ON c.id = e.course_id
WHERE c.is_active = true
GROUP BY c.id, c.title, c.category, c.instructor, c.price;

-- Create a view for user progress
CREATE OR REPLACE VIEW user_progress AS
SELECT 
    u.id as user_id,
    u.username,
    u.first_name,
    u.last_name,
    COUNT(e.id) as total_enrollments,
    COUNT(CASE WHEN e.status = 'completed' THEN 1 END) as completed_courses,
    AVG(CASE WHEN e.progress > 0 THEN e.progress END) as average_progress,
    SUM(c.price) as total_course_value
FROM users u
LEFT JOIN enrollments e ON u.id = e.user_id
LEFT JOIN courses c ON e.course_id = c.id
GROUP BY u.id, u.username, u.first_name, u.last_name;

-- Add some constraints and business rules
ALTER TABLE enrollments ADD CONSTRAINT check_progress_completion 
CHECK (
    (status = 'completed' AND progress = 100) OR 
    (status != 'completed')
);

-- Function to automatically set completion_date when status changes to completed
CREATE OR REPLACE FUNCTION set_completion_date()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        NEW.completion_date = CURRENT_TIMESTAMP;
        NEW.progress = 100;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enrollment_completion_trigger
    BEFORE UPDATE ON enrollments
    FOR EACH ROW
    EXECUTE FUNCTION set_completion_date();

