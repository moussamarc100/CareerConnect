const express = require("express");
const argon2 = require("argon2");
const { randomUUID } = require("crypto");
const { readData, writeData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const { loginLimiter } = require("../utils/loginLimiter");
const { getPasswordProblem } = require("../utils/passwordRules");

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

  const passwordProblem = getPasswordProblem(password);
  if (passwordProblem) {
    return res.status(400).json({ message: passwordProblem });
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

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      message: "Please enter your email and password.",
    });
  }

  const cleanEmail = email.trim().toLowerCase();
  
  const limit = loginLimiter.check(cleanEmail);
  if (limit.blocked) {
    res.set("Retry-After", String(limit.retryAfterSeconds));
    return res.status(429).json({
      message: "Too many failed login attempts. Please try again in a few minutes.",
    });
  }

  try {
    const users = readData("users");
    const user = users.find((account) => account.email === cleanEmail);

    if (!user) {
      loginLimiter.recordFailure(cleanEmail);
      return res.status(401).json({
        message: "Incorrect email or password.",
      });
    }

    const passwordMatches = await argon2.verify(
      user.passwordHash,
      password
    );

    if (!passwordMatches) {
      loginLimiter.recordFailure(cleanEmail);
      return res.status(401).json({
        message: "Incorrect email or password.",
      });
    }

    loginLimiter.reset(cleanEmail);

    // Create a new session after checking the password.
req.session.regenerate((error) => {
  if (error) {
    return res.status(500).json({
      message: "Could not start your session.",
    });
  }

  req.session.userId = user.id;

  req.session.save((saveError) => {
    if (saveError) {
      return res.status(500).json({
        message: "Could not save your session.",
      });
    }

    return res.status(200).json({
      message: "Logged in successfully.",
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });
  });
});
  } catch (error) {
    console.error("Could not check login:", error.message);

    return res.status(500).json({
      message: "Could not log in. Please try again.",
    });
  }
});

router.get("/me", requireLogin, (req, res) => {
  return res.json({
    message: "You are logged in.",
    userId: req.session.userId,
  });
});

router.post("/logout", (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        message: "Could not log out. Please try again.",
      });
    }

    res.clearCookie("connect.sid", { path: "/" });

    return res.json({
      message: "Logged out successfully.",
    });
  });
});

module.exports = router;