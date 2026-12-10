# RapidDispatch Live Ops

A real-time dispatch control room for RapidDispatch. Dispatchers log in, watch
shipments appear on a live board, assign drivers, and track every shipment
from **Pending → Assigned → In Transit → Delivered** — all updates reach every
open dashboard instantly over WebSockets, with no page refresh.

The core engineering problem this project solves is the **assignment race
condition**: two dispatchers must never be able to assign the same driver to
two different shipments at the same time.

## Tech Stack

- **Frontend:** React (Vite) + Tailwind CSS + Socket.io client + Sonner toasts
- **Backend:** Node.js + Express + Socket.io server
- **Database:** MongoDB with Mongoose
- **Auth:** JWT (email/password dispatcher login)

## Project Structure

```
rapiddispatch-live-ops/
  frontend/          React dashboard (Vite)
    src/
      components/    Login, Header, ShipmentCard, CreateShipmentForm, DriverPanel
      lib/api.js     API base URL, token handling, fetch wrapper
  backend/           Express + Socket.io API
    server.js        Entry point (start script: node server.js)
    src/
      models/        User, Driver, Shipment
      routes/        auth, shipments, drivers
      middleware/    JWT auth middleware
      socket.js      Socket.io setup and broadcasts
      seed.js        Seed data (admin, drivers, sample shipments)
      app.js         Express app and route wiring
```

## Getting Started

### Backend

```bash
cd backend
npm install
cp .env.example .env   # fill in your values
npm start              # or: npm run dev
```

Backend environment variables (see `backend/.env.example`):

| Variable       | Description                                             |
| -------------- | ------------------------------------------------------- |
| `PORT`         | Port the API listens on (default `5000`)                |
| `MONGODB_URI`  | MongoDB connection string                               |
| `JWT_SECRET`   | Secret used to sign login tokens                        |
| `FRONTEND_URL` | Deployed frontend origin, allowed by CORS and sockets   |

On first start the backend seeds the database (only when collections are
empty, so restarts never duplicate data):

- **Dispatcher account:** `dispatcher@rapiddispatch.com` / `dispatch123`
- 6 drivers with different vehicle types
- Sample shipments across all four statuses

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend talks to `http://localhost:5000` by default. To point it at a
deployed backend, set `VITE_API_URL` (see `frontend/.env.example`):

```bash
VITE_API_URL=https://your-backend.example.com
```

## API

All endpoints except login require a JWT: `Authorization: Bearer <token>`.

| Method | Endpoint                        | Description                                  |
| ------ | ------------------------------- | -------------------------------------------- |
| POST   | `/api/auth/login`               | Dispatcher login, returns JWT + user         |
| GET    | `/api/shipments`                | All shipments, newest first                  |
| POST   | `/api/shipments`                | Create a shipment (broadcasts to dashboards) |
| PATCH  | `/api/shipments/:id/status`     | Advance status (assigned → in_transit → delivered) |
| POST   | `/api/shipments/:id/assign`     | Assign a driver `{ driverId }` (see below)   |
| GET    | `/api/drivers`                  | All drivers with availability status         |

## Real-Time Events (Socket.io)

Clients connect with their JWT in the handshake (`auth: { token }`). The
server broadcasts:

| Event              | When                                              |
| ------------------ | ------------------------------------------------- |
| `shipment:created` | A new shipment is created                         |
| `shipment:updated` | A shipment is assigned or its status changes      |
| `driver:updated`   | A driver becomes busy or available again          |

The dashboard shows a green **Connected** / red **Disconnected** indicator.
If the connection drops, a banner appears, and on reconnect the dashboard
re-fetches shipments and drivers so no update is ever missed.

## How the Race Condition Is Handled

The dangerous moment is driver assignment: two dispatchers see the same
driver as "Available" and both click Assign within milliseconds of each
other. A naive check-then-update ("is the driver free? then mark busy")
lets both requests pass the check before either writes, double-booking the
driver.

Instead, assignment uses a single **atomic conditional update** in MongoDB:

```js
const driver = await Driver.findOneAndUpdate(
  { _id: driverId, status: 'available' },
  { status: 'busy', currentShipmentId: shipment._id },
  { new: true }
);
```

The filter only matches while the driver is still `available`, and MongoDB
applies the update atomically — so exactly one of the two competing requests
matches and claims the driver. The losing request matches nothing and the
API returns:

```
HTTP 409 Conflict
{ "message": "Driver already assigned to another shipment" }
```

The dashboard shows that message as an error toast, so the dispatcher knows
immediately to pick another driver instead of silently failing. The shipment
itself is claimed the same way (`status: 'pending'` condition), and if that
claim fails the driver is released again. When a shipment is delivered, the
driver is set back to `available` and every dashboard is notified.

## Deployment Notes

- Frontend: Vercel / Netlify (set `VITE_API_URL` to the backend URL).
- Backend: Render / Railway / Fly.io with WebSocket support
  (start command `node server.js`); set `MONGODB_URI`, `JWT_SECRET` and
  `FRONTEND_URL` (the deployed frontend origin) as environment variables.
- No secrets are committed; `.env` files are gitignored and `.env.example`
  files document what is needed.
