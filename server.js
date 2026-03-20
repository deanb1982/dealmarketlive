require('dotenv').config();

const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const rateLimit  = require('express-rate-limit');
const path       = require('path');
const { getDB }  = require('./backend/db');
const routes     = require('./backend/routes');
const mcRoutes   = require('./backend/marketcheck');

const app  = express();
const PORT = process.env.PORT || 3002;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || '*', credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const apiLimiter  = rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20,  message: { error: 'Too many auth attempts' } });
const mcLimiter   = rateLimit({ windowMs: 60 * 1000,      max: 30,  message: { error: 'Too many vehicle search requests' } });

app.use('/api/', apiLimiter);
app.use('/api/auth/', authLimiter);
app.use('/api/mc/', mcLimiter);

// Routes
app.use('/api', routes);
app.use('/api/mc', mcRoutes);

// Frontend
app.use(express.static(path.join(__dirname, 'frontend')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'frontend', 'index.html')));
app.get('/health', (req, res) => res.json({ ok: true, ts: new Date().toISOString() }));
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => { console.error(err.stack); res.status(500).json({ error: 'Internal server error' }); });

try {
  getDB();
  app.listen(PORT, () => {
    console.log(`\n🚗  DealMarket running on http://localhost:${PORT}`);
    console.log(`    Admin Panel: http://localhost:${PORT}/admin.html`);
    console.log(`    Salesperson Panel: http://localhost:${PORT}/salesperson.html`);
  });
} catch (err) {
  console.error('DB init failed:', err);
  process.exit(1);
}
