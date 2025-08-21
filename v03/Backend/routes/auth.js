import express from 'express';
import { sendOtp } from '../middlewares/sendOtp.js';
import { verifyOtp } from '../middlewares/verifyOtp.js';
import { isCurrentUser } from '../middlewares/isCurrentUser.js';
import { registerUser, resetPassword, loginUser, logoutUser, deleteUser } from '../controllers/auth.js';

const router = express.Router();

router.post('/send-otp', sendOtp);
router.post('/register', verifyOtp, registerUser);
router.post('/reset-password', verifyOtp, resetPassword);
router.post('/login', loginUser);
router.post('/logout', isCurrentUser, logoutUser);
router.delete('/delete', isCurrentUser, deleteUser);


export default router;