require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: true, // reflect any Origin (ignore restrictive Vercel CORS_ORIGIN)
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json());

function healthPayload() {
  return { ok: true, service: 'caramel-crowns-api' };
}

// No DB / Sequelize / Umzug here — safe for Vercel probes
app.get('/', (_req, res) => {
  res.status(200).json(healthPayload());
});

app.get('/api/health', (_req, res) => {
  res.status(200).json(healthPayload());
});

let readyPromise = null;

function ensureDbReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      const database = require('./config/database');
      const getSequelize = database.getSequelize || database.default?.getSequelize;
      if (typeof getSequelize !== 'function') {
        throw new Error(
          `Database module invalid. Keys: ${Object.keys(database || {}).join(', ') || 'none'}`
        );
      }

      const sequelize = getSequelize();
      require('./models');
      const { runMigrations } = require('./migrate');

      await sequelize.authenticate();
      await runMigrations();
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

async function withDb(req, res, next) {
  try {
    await ensureDbReady();
    next();
  } catch (err) {
    console.error('Database init failed:', err.message);
    res.status(503).json({ message: 'Database unavailable', error: err.message });
  }
}

app.use('/api/packages', withDb, (req, res, next) => {
  require('./routes/packages')(req, res, next);
});

app.use('/api/appointments', withDb, (req, res, next) => {
  require('./routes/appointments')(req, res, next);
});

app.use('/api/admin', withDb, (req, res, next) => {
  require('./routes/admin')(req, res, next);
});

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
