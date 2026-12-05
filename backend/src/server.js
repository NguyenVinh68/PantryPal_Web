require("dotenv").config();

const express = require("express");
const cors = require("cors");
const db = require("./config/db");
const ingredientRoutes = require("./routes/ingredientRoutes");
const recipeRoutes = require("./routes/recipeRoutes");
const mealPlanRoutes = require("./routes/mealPlanRoutes");
const shoppingListRoutes = require("./routes/shoppingListRoutes");
const authRoutes = require("./routes/authRoutes");
const aiRoutes = require("./routes/aiRoutes");
const friendRoutes = require("./routes/friendRoutes");

const app = express();

// Middleware
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Origin is not allowed by CORS."));
    }
}));
app.use(express.json({ limit: "10mb" }));

// Authentication routes
app.use("/api/auth", authRoutes);

app.use("/api/ai", aiRoutes);
app.use("/api/friends", friendRoutes);

// Application routes
app.use("/api/ingredients", ingredientRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/meal-plans", mealPlanRoutes);
app.use("/api/shopping-lists", shoppingListRoutes);

// Trang kiểm tra API
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to PantryPal API"
    });
});

// Kiểm tra kết nối MySQL
app.get("/api/health", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.status(200).json({
            success: true,
            message: "PantryPal API is running",
            database: "connected"
        });
    } catch (error) {
        console.error("Database error:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed",
            database: "disconnected"
        });
    }
});

// Khởi động server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`PantryPal API is running at http://localhost:${PORT}`);
});
