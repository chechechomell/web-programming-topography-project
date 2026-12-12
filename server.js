// server.js  25101198 체 아담 하리스 빈 체 모하마드 슈크리

const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

const dataDir = path.join(ROOT, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, 'app.db'));
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec(fs.readFileSync(path.join(ROOT, 'schema.sql'), 'utf8'));

const SEED_USERS = [
    { username: 'test', password: 'admin' },
    { username: 'admin', password: 'admin' }
];

const SEED_PLACES = [
    { name: '북한산 백운대 (Bukhansan)', lat: 37.6584, lng: 126.9780, elevation: 836 },
    { name: '남산 (Namsan)', lat: 37.5512, lng: 126.9882, elevation: 262 },
    { name: '관악산 (Gwanaksan)', lat: 37.4455, lng: 126.9636, elevation: 632 },
    { name: '아차산 (Achasan)', lat: 37.5513, lng: 127.1010, elevation: 287 },
    { name: '여의도 한강공원 (Hangang Park)', lat: 37.5283, lng: 126.9326, elevation: 10 }
];

const SEED_TRIPS = [
    {
        name: '남산 → 한강 (Namsan to Hangang)',
        points: [
            { lat: 37.5512, lng: 126.9882, elevation: 262 },
            { lat: 37.5400, lng: 126.9880, elevation: 90 },
            { lat: 37.5290, lng: 126.9880, elevation: 25 }
        ]
    }
];

function haversineMeters(a, b) {
    const R = 6371000;
    const rad = d => (d * Math.PI) / 180;
    const dLat = rad(b.lat - a.lat);
    const dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 +
        Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
}

function seedDatabase() {
    const findUser = db.prepare('SELECT id FROM users WHERE username = ?');
    const addUser = db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)');
    const addPlace = db.prepare('INSERT INTO saved_places (user_id, name, lat, lng, elevation) VALUES (?, ?, ?, ?, ?)');
    const addTrip = db.prepare('INSERT INTO saved_trips (user_id, name, points_json, distance_m) VALUES (?, ?, ?, ?)');

    db.exec('BEGIN');
    try {
        for (const u of SEED_USERS) {
            if (findUser.get(u.username)) continue;
            const userId = addUser.run(u.username, bcrypt.hashSync(u.password, 10)).lastInsertRowid;

            SEED_PLACES.forEach(p => addPlace.run(userId, p.name, p.lat, p.lng, p.elevation));

            SEED_TRIPS.forEach(trip => {
                let total = 0;
                for (let i = 1; i < trip.points.length; i++) {
                    total += haversineMeters(trip.points[i - 1], trip.points[i]);
                }
                addTrip.run(userId, trip.name, JSON.stringify(trip.points), total);
            });
            console.log(`seeded default user "${u.username}"`);
        }
        db.exec('COMMIT');
    } catch (err) {
        db.exec('ROLLBACK');
        throw err;
    }
}

seedDatabase();

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '200kb' }));
app.use(session({
    name: 'topo.sid',
    secret: process.env.SESSION_SECRET || 'dev-only-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production' ? 'auto' : false,
        maxAge: 1000 * 60 * 60 * 24 * 7
    }
}));

app.use('/styles', express.static(path.join(ROOT, 'styles')));
app.use('/js', express.static(path.join(ROOT, 'js')));
app.get('/', (req, res) => res.sendFile(path.join(ROOT, 'index.html')));

const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'NOT_LOGGED_IN' });
    }
    next();
}

function startSession(req, res, user, status) {
    req.session.regenerate(err => {
        if (err) return res.status(500).json({ error: 'SERVER_ERROR' });
        req.session.userId = user.id;
        req.session.username = user.username;
        res.status(status).json({ user: { id: user.id, username: user.username } });
    });
}

const isNum = v => typeof v === 'number' && Number.isFinite(v);
const validLat = v => isNum(v) && v >= -90 && v <= 90;
const validLng = v => isNum(v) && v >= -180 && v <= 180;
const validElev = v => v === null || v === undefined || isNum(v);
const cleanName = v => (typeof v === 'string' ? v.trim().slice(0, 40) : '');

app.post('/api/register', (req, res) => {
    const { username, password } = req.body || {};

    if (typeof username !== 'string' || !USERNAME_RE.test(username)) {
        return res.status(400).json({ error: 'INVALID_USERNAME' });
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 72) {
        return res.status(400).json({ error: 'INVALID_PASSWORD' });
    }

    try {
        const hash = bcrypt.hashSync(password, 10);
        const result = db
            .prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)')
            .run(username, hash);
        startSession(req, res, { id: result.lastInsertRowid, username }, 201);
    } catch (err) {
        if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({ error: 'USERNAME_TAKEN' });
        }
        console.error('register failed:', err);
        res.status(500).json({ error: 'SERVER_ERROR' });
    }
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ error: 'BAD_CREDENTIALS' });
    }

    const user = db.prepare('SELECT id, username, password_hash FROM users WHERE username = ?').get(username);
    const ok = bcrypt.compareSync(password, user ? user.password_hash : DUMMY_HASH);

    if (!user || !ok) {
        return res.status(401).json({ error: 'BAD_CREDENTIALS' });
    }
    startSession(req, res, user, 200);
});

app.post('/api/logout', (req, res) => {
    req.session.destroy(() => {
        res.clearCookie('topo.sid');
        res.json({ ok: true });
    });
});

app.get('/api/me', (req, res) => {
    if (!req.session.userId) return res.json({ user: null });
    res.json({ user: { id: req.session.userId, username: req.session.username } });
});

const placeToJson = r => ({
    id: r.id, name: r.name, lat: r.lat, lng: r.lng, elevation: r.elevation, createdAt: r.created_at
});

app.get('/api/places', requireAuth, (req, res) => {
    const rows = db
        .prepare('SELECT * FROM saved_places WHERE user_id = ? ORDER BY id DESC')
        .all(req.session.userId);
    res.json({ places: rows.map(placeToJson) });
});

app.post('/api/places', requireAuth, (req, res) => {
    const { lat, lng, elevation } = req.body || {};
    const name = cleanName(req.body && req.body.name);

    if (!name || !validLat(lat) || !validLng(lng) || !validElev(elevation)) {
        return res.status(400).json({ error: 'INVALID_DATA' });
    }

    const count = db.prepare('SELECT COUNT(*) AS n FROM saved_places WHERE user_id = ?').get(req.session.userId).n;
    if (count >= 200) return res.status(400).json({ error: 'LIMIT_REACHED' });

    const result = db
        .prepare('INSERT INTO saved_places (user_id, name, lat, lng, elevation) VALUES (?, ?, ?, ?, ?)')
        .run(req.session.userId, name, lat, lng, elevation ?? null);
    const row = db.prepare('SELECT * FROM saved_places WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ place: placeToJson(row) });
});

app.delete('/api/places/:id', requireAuth, (req, res) => {
    const result = db
        .prepare('DELETE FROM saved_places WHERE id = ? AND user_id = ?')
        .run(Number(req.params.id), req.session.userId);
    if (result.changes === 0) return res.status(404).json({ error: 'NOT_FOUND' });
    res.json({ ok: true });
});

const tripToJson = r => ({
    id: r.id,
    name: r.name,
    points: JSON.parse(r.points_json),
    distanceM: r.distance_m,
    createdAt: r.created_at
});

app.get('/api/trips', requireAuth, (req, res) => {
    const rows = db
        .prepare('SELECT * FROM saved_trips WHERE user_id = ? ORDER BY id DESC')
        .all(req.session.userId);
    res.json({ trips: rows.map(tripToJson) });
});

app.post('/api/trips', requireAuth, (req, res) => {
    const { points, distanceM } = req.body || {};
    const name = cleanName(req.body && req.body.name);

    const pointsOk =
        Array.isArray(points) &&
        points.length >= 2 &&
        points.length <= 500 &&
        points.every(p => p && validLat(p.lat) && validLng(p.lng) && validElev(p.elevation));

    if (!name || !pointsOk || !isNum(distanceM) || distanceM < 0) {
        return res.status(400).json({ error: 'INVALID_DATA' });
    }

    const count = db.prepare('SELECT COUNT(*) AS n FROM saved_trips WHERE user_id = ?').get(req.session.userId).n;
    if (count >= 100) return res.status(400).json({ error: 'LIMIT_REACHED' });

    const cleanPoints = points.map(p => ({ lat: p.lat, lng: p.lng, elevation: p.elevation ?? null }));

    const result = db
        .prepare('INSERT INTO saved_trips (user_id, name, points_json, distance_m) VALUES (?, ?, ?, ?)')
        .run(req.session.userId, name, JSON.stringify(cleanPoints), distanceM);
    const row = db.prepare('SELECT * FROM saved_trips WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ trip: tripToJson(row) });
});

app.delete('/api/trips/:id', requireAuth, (req, res) => {
    const result = db
        .prepare('DELETE FROM saved_trips WHERE id = ? AND user_id = ?')
        .run(Number(req.params.id), req.session.userId);
    if (result.changes === 0) return res.status(404).json({ error: 'NOT_FOUND' });
    res.json({ ok: true });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'NOT_FOUND' }));

app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'INVALID_DATA' });
    }
    console.error(err);
    res.status(500).json({ error: 'SERVER_ERROR' });
});

app.listen(PORT, () => {
    console.log(`Topography platform running at http://localhost:${PORT}`);
});