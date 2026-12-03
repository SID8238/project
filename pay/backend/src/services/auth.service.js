const pool = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

async function registerUser({ name, email, password }) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const existingUser = await client.query("SELECT id FROM users where email = $1", [email]);

        if (existingUser.rows.length > 0) {
            const error = new Error("Email is already registered");
            error.statusCode = 409;
            throw error;
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const userResult = await client.query(`INSERT INTO users (name,email,password_hash,role) values($1, $2, $3, 'USER') RETURNING id,name,email,role,created_at`, [name, email, passwordHash]);

        const user = userResult.rows[0];

        const accountResult = await client.query(`INSERT INTO accounts(user_id, balance, currency) VALUES($1,0,'INR') RETURNING id,user_id,balance,currency,created_at`, [user.id]);

        await client.query("COMMIT");

        return {
            user,
            account: accountResult.rows[0],
        };
    } catch (error) {
        await client.query("ROLLBACK");

        if (error.code === "23505") {
            const duplicateError = new Error("Email is already registered");
            duplicateError.statusCode = 409;
            throw duplicateError;
        }

        console.error("Registration service error:", error.message);
        throw error;
    } finally {
        client.release();
    }
}

async function loginUser({ email, password }) {
    const userResult = await pool.query(
        `SELECT id, name, email, password_hash,role
        FROM users
        WHERE email = $1`, [email.trim().toLowerCase()]
    );

    if (userResult.rows.length === 0) {
        const error = new Error("Invalid email or password");
        error.statusCode = 401;
        throw error;
    }

    const user = userResult.rows[0];

    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
        const error = new Error("Invalid email or password");
        error.statusCode = 401;
        throw error;
    }

    const token = jwt.sign({
        userId: user.id,
        role: user.role
    },
    process.env.JWT_SECRET,
    {
        expiresIn: process.env.JWT_EXPIRES_IN || "1h",
    }
    );

    const accountResult = await pool.query(
        `SELECT id, balance, currency
        FROM accounts
        WHERE user_id = $1`,
        [user.id]
    );

    return{
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        },
        account: accountResult.rows[0] || null,
        token,
    };
}

module.exports = { registerUser , loginUser };