const express = require("express");
const dotenv = require("dotenv");
const path = require("path");
const OpenAI = require("openai");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const openai = process.env.OPENAI_API_KEY ?
    new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) :
    null;

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        status: "online",
        chatbot: "hELL-A AI",
        aiConfigured: Boolean(openai),
        message: "hELL-A server is running."
    });
});

// AI chat endpoint
app.post("/api/chat", async(req, res) => {
    try {
        if (!openai) {
            return res.status(503).json({
                error: "AI is not configured. Add your API key to the .env file."
            });
        }

        const { messages } = req.body;

        if (!Array.isArray(messages) || messages.length === 0) {
            return res.status(400).json({
                error: "Please provide a conversation."
            });
        }

        if (messages.length > 30) {
            return res.status(400).json({
                error: "Conversation is too long. Start a new chat."
            });
        }

        const conversation = messages.map((message) => {
            if (!message ||
                !["user", "assistant"].includes(message.role) ||
                typeof message.content !== "string" ||
                !message.content.trim() ||
                message.content.length > 4000
            ) {
                throw new Error("Invalid message format.");
            }

            return {
                role: message.role,
                content: message.content.trim()
            };
        });

        const response = await openai.responses.create({
            model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
            instructions: "You are hELL-A AI, a helpful, intelligent and friendly AI assistant. " +
                "Give clear, accurate and useful answers. Be honest when uncertain.",
            input: conversation,
            max_output_tokens: 1200
        });

        res.json({
            reply: response.output_text
        });

    } catch (error) {
        console.error("hELL-A AI error:", error.message);

        res.status(500).json({
            error: "hELL-A couldn't process your message. Please try again."
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("          hELL-A AI");
    console.log("--------------------------------");
    console.log(`Server: http://localhost:${PORT}`);
    console.log(`AI configured: ${Boolean(openai)}`);
    console.log("Status: Online");
});