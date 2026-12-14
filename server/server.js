require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const { setIO } = require('./utils/notify');
const startCron = require('./utils/cron');

const app = express();
const server = http.createServer(app);

const origins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',');
app.use(helmet());
app.use(cors({ origin: origins }));
app.use(express.json());
app.use(morgan('dev'));

// ---- real-time
const io = new Server(server, { cors: { origin: origins } });
io.use((socket, next) => {
  try {
    const { id } = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
    socket.userId = id;
    next();
  } catch (e) {
    next(new Error('unauthorised'));
  }
});
io.on('connection', (socket) => socket.join(`user:${socket.userId}`));
setIO(io);

// ---- routes
app.get('/', (req, res) => res.json({ app: 'AnnSetu API', status: 'running' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/listings', require('./routes/listings'));
app.use('/api/reservations', require('./routes/reservations'));
app.use('/api/deliveries', require('./routes/deliveries'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/admin', require('./routes/admin'));

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.name === 'ValidationError' ? 400 : err.status || 500;
  res.status(status).json({ message: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => {
    startCron();
    server.listen(PORT, () => console.log(`AnnSetu API on port ${PORT}`));
  })
  .catch((e) => {
    console.error('Could not start:', e.message);
    process.exit(1);
  });
