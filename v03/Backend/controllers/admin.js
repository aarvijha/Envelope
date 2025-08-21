import User from '../models/User.js';
import config from "../config/config.js";
import mongoose from 'mongoose';

const verifyAdminPassword = (providedPassword) => {
    console.log(config.adminPass);
    return providedPassword === process.env.ADMIN_PASS;
};

export const getAllUser = async (req, res) => {
    try {
        const { adminPassword } = req.body;

        if (!verifyAdminPassword(adminPassword)) {
            return res.status(403).json({ error: 'Unauthorized. Invalid admin password.' });
        }

        const users = await User.find({}, '-password'); // Excluding passwords for security
        res.status(200).json({ users });
    } catch (error) {
        res.status(500).json({ error: 'Error fetching users.', details: error.message });
    }
};

export const deleteAllUser = async (req, res) => {
    try {
        const { adminPassword } = req.body;

        if (!verifyAdminPassword(adminPassword)) {
            return res.status(403).json({ error: 'Unauthorized. Invalid admin password.' });
        }

        await User.deleteMany({});
        res.status(200).json({ message: 'All users have been deleted successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Error deleting users.', details: error.message });
    }
};

export const deleteUser = async (req, res) => {
    try {
        const { adminPassword, identifier } = req.body;

        if (!verifyAdminPassword(adminPassword)) {
            return res.status(403).json({ error: 'Unauthorized. Invalid admin password.' });
        }

        if (!identifier) {
            return res.status(400).json({ error: 'User identifier is required.' });
        }

        let query = { $or: [{ email: identifier }, { username: identifier }] };

        if (mongoose.Types.ObjectId.isValid(identifier)) {
            query.$or.push({ _id: new mongoose.Types.ObjectId(identifier) });
        }

        const deletedUser = await User.findOneAndDelete(query);

        if (!deletedUser) {
            return res.status(404).json({ error: 'User not found.' });
        }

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

        res.status(200).json({ message: `User ${identifier} has been deleted successfully.` });
    } catch (error) {
        res.status(500).json({ error: 'Error deleting user.', details: error.message });
    }
};