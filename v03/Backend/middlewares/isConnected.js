import User from '../models/User.js';

export const isConnected = async (req, res, next) => {
    try {
        const { username } = req.body;
        const currentUser = req.user;

        if (!username) {
            return res.status(400).json({ error: 'Username is required.' });
        }

        const recipient = await User.findOne({ username });
        if (!recipient) {
            return res.status(404).json({ error: 'User not found.' });
        }

        if (!currentUser.connections.includes(recipient._id)) {
            return res.status(403).json({ error: 'You are not connected with this user.' });
        }

        next();
    } catch (error) {
        res.status(500).json({ error: 'Internal server error.', details: error.message });
    }
};
