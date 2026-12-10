const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    vehicleType: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['available', 'busy'],
      default: 'available',
    },
    currentShipmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shipment',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Driver', driverSchema);
