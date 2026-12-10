const express = require('express');
const Shipment = require('../models/Shipment');
const Driver = require('../models/Driver');
const auth = require('../middleware/auth');
const { emitToAll } = require('../socket');

const router = express.Router();

// Shape a shipment for the frontend, with the driver name included
function formatShipment(shipment) {
  const driver = shipment.assignedDriverId;
  return {
    id: shipment._id,
    customerName: shipment.customerName,
    pickupAddress: shipment.pickupAddress,
    dropAddress: shipment.dropAddress,
    weightKg: shipment.weightKg,
    priority: shipment.priority,
    status: shipment.status,
    assignedDriverId: driver ? driver._id || driver : null,
    assignedDriverName: driver && driver.name ? driver.name : null,
    createdAt: shipment.createdAt,
    updatedAt: shipment.updatedAt,
  };
}

// GET /api/shipments - all shipments, newest first
router.get('/', auth, async (req, res) => {
  try {
    const shipments = await Shipment.find()
      .sort({ createdAt: -1 })
      .populate('assignedDriverId', 'name');
    res.json(shipments.map(formatShipment));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/shipments - create a shipment and tell every dashboard
router.post('/', auth, async (req, res) => {
  try {
    const { customerName, pickupAddress, dropAddress, weightKg, priority } = req.body;

    if (!customerName || !pickupAddress || !dropAddress) {
      return res
        .status(400)
        .json({ message: 'Customer name, pickup and drop address are required' });
    }

    const weight = Number(weightKg);
    if (!weight || weight <= 0) {
      return res.status(400).json({ message: 'Weight must be more than 0 kg' });
    }

    const shipment = await Shipment.create({
      customerName,
      pickupAddress,
      dropAddress,
      weightKg: weight,
      priority: ['Low', 'Medium', 'High'].includes(priority) ? priority : 'Medium',
    });

    const formatted = formatShipment(shipment);
    emitToAll('shipment:created', formatted);
    res.status(201).json(formatted);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PATCH /api/shipments/:id/status - move a shipment forward
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const shipment = await Shipment.findById(req.params.id);

    if (!shipment) {
      return res.status(404).json({ message: 'Shipment not found' });
    }

    // Only forward moves are allowed: assigned -> in_transit -> delivered
    const allowedNext = {
      assigned: 'in_transit',
      in_transit: 'delivered',
    };
    if (allowedNext[shipment.status] !== status) {
      return res.status(400).json({
        message: 'Shipment cannot move from ' + shipment.status + ' to ' + status,
      });
    }

    shipment.status = status;
    await shipment.save();

    // Once delivered, the driver is free for the next shipment
    if (status === 'delivered' && shipment.assignedDriverId) {
      const driver = await Driver.findByIdAndUpdate(
        shipment.assignedDriverId,
        { status: 'available', currentShipmentId: null },
        { new: true }
      );
      if (driver) {
        emitToAll('driver:updated', driver);
      }
    }

    const populated = await shipment.populate('assignedDriverId', 'name');
    const formatted = formatShipment(populated);
    emitToAll('shipment:updated', formatted);
    res.json(formatted);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/shipments/:id/assign - assign a driver to a pending shipment.
// This is the race-condition critical endpoint: two dispatchers may click
// Assign for the same driver at the same moment, but only one can win.
router.post('/:id/assign', auth, async (req, res) => {
  try {
    const { driverId } = req.body;
    if (!driverId) {
      return res.status(400).json({ message: 'driverId is required' });
    }

    const shipment = await Shipment.findById(req.params.id);
    if (!shipment) {
      return res.status(404).json({ message: 'Shipment not found' });
    }
    if (shipment.status !== 'pending') {
      return res.status(400).json({ message: 'Shipment is already assigned' });
    }

    // Atomically claim the driver: the update only matches while the driver
    // is still 'available', so if another dispatcher claimed this driver a
    // millisecond earlier, this update matches nothing and we return 409.
    const driver = await Driver.findOneAndUpdate(
      { _id: driverId, status: 'available' },
      { status: 'busy', currentShipmentId: shipment._id },
      { new: true }
    );

    if (!driver) {
      const exists = await Driver.exists({ _id: driverId });
      if (!exists) {
        return res.status(404).json({ message: 'Driver not found' });
      }
      return res
        .status(409)
        .json({ message: 'Driver already assigned to another shipment' });
    }

    // Claim the shipment too, in case another dispatcher assigned it first.
    const updated = await Shipment.findOneAndUpdate(
      { _id: shipment._id, status: 'pending' },
      { status: 'assigned', assignedDriverId: driver._id },
      { new: true }
    );

    if (!updated) {
      // Someone else took this shipment - release the driver again.
      const released = await Driver.findByIdAndUpdate(
        driver._id,
        { status: 'available', currentShipmentId: null },
        { new: true }
      );
      emitToAll('driver:updated', released);
      return res.status(409).json({ message: 'Shipment is already assigned' });
    }

    const populated = await updated.populate('assignedDriverId', 'name');
    const formatted = formatShipment(populated);
    emitToAll('shipment:updated', formatted);
    emitToAll('driver:updated', driver);
    res.json(formatted);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
module.exports.formatShipment = formatShipment;
