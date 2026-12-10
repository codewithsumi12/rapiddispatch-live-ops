const mongoose = require('mongoose');

const shipmentSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true },
    pickupAddress: { type: String, required: true, trim: true },
    dropAddress: { type: String, required: true, trim: true },
    weightKg: { type: Number, required: true, min: 0 },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['pending', 'assigned', 'in_transit', 'delivered'],
      default: 'pending',
    },
    assignedDriverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Shipment', shipmentSchema);
