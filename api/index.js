// index.js
require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());

// --- KẾT NỐI DATABASE (ĐÃ CÓ) ---
const dbUri = process.env.MONGODB_URI;
mongoose
  .connect(dbUri)
  .then(() => console.log("Database connected successfully!"))
  .catch((err) => console.error("Database connection error:", err));
// ---------------------------------

// === IMPORT ROUTES ===
const artistsRoutes = require("./routes/artists");
const usersRoutes = require("./routes/users");
const songsRoutes = require("./routes/songs");
const chatRoutes = require("./routes/chat");

// === SỬ DỤNG ROUTES ===
app.use("/api/artists", artistsRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/songs", songsRoutes);
app.use("/api/chat", chatRoutes);

app.listen(port, "0.0.0.0", () => {
  console.log(`Server running on port ${port}`);
});
