import otpStore from './otpStore.js';

export const verifyOtp = (req, res, next) => {
    const { email, otp } = req.body;

    if (!email || !otp) {
        return res.status(400).json({ error: 'Email and OTP are required.' });
    }

    const storedOtpData = otpStore.get(email);
    if (!storedOtpData) {
        return res.status(400).json({ error: 'OTP not found. Please request a new OTP.' });
    }

    const { otp: storedOtp, expiresAt } = storedOtpData;

    if (Date.now() > expiresAt) {
        otpStore.delete(email);
        return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    if (storedOtp != otp) {
        return res.status(400).json({ error: 'Invalid OTP.' });
    }

    otpStore.delete(email);
    next();
};
