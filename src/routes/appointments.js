const express = require('express');
const { body, validationResult } = require('express-validator');
const { Appointment, Package } = require('../models');

const router = express.Router();

function combineDateTime(dateStr, timeStr) {
  // timeStr expected as HH:MM (24h)
  return new Date(`${dateStr}T${timeStr}:00`);
}

function isSunday(dateStr) {
  const d = new Date(`${dateStr}T12:00:00`);
  return d.getDay() === 0;
}

router.post(
  '/',
  [
    body('customerName').trim().notEmpty().withMessage('Name is required'),
    body('phone').trim().notEmpty().withMessage('Phone is required'),
    body('packageId').isInt({ min: 1 }).withMessage('Style is required'),
    body('addonPackageId').optional({ nullable: true }).isInt({ min: 1 }),
    body('appointmentDate').isISO8601().withMessage('Valid date is required'),
    body('appointmentTime')
      .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
      .withMessage('Valid time is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const {
      customerName,
      phone,
      packageId,
      addonPackageId,
      appointmentDate,
      appointmentTime,
    } = req.body;

    if (isSunday(appointmentDate)) {
      return res.status(400).json({ message: 'Appointments are Mon–Sat only' });
    }

    const hour = Number(appointmentTime.split(':')[0]);
    if (hour < 9 || hour > 18) {
      return res.status(400).json({ message: 'Choose a time between 9:00 AM and 6:00 PM' });
    }

    try {
      const basePackage = await Package.findByPk(packageId);
      if (!basePackage || basePackage.isAddon) {
        return res.status(400).json({ message: 'Invalid style selected' });
      }

      let addon = null;
      let total = Number(basePackage.price);

      if (addonPackageId) {
        addon = await Package.findByPk(addonPackageId);
        if (
          !addon ||
          !addon.isAddon ||
          addon.category !== basePackage.category
        ) {
          return res.status(400).json({ message: 'Invalid add-on for this style' });
        }
        total += Number(addon.price);
      }

      const appointmentAt = combineDateTime(appointmentDate, appointmentTime);
      if (Number.isNaN(appointmentAt.getTime()) || appointmentAt <= new Date()) {
        return res.status(400).json({ message: 'Please choose a future date and time' });
      }

      const appointment = await Appointment.create({
        customerName: customerName.trim(),
        phone: phone.trim(),
        packageId: basePackage.id,
        addonPackageId: addon ? addon.id : null,
        totalPrice: total.toFixed(2),
        appointmentDate,
        appointmentTime,
        appointmentAt,
      });

      const full = await Appointment.findByPk(appointment.id, {
        include: [
          { model: Package, as: 'package' },
          { model: Package, as: 'addonPackage' },
        ],
      });

      res.status(201).json({ message: 'Appointment booked', appointment: full });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Failed to book appointment' });
    }
  }
);

module.exports = router;
