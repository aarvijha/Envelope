// src/app.js
import express from 'express';
import dotenv from 'dotenv';
import chatRoutes from './routes/chatRoutes.js'; // Will create this later

dotenv.config();

const app = express();

// Middleware
app.use(express.json());

// Routes
app.use('/api/chat', chatRoutes);

// Health check / root route
app.get('/', (req, res) => {
  res.status(200).send('WebSockets API is running');
});

export default app;
