require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');
const { runMigrations } = require('./migrate');
const packagesRouter = require('./routes/packages');
const appointmentsRouter = require('./routes/appointments');
const adminRouter = require('./routes/admin');

// Ensure models/associations are registered
require('./models');

const app = express();
const PORT = process.env.PORT || 5000;

const corsOrigin = process.env.CORS_ORIGIN || '*';
app.use(
  cors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((s) => s.trim()),
  })
);
app.use(express.json());

function healthPayload() {
  return { ok: true, service: 'caramel-crowns-api' };
}

// Health checks must not touch the database (Vercel probes / browser hits /)
app.get('/', (_req, res) => {
  res.json(healthPayload());
});

app.get('/api/health', (_req, res) => {
  res.json(healthPayload());
});

let readyPromise = null;

function ensureDbReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      if (!process.env.DB_HOST || !process.env.DB_USER) {
        throw new Error('Missing DB_HOST or DB_USER environment variables');
      }
      await sequelize.authenticate();
      await runMigrations();
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

app.use('/api', async (req, res, next) => {
  if (req.path === '/health') {
    return next();
  }
  try {
    await ensureDbReady();
    next();
  } catch (err) {
    console.error('Database init failed:', err.message);
    res.status(503).json({ message: 'Database unavailable', error: err.message });
  }
});

app.use('/api/packages', packagesRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/admin', adminRouter);

module.exports = app;

if (require.main === module) {
  ensureDbReady()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Caramel Crowns API running on port ${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err.message);
      process.exit(1);
    });
}
