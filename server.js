const express = require("express");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        status: "online",
        chatbot: "Nova AI",
        message: "Nova server is running successfully."
    });
});

// Start server
app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("       NOVA AI CHATBOT");
    console.log("--------------------------------");
    console.log(`Server running at http://localhost:${PORT}`);
    console.log("Status: Online");
});