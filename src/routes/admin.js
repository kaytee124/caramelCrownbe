const express = require('express');
const jwt = require('jsonwebtoken');
const { body, param, validationResult } = require('express-validator');
const { Op, fn, col } = require('sequelize');
const { Appointment, Package } = require('../models');
const { adminAuth } = require('../middleware/auth');

const router = express.Router();

const packageValidators = [
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be 0 or greater'),
  body('priceLabel').optional({ nullable: true }).trim(),
  body('isAddon').optional().isBoolean().withMessage('isAddon must be true or false'),
];

function normalizePackageBody(body) {
  const priceLabel =
    body.priceLabel === undefined || body.priceLabel === null || String(body.priceLabel).trim() === ''
      ? null
      : String(body.priceLabel).trim();

  return {
    category: String(body.category).trim(),
    name: String(body.name).trim(),
    price: Number(body.price),
    priceLabel,
    isAddon: Boolean(body.isAddon),
  };
}

router.post(
  '/login',
  [body('key').trim().notEmpty().withMessage('Access key is required')],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    if (req.body.key !== process.env.ADMIN_KEY) {
      return res.status(401).json({ message: 'Invalid access key' });
    }

    const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, {
      expiresIn: '12h',
    });

    res.json({ token });
  }
);

router.get('/packages', adminAuth, async (_req, res) => {
  try {
    const packages = await Package.findAll({
      order: [
        ['category', 'ASC'],
        ['isAddon', 'ASC'],
        ['id', 'ASC'],
      ],
    });
    res.json({ packages });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch packages' });
  }
});

router.post('/packages', adminAuth, packageValidators, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg });
  }

  try {
    const pkg = await Package.create(normalizePackageBody(req.body));
    res.status(201).json({ package: pkg });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create package' });
  }
});

router.put(
  '/packages/:id',
  adminAuth,
  [param('id').isInt({ min: 1 }).withMessage('Invalid package id'), ...packageValidators],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    try {
      const pkg = await Package.findByPk(req.params.id);
      if (!pkg) {
        return res.status(404).json({ message: 'Package not found' });
      }

      await pkg.update(normalizePackageBody(req.body));
      res.json({ package: pkg });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Failed to update package' });
    }
  }
);

router.delete(
  '/packages/:id',
  adminAuth,
  [param('id').isInt({ min: 1 }).withMessage('Invalid package id')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    try {
      const pkg = await Package.findByPk(req.params.id);
      if (!pkg) {
        return res.status(404).json({ message: 'Package not found' });
      }

      const inUse = await Appointment.count({
        where: {
          [Op.or]: [{ packageId: pkg.id }, { addonPackageId: pkg.id }],
        },
      });

      if (inUse > 0) {
        return res.status(400).json({
          message: 'Cannot delete this package because it is used by existing appointments',
        });
      }

      await pkg.destroy();
      res.json({ message: 'Package deleted' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Failed to delete package' });
    }
  }
);

router.get('/appointments', adminAuth, async (_req, res) => {
  try {
    const appointments = await Appointment.findAll({
      include: [
        { model: Package, as: 'package' },
        { model: Package, as: 'addonPackage' },
      ],
      order: [['appointmentAt', 'DESC']],
    });
    res.json({ appointments });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch appointments' });
  }
});

router.get('/stats', adminAuth, async (_req, res) => {
  try {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const todayStr = `${yyyy}-${mm}-${dd}`;

    const bookingsToday = await Appointment.count({
      where: { appointmentDate: todayStr },
    });
    const totalBookings = await Appointment.count();
    const revenueResult = await Appointment.findOne({
      attributes: [[fn('COALESCE', fn('SUM', col('totalPrice')), 0), 'totalRevenue']],
      raw: true,
    });

    res.json({
      bookingsToday,
      totalBookings,
      totalRevenue: Number(revenueResult.totalRevenue) || 0,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch stats' });
  }
});

router.get('/trends', adminAuth, async (_req, res) => {
  try {
    const allPackages = await Package.findAll({
      where: { isAddon: false },
      order: [['id', 'ASC']],
    });

    const appointments = await Appointment.findAll({
      attributes: ['packageId'],
    });

    const countMap = {};
    for (const appt of appointments) {
      countMap[appt.packageId] = (countMap[appt.packageId] || 0) + 1;
    }

    const fullTrends = allPackages.map((pkg) => ({
      packageId: pkg.id,
      name: pkg.name,
      category: pkg.category,
      count: countMap[pkg.id] || 0,
      label: `${pkg.category} — ${pkg.name}`,
    }));

    fullTrends.sort((a, b) => b.count - a.count);

    res.json({
      trends: fullTrends,
      mostBooked: fullTrends[0] || null,
      leastBooked: fullTrends[fullTrends.length - 1] || null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch trends' });
  }
});

router.get('/notifications', adminAuth, async (_req, res) => {
  try {
    const now = new Date();
    const notifications = [];

    // Windows: fire when within threshold (and still in the future)
    // 2 days = within 48 hours
    // 5 hours = within 5 hours
    // 30 mins = within 30 minutes
    const candidates = await Appointment.findAll({
      where: {
        appointmentAt: { [Op.gt]: now },
      },
      include: [
        { model: Package, as: 'package' },
        { model: Package, as: 'addonPackage' },
      ],
      order: [['appointmentAt', 'ASC']],
    });

    const TWO_DAYS_MS = 48 * 60 * 60 * 1000;
    const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;
    const THIRTY_MINS_MS = 30 * 60 * 1000;

    for (const appt of candidates) {
      const msUntil = new Date(appt.appointmentAt).getTime() - now.getTime();
      const styleLabel = appt.package
        ? `${appt.package.category} — ${appt.package.name}`
        : 'Style';
      const base = {
        appointmentId: appt.id,
        customerName: appt.customerName,
        phone: appt.phone,
        style: styleLabel,
        appointmentAt: appt.appointmentAt,
        appointmentDate: appt.appointmentDate,
        appointmentTime: appt.appointmentTime,
      };

      if (msUntil <= TWO_DAYS_MS && !appt.notified2Days) {
        notifications.push({
          ...base,
          type: '2_days',
          message: `${appt.customerName}'s appointment is in about 2 days (${styleLabel})`,
        });
        appt.notified2Days = true;
        await appt.save();
      }

      if (msUntil <= FIVE_HOURS_MS && !appt.notified5Hours) {
        notifications.push({
          ...base,
          type: '5_hours',
          message: `${appt.customerName}'s appointment starts in about 5 hours (${styleLabel})`,
        });
        appt.notified5Hours = true;
        await appt.save();
      }

      if (msUntil <= THIRTY_MINS_MS && !appt.notified30Mins) {
        notifications.push({
          ...base,
          type: '30_mins',
          message: `${appt.customerName}'s appointment starts in about 30 minutes (${styleLabel})`,
        });
        appt.notified30Mins = true;
        await appt.save();
      }
    }

    res.json({ notifications });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch notifications' });
  }
});

module.exports = router;
