# Prompts Used

### Prompt 1

**Task:** Plan the project structure for a real-time dispatch dashboard.

**Prompt:** "I am building a real-time dispatch dashboard: React frontend, Express backend, Socket.io for live updates and MongoDB. Suggest a clean folder structure with separate frontend and backend folders, and list the models I need for dispatchers, drivers and shipments."

**AI Response Summary:** Suggested a monorepo layout with `frontend/` and `backend/`, backend split into models/routes/middleware, and three Mongoose models: User, Driver and Shipment with status enums.

**What I Changed:** Kept the structure but simplified it to match how I usually write Express apps — one `app.js` for wiring, a separate `socket.js` for the Socket.io server, and `server.js` at the backend root as the start entry.

### Prompt 2

**Task:** Dispatcher login with JWT.

**Prompt:** "Write an Express login route that checks email and password with bcrypt and returns a JWT, plus auth middleware that protects routes using the Authorization Bearer header."

**AI Response Summary:** Provided a login handler with bcrypt compare, `jwt.sign` with 7-day expiry, and middleware returning 401 for missing or invalid tokens.

**What I Changed:** Made the error message the same ("Invalid email or password") whether the email exists or not, and lowercased the email before lookup so login is not case sensitive.

### Prompt 3

**Task:** Prevent two dispatchers assigning the same driver at the same time.

**Prompt:** "Two dispatchers might assign the same driver to different shipments at the exact same moment. How do I make sure only one assignment succeeds in MongoDB with Mongoose, and the other gets an HTTP 409 error?"

**AI Response Summary:** Explained that check-then-update has a race window, and recommended a single atomic conditional update with `findOneAndUpdate` filtering on `status: 'available'`, treating a null result as the conflict case.

**What I Changed:** Added a second conditional claim on the shipment itself (only while `pending`), with driver release if that claim fails, plus a check to return 404 when the driver does not exist instead of a misleading 409.

### Prompt 4

**Task:** Broadcast shipment and driver changes with Socket.io.

**Prompt:** "How do I emit Socket.io events from Express route handlers after creating or updating a record, and how should the React client update its state when events arrive?"

**AI Response Summary:** Suggested keeping a single `io` instance in a module with an emit helper, emitting `shipment:created` / `shipment:updated` / `driver:updated` after each write, and upserting items by id on the client.

**What I Changed:** Added JWT verification in the socket handshake so only logged in dispatchers connect, and made the client re-fetch all data after a reconnect so missed events cannot leave the board stale.

### Prompt 5

**Task:** Build the four-column dispatch board UI.

**Prompt:** "Design a dispatch board in React and Tailwind with four columns - Pending, Assigned, In Transit, Delivered. Cards show customer, pickup, drop, weight and priority. Pending cards need a driver dropdown and Assign button; assigned cards a Start Transit button; in-transit cards a Mark Delivered button."

**AI Response Summary:** Gave a column configuration array, a card component with priority badge colors, and conditional action areas per status.

**What I Changed:** Moved the assign/status API calls into the card component with toast feedback (including the 409 message), and added a driver panel and connection indicator in the header to match the control-room layout I wanted.

### Prompt 6

**Task:** Seed data so the dashboard is not empty on first run.

**Prompt:** "Write a seed function that runs on server start and inserts an admin user, a few drivers and sample shipments only if the collections are empty."

**AI Response Summary:** Provided count checks before inserting, bcrypt hashing for the seeded password, and sample records across statuses.

**What I Changed:** Made the seeded driver statuses consistent with the seeded shipments (drivers on assigned/in-transit shipments start as busy with `currentShipmentId` set), so the board and driver panel agree from the first load.
