const { DataTypes } = require('sequelize');
const sequelize = require('../config/database').sequelize;

const Package = sequelize.define(
  'Package',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    category: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    priceLabel: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    isAddon: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: 'packages',
    timestamps: true,
  }
);

module.exports = Package;
