require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { sequelize } = require('./models');
const packagesRouter = require('./routes/packages');
const appointmentsRouter = require('./routes/appointments');
const adminRouter = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'caramel-crowns-api' });
});

app.use('/api/packages', packagesRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/admin', adminRouter);

async function start() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    app.listen(PORT, () => {
      console.log(`Caramel Crowns API running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
