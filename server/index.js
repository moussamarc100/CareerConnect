const express = require("express");
const session = require("express-session");
const { randomBytes } = require("crypto");

const app = express();
const PORT = 3000;

// Let the server read JSON sent by the frontend.
app.use(express.json());

app.use(
  session({
    secret: randomBytes(32).toString("hex"),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 1000,
    },
  })
);

const authRoutes = require("./routes/auth");
app.use("/api/auth", authRoutes);

// Check whether the backend is running.
app.get("/api/health", (req, res) => {
  res.json({ message: "CareerConnect backend is running" });
});

// Start accepting requests.
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});