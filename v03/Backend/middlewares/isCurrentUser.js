import User from '../models/User.js';

export const isCurrentUser = async (req, res, next) => {
    try {
        const sessionId = req.cookies.sessionId;
        if (!sessionId) {
            return res.status(401).json({ error: 'Unauthorized. No session found.' });
        }

        const user = await User.findOne({ sessionToken: sessionId });
        if (!user) {
            return res.status(401).json({ error: 'Unauthorized. Invalid session.' });
        }

        req.user = user;
        next();
    } catch (error) {
        res.status(500).json({ error: 'Internal server error.', details: error.message });
    }
};