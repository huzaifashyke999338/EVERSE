import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';

import connectDB from './config/db.js';
import { initSocket } from './socket.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { startPaymentDeadlineJob } from './jobs/paymentDeadlineJob.js';

// Routes
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import teamRoutes from './routes/teamRoutes.js';
import tournamentRoutes from './routes/tournamentRoutes.js';
import matchRoutes from './routes/matchRoutes.js';
import paymentRoutes, { webhookHandler } from './routes/paymentRoutes.js';
import circleRoutes from './routes/circleRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import feedRoutes from './routes/feedRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

await connectDB();

const app = express();
const server = http.createServer(app);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',');

const io = new Server(server, {
  cors: { origin: allowedOrigins, credentials: true },
});
initSocket(io);

// Make io available to controllers via req.app.get('io')
app.set('io', io);

app.use(cors({ origin: allowedOrigins, credentials: true }));

// Stripe webhook needs the raw body — must come BEFORE express.json()
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), webhookHandler);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => res.json({ status: 'E-Verse API running', version: '1.0.0' }));
app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date() }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/tournaments', tournamentRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/circles', circleRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/feed', feedRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

app.use(notFound);
app.use(errorHandler);

// Cron jobs
startPaymentDeadlineJob(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`E-Verse server listening on port ${PORT}`));

export { app, io };
