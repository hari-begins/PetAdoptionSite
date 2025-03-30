const express = require("express");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const session = require('express-session');
const MongoStore = require('connect-mongo');
const userRoutes = require('./routes/userRoutes');
const User = require('./models/User');
const Pet = require('./models/Pet');
const adoptionRoutes = require('./routes/adoptionRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const donationRoutes = require('./routes/donationRoutes');

// Set up storage for uploaded images
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, 'public', 'images'));  // Save images to the public/images folder
  },
  filename: function (req, file, cb) {
      cb(null, Date.now() + path.extname(file.originalname)); // Append timestamp to the original file name
  }
});

const upload = multer({ storage: storage });

// Initialize Express app
const app = express();
const PORT = 5000;

// Middleware
app.use(cors({
  origin: 'http://localhost:5000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use(session({
  secret: 'your_secret_key', // Change this to a strong, random string
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: 'mongodb://localhost:27017/pet_adoption',
    collectionName: 'sessions'
  }),
  cookie: { secure: false } // Set to true if using HTTPS
}));

// API Route for Image Upload
app.post('/upload', (req, res) => {
  upload.single('image')(req, res, function(err) {
    if (err instanceof multer.MulterError) {
      console.error('Multer error:', err);
      return res.status(400).json({ error: 'File upload error: ' + err.message });
    } else if (err) {
      console.error('Unknown upload error:', err);
      return res.status(500).json({ error: 'File upload failed' });
    }
    
    if (!req.file) {
      console.error('No file uploaded');
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      console.error('Invalid file type:', req.file.mimetype);
      return res.status(400).json({ error: 'Invalid file type. Please upload an image file (JPEG, PNG, GIF, or WEBP)' });
    }
    
    console.log('File uploaded successfully:', req.file);
    
    // Construct the proper URL for the uploaded image
    const imageUrl = `/images/${req.file.filename}`;
    return res.status(200).json({ imageUrl });
  });
});

// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/pet_adoption')
  .then(async () => {
    console.log('MongoDB connected');
  })
  .catch(err => console.error('MongoDB connection error:', err));

// Authentication middleware
const authMiddleware = (req, res, next) => {
  if (req.session && req.session.user) {
    req.user = req.session.user; // Set req.user from session
    next();
  } else {
    res.status(401).json({ error: 'Not authenticated' });
  }
};

// Public route - no authentication required
// API Route for Retrieving All Pets
app.get("/api/pets", async (req, res) => {
  try {
    const pets = await Pet.find();
    res.json(pets);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Add this new route to get current user data
app.get("/api/users/me", authMiddleware, async (req, res) => {
  try {
    // req.user should be set by authMiddleware
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(user);
  } catch (error) {
    console.error('Error fetching user data:', error);
    res.status(500).json({ error: "Server error" });
  }
});

// Protected routes below
// Apply middleware to user routes
app.use('/user', authMiddleware, userRoutes);

// Apply authMiddleware to adoption routes to ensure user is authenticated
app.use('/api/adoptions', authMiddleware, adoptionRoutes);

// Apply authMiddleware to notification routes
app.use('/api/notifications', authMiddleware, notificationRoutes);

// Apply routes for donations with auth middleware
app.use('/api/donations', authMiddleware, donationRoutes);

app.use('/admin', adminRoutes);

// Protected route - requires authentication
app.post("/api/pets", authMiddleware, async (req, res) => {
  const { name, age, breed, type, imageUrl } = req.body;
  const newPet = new Pet({ name, age, breed, type, imageUrl });
  try {
    await newPet.save();
    res.status(201).json({ message: "Pet added successfully!" });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// API Route for User Registration
app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  console.log(req.body);
  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ name, email, password: hashedPassword });
    await newUser.save();

    res.status(201).json({ message: "User registered successfully!" });
  } catch (error) {
    console.error('Error saving user:', error);
    res.status(500).json({ error: "Server error" });
  }
});

// API Route for User Login
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }
    
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid credentials" });
    }
    
    // Save user info in session including admin status
    req.session.user = { 
      id: user._id, 
      name: user.name, 
      email: user.email,
      isAdmin: user.isAdmin 
    };
    
    // Return admin status along with login response
    res.json({ 
      message: "Login successful!", 
      username: user.name, 
      userId: user._id,
      isAdmin: user.isAdmin  // Include admin status in response
    });
    
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

app.get('/get-user', (req, res) => {
  if (req.session.user) {
    res.json({ 
      username: req.session.user.name,
      userId: req.session.user.id  
    });
  } else {
    res.json({ username: null, userId: null });
  }
});

// API Route for User Logout
app.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.status(500).json({ error: "Failed to log out" });
    }
    res.json({ message: "Logout successful" });
  });
});

// ✅ Redirect "/" to serve "index.html"
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});