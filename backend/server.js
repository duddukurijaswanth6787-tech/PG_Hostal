const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
    origin: 'http://localhost:4321', // Frontend URL
    credentials: true, // Allow cookies to be sent
}));
app.use(express.json());
app.use(cookieParser());

// Test route
app.get('/', (req, res) => res.send('Hostal Name API Backend Running!'));

// Routes
const ownerRoomsRouter = require('./src/routes/owner/rooms');
const ownerInfrastructureRouter = require('./src/routes/owner/infrastructure');
const ownerFloorsRouter = require('./src/routes/owner/floors');

app.use('/api/owner/rooms', ownerRoomsRouter);
app.use('/api/owner/infrastructure', ownerInfrastructureRouter);
app.use('/api/owner/floors', ownerFloorsRouter);

app.listen(PORT, () => {
    console.log(`Backend Server listening at http://localhost:${PORT}`);
});
