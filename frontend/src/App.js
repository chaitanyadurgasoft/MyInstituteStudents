import React, { useState, useEffect } from 'react';
import './App.css';

const API_BASE_URL = process.env.REACT_APP_API_GATEWAY_URL || 'http://localhost:8080';

function App() {
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [activeTab, setActiveTab] = useState('users');
  const [loading, setLoading] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/users`);
      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
    setLoading(false);
  };

  const fetchCourses = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/courses`);
      const data = await response.json();
      setCourses(data);
    } catch (error) {
      console.error('Error fetching courses:', error);
    }
    setLoading(false);
  };

  const fetchEnrollments = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/enrollments`);
      const data = await response.json();
      setEnrollments(data);
    } catch (error) {
      console.error('Error fetching enrollments:', error);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'courses') fetchCourses();
    if (activeTab === 'enrollments') fetchEnrollments();
  }, [activeTab]);

  const handleEnroll = async (userId, courseId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/enrollments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userId,
          course_id: courseId,
        }),
      });

      if (response.ok) {
        alert('Enrollment successful!');
        fetchEnrollments();
      } else {
        const error = await response.json();
        alert(`Enrollment failed: ${error.error}`);
      }
    } catch (error) {
      console.error('Error enrolling:', error);
      alert('Enrollment failed');
    }
  };

  return (
    <div className="App">
      <header className="app-header">
        <h1>🎓 Edureka Learning Platform</h1>
        <nav className="nav-tabs">
          <button 
            className={activeTab === 'users' ? 'active' : ''}
            onClick={() => setActiveTab('users')}
          >
            Users
          </button>
          <button 
            className={activeTab === 'courses' ? 'active' : ''}
            onClick={() => setActiveTab('courses')}
          >
            Courses
          </button>
          <button 
            className={activeTab === 'enrollments' ? 'active' : ''}
            onClick={() => setActiveTab('enrollments')}
          >
            Enrollments
          </button>
        </nav>
      </header>

      <main className="main-content">
        {loading && <div className="loading">Loading...</div>}

        {activeTab === 'users' && (
          <div className="section">
            <h2>Users ({users.length})</h2>
            <div className="cards-grid">
              {users.map(user => (
                <div key={user.id} className="card">
                  <h3>{user.first_name} {user.last_name}</h3>
                  <p><strong>Username:</strong> {user.username}</p>
                  <p><strong>Email:</strong> {user.email}</p>
                  <p><strong>Joined:</strong> {new Date(user.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'courses' && (
          <div className="section">
            <h2>Available Courses ({courses.length})</h2>
            <div className="cards-grid">
              {courses.map(course => (
                <div key={course.id} className="card course-card">
                  <h3>{course.title}</h3>
                  <p className="description">{course.description}</p>
                  <div className="course-details">
                    <span className="category">{course.category}</span>
                    <span className="instructor">👨‍🏫 {course.instructor}</span>
                    <span className="duration">⏱️ {course.duration_hours}h</span>
                    <span className="price">💰 ${course.price}</span>
                  </div>
                  {users.length > 0 && (
                    <div className="enroll-section">
                      <select id={`user-${course.id}`}>
                        <option value="">Select User</option>
                        {users.map(user => (
                          <option key={user.id} value={user.id}>
                            {user.first_name} {user.last_name}
                          </option>
                        ))}
                      </select>
                      <button 
                        onClick={() => {
                          const userId = document.getElementById(`user-${course.id}`).value;
                          if (userId) handleEnroll(userId, course.id);
                        }}
                        className="enroll-btn"
                      >
                        Enroll
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'enrollments' && (
          <div className="section">
            <h2>Enrollments ({enrollments.length})</h2>
            <div className="enrollments-list">
              {enrollments.map(enrollment => (
                <div key={enrollment.id} className="enrollment-item">
                  <div className="enrollment-info">
                    <h4>{enrollment.course_title}</h4>
                    <p><strong>Student:</strong> {enrollment.username} ({enrollment.email})</p>
                    <p><strong>Status:</strong> 
                      <span className={`status ${enrollment.status}`}>
                        {enrollment.status}
                      </span>
                    </p>
                    <p><strong>Enrolled:</strong> {new Date(enrollment.enrolled_at).toLocaleDateString()}</p>
                    {enrollment.progress && (
                      <div className="progress-bar">
                        <div 
                          className="progress-fill" 
                          style={{ width: `${enrollment.progress}%` }}
                        ></div>
                        <span className="progress-text">{enrollment.progress}%</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
