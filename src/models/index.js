const { getSequelize } = require('../config/database');
const Package = require('./Package');
const Appointment = require('./Appointment');

Package.hasMany(Appointment, {
  foreignKey: 'packageId',
  as: 'appointments',
});

Appointment.belongsTo(Package, {
  foreignKey: 'packageId',
  as: 'package',
});

Appointment.belongsTo(Package, {
  foreignKey: 'addonPackageId',
  as: 'addonPackage',
});

module.exports = {
  get sequelize() {
    return getSequelize();
  },
  Package,
  Appointment,
};
