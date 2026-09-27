const express = require("express");

const app = express();
const PORT = 3000;

// Let the server read JSON sent by the frontend.
app.use(express.json());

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