const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const authRoutes = require("../src/routes/auth.routes.js");
const { authenticationToken } = require("./middleware/auth.middleware");
const walletRoutes = require("./routes/wallet.routes");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth",authRoutes);
app.use("/api/wallet",walletRoutes);

app.get("/", (req, res) => {
    res.send("Welcome to Surgepay API!");
});

app.get("/api/protected", authenticationToken, (req, res) => {
    res.json({
        success: true,
        message: "You have accessed a protected route!",
        user: req.user,
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "SurgePay server is running",
    });
});

app.get("/api/health/db", async (req, res) => {
    try{
        const result = await pool.query("SELECT NOW() AS current_time");
        res.json({
            success: true,
            message: "PostgreSQL connected successfully",
            databaseTime: result.rows[0].current_time,
        });
    }
    catch(error)
    {
        console.error("Database connection failed: ",error.message);

        res.status(503).json({
            success: false,
            message: "Database connection unavailable",
        });
    }
});

module.exports = app;