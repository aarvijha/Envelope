import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import otpStore from './otpStore.js';

dotenv.config();

export const sendOtp = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ error: 'Email is required.' });
        }

        if (otpStore.has(email)) {
            otpStore.delete(email);
        }

        const otp = Math.floor(100000 + Math.random() * 900000);
        const expiresAt = Date.now() + 5 * 60 * 1000;

        otpStore.set(email, { otp, expiresAt });

        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.MAIL,
                pass: process.env.MAIL_PASS,
            },
        });

        await transporter.sendMail({
            from: process.env.MAIL,
            to: email,
            subject: 'Your OTP Code',
            text: `Your OTP code is ${otp}. It will expire in 5 minutes.`,
        });

        res.status(200).json({ error: null, message: 'OTP sent successfully. Previous OTP invalidated.' });
    } catch (error) {
        res.status(500).json({ error: 'Error sending OTP.', details: error.message });
    }
};
