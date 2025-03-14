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

// Set up storage for uploaded images
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
      cb(null, 'public/images'); // Save images to the public/uploads folder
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
app.use(cors());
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
app.post('/upload', upload.single('image'), (req, res) => {
  console.log('File received:', req.file); // Log the received file
  if (!req.file) {
      console.error('No file uploaded.'); // Log error if no file is uploaded
      return res.status(400).json({ error: "No file uploaded." });
  }

  console.log('File received:', req.file); // Log the received file

  res.json(`/images/${req.file.filename}`); // Return the image URL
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

// Apply middleware to protected routes
app.use('/api', authMiddleware, userRoutes);



// Pet Schema
const PetSchema = new mongoose.Schema({
  name: String,
  age: Number,
  breed: String,
  type: String, 
  imageUrl: String
});
const Pet = mongoose.model("Pet", PetSchema);

app.post("/api/pets", async (req, res) => {
  const { name, age, breed, type, imageUrl } = req.body;
  const newPet = new Pet({ name, age, breed, type, imageUrl });
  try {
    await newPet.save();
    res.status(201).json({ message: "Pet added successfully!" });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// API Route for Retrieving All Pets
app.get("/api/pets", async (req, res) => {
  try {
    const pets = await Pet.find();
    res.json(pets);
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
    req.session.user = { id: user._id, name: user.name, email: user.email }; // Save user info in session
    res.json({ message: "Login successful!", username: user.name, userId: user._id});

  } catch (error) {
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
