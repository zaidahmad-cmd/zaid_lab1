const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
const JWT_SECRET = "mysecretkey";

app.use(cors());
app.use(express.json());

// 🔥 IN-MEMORY STORAGE
let users = [];
let tasks = [];
let taskId = 1;

// 🔐 AUTH MIDDLEWARE
const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({ message: "No token" });
    }

    try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch {
        return res.status(403).json({ message: "Invalid token" });
    }
};

// ================= AUTO USERS =================

const createDefaultUsers = async () => {
    if (users.length === 0) {
        const adminPass = await bcrypt.hash("123456", 10);
        const modPass = await bcrypt.hash("123456", 10);
        const viewPass = await bcrypt.hash("123456", 10);

        users.push(
            { id: 1, email: "admin@test.com", password: adminPass, role: "admin" },
            { id: 2, email: "mod@test.com", password: modPass, role: "moderator" },
            { id: 3, email: "view@test.com", password: viewPass, role: "viewer" }
        );

        console.log("✅ Default users created");
    }
};

// ================= AUTH =================

// 📝 REGISTER
app.post('/register', async (req, res) => {
    const { email, password, role } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = {
        id: users.length + 1,
        email,
        password: hashedPassword,
        role
    };

    users.push(user);

    res.json({ id: user.id, email, role });
});

// 🔐 LOGIN
app.post('/login', async (req, res) => {
    const { email, password } = req.body;

    const user = users.find(u => u.email === email);

    if (!user) {
        return res.status(400).json({ message: "User not found" });
    }

    const valid = await bcrypt.compare(password, user.password);

    if (!valid) {
        return res.status(400).json({ message: "Wrong password" });
    }

    const token = jwt.sign(
        { id: user.id, role: user.role },
        JWT_SECRET
    );

    res.json({
        user: {
            id: user.id,
            email: user.email,
            role: user.role
        },
        token
    });
});

// ================= TASKS =================

// 📋 CREATE TASK (admin + moderator)
app.post('/tasks', authMiddleware, (req, res) => {
    if (req.user.role === 'viewer') {
        return res.status(403).json({ message: "Access denied" });
    }

    const task = {
        id: taskId++,
        title: req.body.title,
        description: req.body.description,
        createdBy: req.user.role
    };

    tasks.push(task);

    res.json(task);
});

// 📋 GET TASKS (shared)
app.get('/tasks', authMiddleware, (req, res) => {
    res.json(tasks);
});

// 🗑 DELETE TASK (admin only)
app.delete('/tasks/:id', authMiddleware, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: "Access denied" });
    }

    const { id } = req.params;

    tasks = tasks.filter(t => t.id != id);

    res.json({ message: "Task deleted" });
});

// 🚀 START SERVER
app.listen(3000, async () => {
    await createDefaultUsers();
    console.log("Server running on port 3000");
});
//cd ~/Documents/zaid/lab1/server
//ls
//node index.js
