require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const nodemailer = require("nodemailer");
const mongoose = require("mongoose");


const app = express();
const PORT = process.env.PORT || 5000;
const frontendPath = path.join(__dirname, "../frontend");
const submissions = [];
const submittedEmails = new Set();

const ADMIN_LOGIN = process.env.ADMIN_LOGIN || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
const ADMIN_TOKEN_SECRET = process.env.ADMIN_TOKEN_SECRET || "admin-dashboard-token";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@example.com";
const SMTP_HOST = process.env.SMTP_HOST || "";
const SMTP_PORT = parseInt(process.env.SMTP_PORT || "587", 10);
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || "";

// If using Gmail, set SMTP_HOST=smtp.gmail.com and SMTP_PORT=465 or 587
// Use an app password for SMTP_PASS; regular Google account passwords are not supported.
const mailTransporter = SMTP_HOST && SMTP_USER && SMTP_PASS ? nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
        user: SMTP_USER,
        pass: SMTP_PASS
    }
}) : null;

if (mailTransporter) {
    mailTransporter.verify((err, success) => {
        if (err) {
            console.error("SMTP transporter verification failed:", err);
        } else {
            console.log("SMTP transporter is configured and ready.");
        }
    });
} else {
    console.warn("SMTP is not configured because one or more SMTP env vars are missing.");
}

async function sendWelcomeEmail(name, email) {
    if (!mailTransporter) {
        console.warn("SMTP is not configured. Skipping welcome email.");
        return;
    }

    const mailOptions = {
        from: `Admin <${ADMIN_EMAIL}>`,
        to: email,
        subject: "Welcome to AKS",
        text: `Hello ${name},\n\nThank you for registering at AKS. We are happy to have you on board!\n\nBest regards,\nAKS Admin`,
        html: `<p>Hello <strong>${name}</strong>,</p><p>Thank you for registering at AKS. We are happy to have you on board!</p><p>Best regards,<br/>AKS Admin</p>`
    };

    await mailTransporter.sendMail(mailOptions);
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(frontendPath));

app.get("/api/health", (req, res) => {
    res.json({ message: "Backend connected successfully" });
});

app.get("/submissions", (req, res) => {
    const safeSubmissions = submissions.map(({ name, email, receivedAt }) => ({ name, email, receivedAt }));
    res.json({
        total: submissions.length,
        data: safeSubmissions
    });
});

app.delete("/submissions", (req, res) => {
    const email = (req.query.email || "").toLowerCase();

    if (!email) {
        return res.status(400).json({
            message: "Email query parameter is required to delete a user."
        });
    }

    const index = submissions.findIndex((item) => item.email.toLowerCase() === email);
    if (index === -1) {
        return res.status(404).json({
            message: "User not found."
        });
    }

    submissions.splice(index, 1);
    submittedEmails.delete(email);

    res.json({
        message: "User deleted successfully",
        total: submissions.length
    });
});

app.post("/submit", async (req, res) => {
    const { name, email, password, confirm_password } = req.body;

    if (!name || !email || !password || !confirm_password) {
        return res.status(400).json({
            message: "Please send name, email, password, and confirm_password."
        });
    }

    if (password !== confirm_password) {
        return res.status(400).json({
            message: "Password and confirm password do not match."
        });
    }

    if (submittedEmails.has(email.toLowerCase())) {
        return res.status(409).json({
            message: "this email already exists. User with same email are not allowed."
        });
    }

    try {
        const submission = {
            name,
            email,
            password, //
            receivedAt: new Date().toISOString(),
            welcomeSent: false
        };

        submissions.push(submission);
        submittedEmails.add(email.toLowerCase());

        console.log("Data received on backend:");
        console.log(submission);

        // Do NOT send welcome email on signup. It will be sent on first successful login.
        res.status(201).json({
            message: "Data received successfully",
            data: { name, email, receivedAt: submission.receivedAt }
        });
    } catch (error) {
        console.error("Error:", error); 
        res.status(500).json({
            message: "Internal server error"
        });
    }
});

app.post("/login", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: "Please send email and password."
        });
    }

    const user = submissions.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!user) {
        return res.status(401).json({
            message: "Invalid email or password."
        });
    }

    try {
        const isMatch = user.password === password;

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const sessionToken = await bcrypt.hash(`${email}:${Date.now()}`, 10);
        const hashedPassword = await bcrypt.hash(password, 10);

        // If this user hasn't received the welcome email yet, send it now.
        try {
            if (!user.welcomeSent) {
                await sendWelcomeEmail(user.name, user.email);
                user.welcomeSent = true;
                console.log("Sent welcome email on first login for:", user.email);
            }
        } catch (emailErr) {
            console.error("Failed to send welcome email on login:", emailErr);
        }

        res.json({
            message: "Login successful",
            token: sessionToken,
            hashedPassword,
            user: { name: user.name, email: user.email }
        });
    } catch (error) {
        console.error("Error during login:", error);
        res.status(500).json({
            message: "Internal server error"
        });
    }
});

app.post("/admin-login", (req, res) => {
    const { id, password } = req.body;

    if (!id || !password) {
        return res.status(400).json({ message: "Admin id and password are required." });
    }

    if (id !== ADMIN_LOGIN || password !== ADMIN_PASSWORD) {
        return res.status(401).json({ message: "Invalid admin credentials." });
    }

    return res.json({
        message: "Admin login successful.",
        token: ADMIN_TOKEN_SECRET,
        admin: { id: ADMIN_LOGIN }
    });
});

app.get("/admin/submissions", (req, res) => {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");

    if (token !== ADMIN_TOKEN_SECRET) {
        return res.status(401).json({ message: "Unauthorized admin access." });
    }

    const safeSubmissions = submissions.map(({ name, email, receivedAt }) => ({ name, email, receivedAt }));
    res.json({
        total: submissions.length,
        data: safeSubmissions
    });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
