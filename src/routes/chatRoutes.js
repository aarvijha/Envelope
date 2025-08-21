// routes/chatRoutes.js
import { Router } from 'express';

const router = Router();

// Simple test route
router.get('/', (req, res) => {
  res.json({ message: 'Chat API placeholder' });
});

export default router;
