const express = require("express");
const router = express.Router();
const Adoption = require("../models/Adoption");
const User = require("../models/User");

router.post("/", async (req, res) => {
  console.log("Received adoption request body:", req.body);
  const {
    petId,
    firstName,
    lastName,
    email,
    phone,
    address,
    city,
    state,
    zip,
  } = req.body;

  // Basic validation
  if (
    !petId ||
    !firstName ||
    !lastName ||
    !email ||
    !phone ||
    !address ||
    !city ||
    !state ||
    !zip
  ) {
    return res
      .status(400)
      .json({ error: "Please provide all required fields" });
  }

  // Check if user is authenticated through session
  // Check if user is authenticated through session
  let userId = null;
  if (req.session && req.session.user && req.session.user._id) {
    userId = req.session.user._id;
  } else if (req.user && req.user.id) {
    userId = req.user.id;
  } else if (req.body && req.body.userId) {
    // Add this check for userId in the request body
    userId = req.body.userId;
  }

  // If userId is still null, return an error
  if (!userId) {
    return res
      .status(401)
      .json({
        error:
          "User not authenticated. Please log in to submit an adoption application.",
      });
  }

  // Create new adoption application
  const newAdoption = new Adoption({
    userId, // Now properly retrieved from session
    petId,
    applicantInfo: {
      firstName,
      lastName,
      email,
      phone,
      address,
      city,
      state,
      zip,
    },
    status: "pending", // Default status
    applicationDate: new Date(),
  });

  try {
    const adoption = await newAdoption.save();

    // If user is logged in, update their profile info
    if (userId) {
      const User = require("../models/User");
      User.findByIdAndUpdate(
        userId,
        {
          firstName,
          lastName,
          email,
          phone,
        },
        { new: true }
      ).catch((err) => {
        console.error("Error updating user profile:", err);
        // Continue with the adoption process even if profile update fails
      });
    }

    res
      .status(201)
      .json({
        message: "Adoption application submitted successfully",
        adoption,
      });
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: "Error submitting adoption application" });
  }
});

// Get adoptions for the current user
router.get("/user", async (req, res) => {
  try {
    // Check for user in session or from auth middleware
    let userId = null;
    if (req.session && req.session.user && req.session.user._id) {
      userId = req.session.user._id;
    } else if (req.user && req.user.id) {
      userId = req.user.id;
    }

    if (!userId) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    const adoptions = await Adoption.find({ userId });
    res.json(adoptions);
  } catch (err) {
    console.error("Error fetching user adoptions:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
