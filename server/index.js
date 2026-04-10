const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const pool = require('./db');

const app = express();

// 🔑 SECRET KEY
const JWT_SECRET = "mysecretkey";

// 🔧 MIDDLEWARE
app.use(cors());
app.use(express.json());

// 🧪 TEST ROUTE
app.get('/', (req, res) => {
    res.send('API is working 🚀');
});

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
    } catch (err) {
        return res.status(403).json({ message: "Invalid token" });
    }
};

// 📝 REGISTER
app.post('/register', async (req, res) => {
    try {
        const { email, password, role } = req.body;

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await pool.query(
            'INSERT INTO users (email, password, role) VALUES ($1, $2, $3) RETURNING id, email, role',
            [email, hashedPassword, role]
        );

        res.json(newUser.rows[0]);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// 🔐 LOGIN
app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [email]
        );

        if (user.rows.length === 0) {
            return res.status(400).json({ message: "User not found" });
        }

        const validPassword = await bcrypt.compare(password, user.rows[0].password);

        if (!validPassword) {
            return res.status(400).json({ message: "Wrong password" });
        }

        const token = jwt.sign(
            { id: user.rows[0].id, role: user.rows[0].role },
            JWT_SECRET,
            { expiresIn: '1h' }
        );

        res.json({
            user: {
                id: user.rows[0].id,
                email: user.rows[0].email,
                role: user.rows[0].role
            },
            token
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// 👤 PROFILE (PROTECTED)
app.get('/profile', authMiddleware, (req, res) => {
    res.json({
        message: "Access granted",
        user: req.user
    });
});

// 📋 CREATE TASK
app.post('/tasks', authMiddleware, async (req, res) => {
    try {
        const { title, description } = req.body;

        const newTask = await pool.query(
            'INSERT INTO tasks (title, description, user_id) VALUES ($1, $2, $3) RETURNING *',
            [title, description, req.user.id]
        );

        res.json(newTask.rows[0]);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// 📋 GET TASKS
app.get('/tasks', authMiddleware, async (req, res) => {
    try {
        const tasks = await pool.query(
            'SELECT * FROM tasks WHERE user_id = $1',
            [req.user.id]
        );

        res.json(tasks.rows);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// 🗑 DELETE TASK (FIXED ✅)
app.delete('/tasks/:id', authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;

        await pool.query(
            'DELETE FROM tasks WHERE id = $1 AND user_id = $2',
            [id, req.user.id]
        );

        res.json({ message: 'Task deleted' });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// 🚀 START SERVER
app.listen(3000, () => {
    console.log('Server running on port 3000');
});