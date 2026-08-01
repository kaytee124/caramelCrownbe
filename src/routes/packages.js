const express = require('express');
const { Package } = require('../models');

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const packages = await Package.findAll({
      order: [
        ['category', 'ASC'],
        ['isAddon', 'ASC'],
        ['id', 'ASC'],
      ],
    });

    const byCategory = {};
    for (const pkg of packages) {
      if (!byCategory[pkg.category]) {
        byCategory[pkg.category] = [];
      }
      byCategory[pkg.category].push(pkg);
    }

    res.json({ packages, byCategory });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch packages' });
  }
});

module.exports = router;
