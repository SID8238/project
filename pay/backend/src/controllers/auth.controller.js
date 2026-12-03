const { registerUser, loginUser } = require("../services/auth.service");

async function register(req, res){
    try{
        const { name, email, password} = req.body;

        if(typeof name !== "string" || typeof email !== "string" || typeof password !== "string" || 
            !name.trim() || !email.trim() || !password)
        {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address",
            });
        }
        if(password.length < 8)
        {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters",
            });
        }

        const result  = await registerUser({
            name: name.trim(),
            email: normalizedEmail,
            password,
        });
        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: result,
        });
    } catch(error) {
        if(error.statusCode === 409)
        {
            return res.status(409).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Registration error: ",error.message);

        return res.status(500).json({
            success: false,
            message: "Registration failed",
        });
    }
}

const login = async (req,res) => {
    try {
        const { email, password } = req.body;

        if(typeof email !== "string" || typeof password !== "string" || !email.trim() || !password)
        {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }
        const result = await loginUser({
            email,
            password
        });
        return res.status(200).json({
            success: true,
            message: "Login Successful",
            data: result,
        });
    }
    catch(error)
    {
        if(error.statusCode === 401) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        console.error("Login error:",error);

        return res.status(500).json({
            success: false,
            message: "Login failed",
        });
    }
}

module.exports = { register, login };