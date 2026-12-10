const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Driver = require('./models/Driver');
const Shipment = require('./models/Shipment');

// Runs on server start. Only inserts data when a collection is empty,
// so restarts never duplicate the seed data.
async function seedData() {
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    const hashed = await bcrypt.hash('dispatch123', 10);
    await User.create({
      name: 'Dispatch Admin',
      email: 'dispatcher@rapiddispatch.com',
      password: hashed,
    });
    console.log('Seeded dispatcher account');
  }

  let drivers = await Driver.find();
  if (drivers.length === 0) {
    drivers = await Driver.insertMany([
      { name: 'Marcus Reed', phone: '+1 312-555-0148', vehicleType: 'Van' },
      { name: 'Elena Torres', phone: '+1 773-555-0192', vehicleType: 'Truck' },
      { name: 'James Carter', phone: '+1 312-555-0175', vehicleType: 'Bike' },
      { name: 'Priya Nair', phone: '+1 646-555-0139', vehicleType: 'Mini Truck' },
      { name: 'David Kim', phone: '+1 415-555-0164', vehicleType: 'Pickup' },
      { name: 'Sarah Johnson', phone: '+1 206-555-0117', vehicleType: 'Van' },
    ]);
    console.log('Seeded drivers');
  }

  const shipmentCount = await Shipment.countDocuments();
  if (shipmentCount === 0) {
    const samples = await Shipment.insertMany([
      {
        customerName: 'FreshMart Grocers',
        pickupAddress: '1200 W Fulton Market, Chicago, IL',
        dropAddress: '845 N Michigan Ave, Chicago, IL',
        weightKg: 42,
        priority: 'High',
        status: 'pending',
      },
      {
        customerName: 'BluePeak Electronics',
        pickupAddress: '77 W Wacker Dr, Chicago, IL',
        dropAddress: '233 S Wacker Dr, Chicago, IL',
        weightKg: 12.5,
        priority: 'Medium',
        status: 'pending',
      },
      {
        customerName: 'Harbor Books',
        pickupAddress: '57th Street Books, Chicago, IL',
        dropAddress: '1225 E 57th St, Chicago, IL',
        weightKg: 8,
        priority: 'Low',
        status: 'pending',
      },
      {
        customerName: 'City Pharmacy',
        pickupAddress: '400 E Randolph St, Chicago, IL',
        dropAddress: '900 N Lake Shore Dr, Chicago, IL',
        weightKg: 5,
        priority: 'High',
        status: 'assigned',
        assignedDriverId: drivers[0]._id,
      },
      {
        customerName: 'Northside Furniture',
        pickupAddress: '1800 W Cermak Rd, Chicago, IL',
        dropAddress: '3500 N Clark St, Chicago, IL',
        weightKg: 120,
        priority: 'Medium',
        status: 'in_transit',
        assignedDriverId: drivers[1]._id,
      },
      {
        customerName: 'GreenLeaf Florist',
        pickupAddress: '2100 S Halsted St, Chicago, IL',
        dropAddress: '111 E Chestnut St, Chicago, IL',
        weightKg: 3.5,
        priority: 'Low',
        status: 'delivered',
        assignedDriverId: drivers[2]._id,
      },
    ]);

    // Keep driver status in step with the seeded shipments:
    // drivers on assigned / in_transit shipments are busy.
    await Driver.findByIdAndUpdate(drivers[0]._id, {
      status: 'busy',
      currentShipmentId: samples[3]._id,
    });
    await Driver.findByIdAndUpdate(drivers[1]._id, {
      status: 'busy',
      currentShipmentId: samples[4]._id,
    });

    console.log('Seeded sample shipments');
  }
}

module.exports = seedData;
