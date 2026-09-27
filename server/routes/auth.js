const express = require("express");
const argon2 = require("argon2");
const { randomUUID } = require("crypto");
const { readData, writeData } = require("../utils/database");

const router = express.Router();

router.post("/signup", async (req, res) => {
  const {
    fullName,
    email,
    password,
    confirmPassword,
    role,
    companyName,
  } = req.body || {};

  // Check that the required fields contain text.
  const requiredFields = [fullName, email, password, confirmPassword];

  if (requiredFields.some((field) => typeof field !== "string")) {
    return res.status(400).json({
      message: "Please fill in all required fields.",
    });
  }

  const cleanName = fullName.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({
      message: "Please enter your name and a valid email.",
    });
  }

  if (password.length < 8 || password.length > 128) {
    return res.status(400).json({
      message: "Password must be between 8 and 128 characters.",
    });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({
      message: "Passwords do not match.",
    });
  }

  if (role !== "employee" && role !== "employer") {
    return res.status(400).json({
      message: "Please select a valid account type.",
    });
  }

  if (
    role === "employer" &&
    (typeof companyName !== "string" || !companyName.trim())
  ) {
    return res.status(400).json({
      message: "Please enter your company name.",
    });
  }

  try {
    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    // Read the latest accounts after hashing finishes.
    const users = readData("users");

    const emailExists = users.some(
      (user) => user.email.toLowerCase() === cleanEmail
    );

    if (emailExists) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    const newUser = {
      id: randomUUID(),
      fullName: cleanName,
      email: cleanEmail,
      passwordHash,
      role,
    };

    if (role === "employer") {
      newUser.companyName = companyName.trim();
    }

    users.push(newUser);
    writeData("users", users);

    return res.status(201).json({
      message: "Account created successfully.",
    });
  } catch (error) {
    console.error("Could not create account:", error.message);

    return res.status(500).json({
      message: "Could not create your account. Please try again.",
    });
  }
});

module.exports = router;