require('dotenv').config();
// Ensure Vercel file tracing includes the Postgres driver
require('pg');
const { Sequelize } = require('sequelize');

let sequelizeInstance = null;

function getSequelize() {
  if (sequelizeInstance) {
    return sequelizeInstance;
  }

  if (!process.env.DB_HOST || !process.env.DB_USER) {
    throw new Error('Missing DB_HOST or DB_USER environment variables');
  }

  sequelizeInstance = new Sequelize(
    process.env.DB_NAME || 'postgres',
    process.env.DB_USER,
    process.env.DB_PASSWORD || '',
    {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 5432,
      dialect: 'postgres',
      logging: false,
      dialectOptions: {
        ssl: {
          require: true,
          rejectUnauthorized: false,
        },
      },
    }
  );

  return sequelizeInstance;
}

module.exports = { getSequelize };
