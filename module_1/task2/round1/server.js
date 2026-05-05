const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
const path = require('path');

const app = express();
const PORT = 3000;
const SALT_ROUNDS = 10;

// In-memory user store: { username: { passwordHash, email } }
const users = {};

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'super-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 } // 1 hour
}));

// ── Auth middleware ─────────────────────────────────────────────────────────
function requireAuth(req, res, next) {
  if (req.session.username) return next();
  res.redirect('/login.html');
}

// ── API routes ──────────────────────────────────────────────────────────────
app.post('/api/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password)
    return res.status(400).json({ error: 'All fields are required.' });

  if (username.length < 3)
    return res.status(400).json({ error: 'Username must be at least 3 characters.' });

  if (password.length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });

  if (users[username])
    return res.status(409).json({ error: 'Username already taken.' });

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  users[username] = { passwordHash, email };

  req.session.username = username;
  res.json({ message: 'Registration successful.' });
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password)
    return res.status(400).json({ error: 'Username and password are required.' });

  const user = users[username];
  if (!user)
    return res.status(401).json({ error: 'Invalid username or password.' });

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match)
    return res.status(401).json({ error: 'Invalid username or password.' });

  req.session.username = username;
  res.json({ message: 'Login successful.' });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ message: 'Logged out.' }));
});

app.get('/api/me', requireAuth, (req, res) => {
  const user = users[req.session.username];
  res.json({ username: req.session.username, email: user.email });
});

// ── Protected page ──────────────────────────────────────────────────────────
app.get('/dashboard', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.listen(PORT, () =>
  console.log(`Server running at http://localhost:${PORT}`)
);
