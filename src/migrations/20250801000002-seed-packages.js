'use strict';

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

module.exports = {
  async up({ context: queryInterface }) {
    const [rows] = await queryInterface.sequelize.query(
      'SELECT COUNT(*)::int AS count FROM packages'
    );
    const count = rows[0]?.count ?? 0;
    if (count > 0) {
      return;
    }

    const now = new Date();
    await queryInterface.bulkInsert(
      'packages',
      packages.map((pkg) => ({
        ...pkg,
        priceLabel: pkg.priceLabel || null,
        createdAt: now,
        updatedAt: now,
      }))
    );
  },

  async down({ context: queryInterface }) {
    await queryInterface.bulkDelete('packages', null, {});
  },
};
