const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const shipmentRoutes = require('./routes/shipments');
const driverRoutes = require('./routes/drivers');
const { getAllowedOrigins } = require('./socket');

const app = express();

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (curl, Postman) and our frontends
      if (!origin || getAllowedOrigins().includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
  })
);
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ message: 'RapidDispatch Live Ops API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/shipments', shipmentRoutes);
app.use('/api/drivers', driverRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Final error handler so bad JSON etc. still returns clean JSON
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

module.exports = app;
