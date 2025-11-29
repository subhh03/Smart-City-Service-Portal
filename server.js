const express = require("express");
const mysql = require("mysql2");
const mongoose = require("mongoose");
const bodyParser = require("body-parser");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();

// ==================== MIDDLEWARE ====================
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
  console.log('📁 Created uploads directory');
}

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ==================== MULTER CONFIGURATION ====================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { 
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 5 // Max 5 files
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, JPG, PNG, GIF) are allowed'));
    }
  }
});

// ==================== MySQL CONNECTION ====================
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "", // Add your MySQL password here if you have one
  database: "smartcity"
});

db.connect((err) => {
  if (err) {
    console.log("❌ MySQL connection failed:", err.message);
    console.log("⚠️  Make sure MySQL is running and 'smartcity' database exists!");
  } else {
    console.log("✅ MySQL Connected Successfully!");
    
    // Test if required tables exist
    db.query('SHOW TABLES', (err, result) => {
      if (!err && result.length > 0) {
        console.log("📊 Database tables:", result.map(r => Object.values(r)[0]).join(', '));
      } else {
        console.log("⚠️  No tables found. Please run the database setup SQL commands.");
      }
    });
  }
});

// Keep MySQL connection alive
setInterval(() => {
  db.query('SELECT 1', (err) => {
    if (err) {
      console.log('⚠️  MySQL connection lost, attempting to reconnect...');
      db.connect();
    }
  });
}, 3600000); // Every hour

// ==================== MongoDB CONNECTION (Optional) ====================
mongoose.connect('mongodb://localhost:27017/smartcity', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  console.log("✅ MongoDB Connected Successfully!");
})
.catch(err => {
  console.log("⚠️  MongoDB connection failed (optional):", err.message);
});

// ==================== HEALTH CHECK ====================
app.get('/health', (req, res) => {
  const mysqlStatus = db.state === 'authenticated' ? 'Connected' : 'Disconnected';
  const mongoStatus = mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected';
  
  res.json({ 
    status: 'Server is running',
    mysql: mysqlStatus,
    mongodb: mongoStatus,
    port: 4000,
    timestamp: new Date().toISOString()
  });
});

// ==================== USER REGISTRATION ====================
app.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  
  // Validation
  if (!name || !email || !password) {
    return res.status(400).json({ 
      success: false, 
      message: "All fields are required" 
    });
  }

  if (password.length < 6) {
    return res.status(400).json({ 
      success: false, 
      message: "Password must be at least 6 characters long" 
    });
  }
  
  console.log(`📝 Registration attempt: ${email}`);
  
  db.query(
    `INSERT INTO users(name, email, password) VALUES(?, ?, ?)`,
    [name, email, password], 
    (err, result) => {
      if (err) {
        console.log('❌ Registration error:', err.message);
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ 
            success: false, 
            message: "Email already registered!" 
          });
        }
        return res.status(500).json({ 
          success: false, 
          message: "Registration failed: " + err.message 
        });
      }
      
      console.log(`✅ User registered: ${email} (ID: ${result.insertId})`);
      res.json({ 
        success: true, 
        message: `Registration successful! Your User ID is: ${result.insertId}`,
        user_id: result.insertId 
      });
    }
  );
});

// ==================== USER LOGIN ====================
app.post('/user/login', (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ 
      success: false, 
      message: "Email and password are required" 
    });
  }
  
  console.log(`🔐 User login attempt: ${email}`);
  
  db.query(
    `SELECT id, name, email FROM users WHERE email = ? AND password = ?`,
    [email, password],
    (err, result) => {
      if (err) {
        console.log('❌ Login error:', err.message);
        return res.status(500).json({ 
          success: false, 
          message: "Login failed" 
        });
      }
      
      if (result.length > 0) {
        console.log(`✅ User ${email} logged in successfully`);
        res.json({ 
          success: true, 
          user: result[0]
        });
      } else {
        console.log(`❌ Invalid credentials for: ${email}`);
        res.status(401).json({ 
          success: false, 
          message: "Invalid email or password" 
        });
      }
    }
  );
});

// ==================== GET USER COMPLAINTS ====================
app.get('/user/:userId/complaints', (req, res) => {
  const userId = req.params.userId;
  
  console.log(`📋 Fetching complaints for user: ${userId}`);
  
  db.query(
    `SELECT * FROM complaints WHERE user_id = ? ORDER BY created_at DESC`,
    [userId],
    (err, result) => {
      if (err) {
        console.log('❌ Fetch user complaints error:', err.message);
        return res.status(500).json({ 
          error: "Failed to fetch complaints",
          details: err.message 
        });
      }
      
      console.log(`✅ Found ${result.length} complaints for user ${userId}`);
      res.json(result);
    }
  );
});

// ==================== ADMIN LOGIN ====================
app.post('/admin/login', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ 
      success: false, 
      message: "Username and password are required" 
    });
  }
  
  console.log(`🔐 Admin login attempt: ${username}`);
  
  db.query(
    `SELECT * FROM admins WHERE username = ? AND password = ?`,
    [username, password],
    (err, result) => {
      if (err) {
        console.log('❌ Admin login error:', err.message);
        return res.status(500).json({ 
          success: false, 
          message: "Login failed" 
        });
      }
      
      if (result.length > 0) {
        console.log(`✅ Admin ${username} logged in successfully`);
        res.json({ 
          success: true, 
          admin: {
            id: result[0].id,
            username: result[0].username
          }
        });
      } else {
        console.log(`❌ Invalid credentials for admin: ${username}`);
        res.status(401).json({ 
          success: false, 
          message: "Invalid credentials" 
        });
      }
    }
  );
});

// ==================== SUBMIT COMPLAINT ====================
app.post('/complaint/enhanced', upload.array('images', 5), (req, res) => {
  const { user_id, issue_type, description, latitude, longitude } = req.body;
  
  // Validation
  if (!user_id || !issue_type || !description) {
    return res.status(400).json({ 
      success: false,
      error: "User ID, issue type, and description are required" 
    });
  }

  if (!latitude || !longitude) {
    return res.status(400).json({ 
      success: false,
      error: "Location coordinates are required" 
    });
  }
  
  console.log(`📋 New complaint - User: ${user_id}, Type: ${issue_type}, Location: ${latitude},${longitude}`);
  
  const images = req.files ? req.files.map(file => file.filename).join(',') : '';
  
  db.query(
    `INSERT INTO complaints(user_id, issue_type, description, latitude, longitude, images, status, created_at) 
     VALUES(?, ?, ?, ?, ?, ?, 'Pending', NOW())`,
    [user_id, issue_type, description, latitude, longitude, images], 
    (err, result) => {
      if (err) {
        console.log('❌ Complaint submission error:', err.message);
        return res.status(500).json({ 
          success: false,
          error: "Failed to submit complaint", 
          details: err.message 
        });
      }
      
      console.log(`✅ Complaint submitted: ID ${result.insertId}`);
      res.json({ 
        success: true, 
        complaint_id: result.insertId,
        message: `Complaint Submitted! Your Complaint ID is: ${result.insertId}`
      });
    }
  );
});

// ==================== TRACK COMPLAINT ====================
app.get('/track/:id', (req, res) => {
  const complaintId = req.params.id;
  
  console.log(`🔍 Tracking complaint ID: ${complaintId}`);
  
  db.query(
    `SELECT * FROM complaints WHERE id = ?`, 
    [complaintId], 
    (err, result) => {
      if (err) {
        console.error('❌ Track complaint error:', err.message);
        return res.status(500).json({ 
          error: "Failed to track complaint", 
          details: err.message
        });
      }
      
      if (result.length === 0) {
        console.log(`⚠️  Complaint ID ${complaintId} not found`);
        return res.status(404).json({ 
          error: "Complaint not found",
          message: `No complaint exists with ID: ${complaintId}`
        });
      }
      
      console.log(`✅ Complaint found: ID ${complaintId}, Status: ${result[0].status}`);
      res.json(result[0]);
    }
  );
});

// ==================== GET ALL COMPLAINTS (ADMIN) ====================
app.get('/admin/complaints', (req, res) => {
  console.log('📋 Admin fetching all complaints');
  
  db.query(
    `SELECT * FROM complaints ORDER BY created_at DESC`, 
    (err, result) => {
      if (err) {
        console.log('❌ Fetch complaints error:', err.message);
        return res.status(500).json({ 
          error: "Failed to load complaints", 
          details: err.message 
        });
      }
      
      console.log(`✅ Fetched ${result.length} complaints`);
      res.json(result);
    }
  );
});

// ==================== GET COMPLAINTS WITH LOCATION (ADMIN) ====================
app.get('/admin/complaints/with-location', (req, res) => {
  console.log('🗺️  Admin fetching complaints with location');
  
  db.query(
    `SELECT * FROM complaints 
     WHERE latitude IS NOT NULL 
     AND longitude IS NOT NULL 
     AND latitude != '' 
     AND longitude != ''
     ORDER BY created_at DESC`, 
    (err, result) => {
      if (err) {
        console.log('❌ Fetch location complaints error:', err.message);
        return res.status(500).json({ 
          error: "Failed to load complaints with location",
          details: err.message 
        });
      }
      
      console.log(`✅ Fetched ${result.length} complaints with location`);
      res.json(result);
    }
  );
});

// ==================== UPDATE COMPLAINT STATUS (ADMIN) ====================
app.put('/admin/complaint/:id/status', (req, res) => {
  const { status } = req.body;
  const { id } = req.params;
  
  if (!status) {
    return res.status(400).json({ 
      success: false,
      message: "Status is required" 
    });
  }

  const validStatuses = ['Pending', 'In Progress', 'Resolved'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ 
      success: false,
      message: "Invalid status. Must be: Pending, In Progress, or Resolved" 
    });
  }
  
  console.log(`🔄 Updating complaint ${id} status to: ${status}`);
  
  db.query(
    `UPDATE complaints SET status = ?, updated_at = NOW() WHERE id = ?`,
    [status, id],
    (err, result) => {
      if (err) {
        console.log('❌ Update status error:', err.message);
        return res.status(500).json({
          success: false,
          message: "Failed to update status"
        });
      }
      
      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Complaint not found"
        });
      }
      
      console.log(`✅ Complaint ${id} updated to: ${status}`);
      res.json({
        success: true,
        message: `Complaint #${id} status updated to ${status}`
      });
    }
  );
});

// ==================== DELETE COMPLAINT (ADMIN) ====================
app.delete('/admin/complaint/:id', (req, res) => {
  const { id } = req.params;
  
  console.log(`🗑️  Deleting complaint: ${id}`);
  
  // First get images to delete files
  db.query(
    `SELECT images FROM complaints WHERE id = ?`,
    [id],
    (err, result) => {
      if (err) {
        console.log('❌ Find complaint error:', err.message);
        return res.status(500).json({
          success: false,
          message: "Failed to find complaint"
        });
      }

      // Delete complaint
      db.query(
        `DELETE FROM complaints WHERE id = ?`,
        [id],
        (err, deleteResult) => {
          if (err) {
            console.log('❌ Delete complaint error:', err.message);
            return res.status(500).json({
              success: false,
              message: "Failed to delete complaint"
            });
          }

          if (deleteResult.affectedRows === 0) {
            return res.status(404).json({
              success: false,
              message: "Complaint not found"
            });
          }
          
          // Delete associated image files
          if (result.length > 0 && result[0].images) {
            const images = result[0].images.split(',');
            images.forEach(img => {
              const imagePath = path.join(__dirname, 'uploads', img.trim());
              if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
                console.log(`🗑️  Deleted image: ${img}`);
              }
            });
          }
          
          console.log(`✅ Complaint ${id} deleted`);
          res.json({
            success: true,
            message: `Complaint #${id} deleted successfully`
          });
        }
      );
    }
  );
});

// ==================== ERROR HANDLING ====================
// Handle 404
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
    method: req.method
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err.message);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// ==================== START SERVER ====================
const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log(`🚀 Smart City Server Started Successfully!`);
  console.log(`📡 Server URL: http://localhost:${PORT}`);
  console.log(`🏥 Health Check: http://localhost:${PORT}/health`);
  console.log(`📁 Uploads Directory: ${path.join(__dirname, 'uploads')}`);
  console.log(`⏰ Started at: ${new Date().toLocaleString()}`);
  console.log('='.repeat(60) + '\n');
  console.log('📋 Available Routes:');
  console.log('   POST   /register');
  console.log('   POST   /user/login');
  console.log('   POST   /admin/login');
  console.log('   POST   /complaint/enhanced');
  console.log('   GET    /user/:userId/complaints');
  console.log('   GET    /track/:id');
  console.log('   GET    /admin/complaints');
  console.log('   GET    /admin/complaints/with-location');
  console.log('   PUT    /admin/complaint/:id/status');
  console.log('   DELETE /admin/complaint/:id');
  console.log('   GET    /health');
  console.log('='.repeat(60) + '\n');
});