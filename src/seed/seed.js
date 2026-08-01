require('dotenv').config();
const { sequelize, Package } = require('../models');

const packages = [
  { category: 'Knotless Braids', name: 'Large', price: 80, isAddon: false },
  { category: 'Knotless Braids', name: 'Medium', price: 100, isAddon: false },
  { category: 'Knotless Braids', name: 'Boho', price: 20, isAddon: true },
  { category: 'Twist Styles', name: 'Afro Kinky', price: 60, isAddon: false },
  { category: 'Twist Styles', name: 'Senegalese', price: 85, isAddon: false },
  { category: 'Twist Styles', name: 'Boho', price: 20, isAddon: true },
  {
    category: 'Natural Cornrows',
    name: 'Feed-In Cornrows',
    price: 55,
    priceLabel: '$55–$70',
    isAddon: false,
  },
  { category: 'Natural Cornrows', name: 'Stitch Braids', price: 80, isAddon: false },
  {
    category: 'Natural Cornrows',
    name: 'Half cornrow Half braids',
    price: 85,
    isAddon: false,
  },
  { category: 'Natural Cornrows', name: '8-12 Cornrows', price: 35, isAddon: false },
  { category: "Men's Styles", name: 'Twists', price: 35, isAddon: false },
  { category: "Men's Styles", name: 'Cornrow', price: 30, isAddon: false },
  { category: "Men's Styles", name: 'Design', price: 20, isAddon: true },
  { category: 'Kids Styles', name: 'Twists/Braids', price: 30, isAddon: false },
  { category: 'Kids Styles', name: 'Cornrow', price: 25, isAddon: false },
  { category: 'Kids Styles', name: 'Beads', price: 10, isAddon: true },
];

async function seed() {
  try {
    await sequelize.authenticate();

    const count = await Package.count();
    if (count > 0) {
      console.log(`Packages already seeded (${count} rows). Skipping.`);
      process.exit(0);
    }

    await Package.bulkCreate(packages);
    console.log(`Seeded ${packages.length} packages successfully.`);
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
}

seed();
