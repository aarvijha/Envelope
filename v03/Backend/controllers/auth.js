import User from '../models/User.js';
import bcrypt from 'bcrypt';
import validator from 'validator';
import { v4 as uuidv4 } from 'uuid';

export const registerUser = async (req, res) => {
    try {
        const { username, email, password, firstName, lastName, bio } = req.body;

        if (!username || !email || !password || !firstName) {
            return res.status(400).json({ error: 'Missing required fields.' });
        }

        if (!validator.isEmail(email)) {
            return res.status(400).json({ error: 'Invalid email format.' });
        }

        const existingUser = await User.findOne({ $or: [{ username }, { email }] });
        if (existingUser) {
            return res.status(409).json({ error: 'Username or email already exists.' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new User({
            username,
            email,
            password: hashedPassword,
            firstName,
            lastName,
            bio,
            connections: [],
            connectionRequests: [],
            blockedUsers: [],
            chats: [],
        });

        await newUser.save();

        res.status(201).json({ error: null, userId: newUser._id });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error.', details: error.message });
    }
};

export const resetPassword = async (req, res) => {
    try {
        const { identifier, newPassword } = req.body;

        if (!identifier || !newPassword) {
            return res.status(400).json({ error: 'Username/email and new password are required.' });
        }

        const user = await User.findOne({ $or: [{ email: identifier }, { username: identifier }] });

        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        await User.findByIdAndUpdate(user._id, { password: hashedPassword });

        res.status(200).json({ error: null, message: 'Password reset successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Error resetting password.', details: error.message });
    }
};

export const loginUser = async (req, res) => {
    try {
        const { identifier, password } = req.body;

        if (!identifier || !password) {
            return res.status(400).json({ error: 'Username/email and password are required.' });
        }

        const user = await User.findOne({ $or: [{ email: identifier }, { username: identifier }] });
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        const sessionId = uuidv4();
        await User.findByIdAndUpdate(user._id, { sessionToken: sessionId });

        res.cookie('sessionId', sessionId, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'Strict',
            maxAge: 60 * 60 * 1000
        });

        res.status(200).json({ error: null, message: 'Login successful.' });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error.', details: error.message });
    }
};

export const logoutUser = async (req, res) => {
    try {
        const sessionId = req.cookies.sessionId;
        if (!sessionId) {
            return res.status(400).json({ error: 'No active session found.' });
        }

        const user = await User.findOneAndUpdate(
            { sessionToken: sessionId },
            { sessionToken: null }
        );

        if (!user) {
            return res.status(400).json({ error: 'Invalid session.' });
        }

        res.clearCookie('sessionId');
        res.status(200).json({ error: null, message: 'Logout successful.' });
    } catch (error) {
        res.status(500).json({ error: 'Error logging out.', details: error.message });
    }
};

export const deleteUser = async (req, res) => {
    try {
        const { password } = req.body;

        if (!password) {
            return res.status(400).json({ error: 'Password is required to delete your account.' });
        }

        const user = req.user;

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Incorrect password.' });
        }

        await User.findByIdAndDelete(user._id);

        await User.updateMany(
            {
                $or: [
                    { connections: user._id },
                    { connectionRequests: user._id },
                    { blockedUsers: user._id }
                ]
            },
            {
                $pull: {
                    connections: user._id,
                    connectionRequests: user._id,
                    blockedUsers: user._id
                }
            }
        );

        res.clearCookie('sessionId');

        res.status(200).json({ error: null, message: 'Account deleted successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Error deleting account.', details: error.message });
    }
};
