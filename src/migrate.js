const { Umzug, SequelizeStorage } = require('umzug');

function getSequelize() {
  return require('./config/database').sequelize;
}

function createMigrator() {
  const sequelize = getSequelize();
  return new Umzug({
    migrations: {
      glob: ['migrations/*.js', { cwd: __dirname }],
    },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: console,
  });
}

async function runMigrations() {
  const umzug = createMigrator();
  const executed = await umzug.up();
  if (executed.length === 0) {
    console.log('No pending migrations.');
  } else {
    console.log(
      `Applied ${executed.length} migration(s):`,
      executed.map((m) => m.name).join(', ')
    );
  }
  return executed;
}

module.exports = { runMigrations, createMigrator };
