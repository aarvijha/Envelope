import User from '../models/User.js';
import sharp from 'sharp';
import path from 'path';

export const currentUserProfile = async (req, res) => {
    try {
        const user = req.user;

        const userProfile = {
            username: user.username,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            bio: user.bio,
            // profilePicture: user.profilePicture ? true : false,
            profilePicture: user.profilePicture ? `data:image/jpeg;base64,${user.profilePicture.toString('base64')}` : null,
            connections: user.connections,
            connectionRequests: user.connectionRequests,
            blockedUsers: user.blockedUsers,
            chats: user.chats
        };

        res.status(200).json(userProfile);
    } catch (error) {
        res.status(500).json({ error: "Error retrieving profile information" });
    }
};

export const searchUser = async (req, res) => {
    try {
        const { query } = req.query;
        const currentUser = req.user;

        if (!query) {
            return res.status(400).json({ error: 'Query parameter is required.' });
        }

        const blockedUsers = [
            ...currentUser.blockedUsers,
            ...(await User.find({ blockedUsers: currentUser._id }, '_id')).map(user => user._id)
        ];

        let users = await User.find({
            _id: { $nin: blockedUsers },
            $or: [
                { username: new RegExp(`^${query}`, 'i') }, // Exact username first
                { firstName: new RegExp(query, 'i') },
                { lastName: new RegExp(query, 'i') },
                { firstName: new RegExp(`^${query.split(" ")[0]}`, 'i'), lastName: new RegExp(`^${query.split(" ")[1] || ''}`, 'i') } // First + Last name
            ]
        })
            .select('firstName lastName username bio profilePicture')
            .limit(15);

        if (users.length === 0) {
            users = await User.find({
                _id: { $nin: blockedUsers },
                bio: new RegExp(query, 'i')
            })
                .select('firstName lastName username bio profilePicture')
                .limit(15);
        }

        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ error: 'Error searching users.', details: error.message });
    }
};

export const uploadProfilePicture = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "No file uploaded" });
        }

        const allowedExtensions = /jpeg|jpg|png|gif/;
        const extname = allowedExtensions.test(path.extname(req.file.originalname).toLowerCase());
        const mimetype = allowedExtensions.test(req.file.mimetype);

        if (!extname || !mimetype) {
            return res.status(400).json({ error: "Only image files (JPEG, PNG, GIF) are allowed!" });
        }

        const profilePicture = await sharp(req.file.buffer)
            .resize(512, 512, { fit: 'cover' }) // Maintain aspect ratio
            .toFormat(req.file.mimetype === 'image/png' ? 'png' : 'jpeg', { quality: 70 })
            .toBuffer();

        req.user.profilePicture = profilePicture;
        await req.user.save();

        res.status(200).json({ message: "Profile picture updated successfully" });
    } catch (err) {
        console.error("Error updating profile picture:", err);
        res.status(500).json({ error: "Error updating profile picture" });
    }
};

export const getProfilePicture = async (req, res) => {
    try {
        const { username } = req.params;
        const currentUser = req.user;

        const targetUser = await User.findOne({ username }).select('profilePicture blockedUsers');
        if (!targetUser) {
            return res.status(404).json({ error: "User not found" });
        }

        if (targetUser.blockedUsers.includes(currentUser._id)) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        if (!targetUser.profilePicture) {
            return res.status(404).json({ error: "No profile picture available" });
        }

        res.setHeader('Content-Type', 'image/jpeg');
        res.send(targetUser.profilePicture);

    } catch (error) {
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteProfilePicture = async (req, res) => {
    try {
        req.user.profilePicture = undefined;
        await req.user.save();
        res.status(200).json({ message: "Profile picture deleted successfully" });
    } catch (error) {
        res.status(500).json({ error: "Error deleting profile picture" });
    }
};

export const sendConnectionRequest = async (req, res) => {
    try {
        const { username } = req.body;
        const currentUser = req.user;

        if (!username) return res.status(400).json({ error: 'Username is required.' });
        if (currentUser.username === username) return res.status(400).json({ error: 'Cannot send request to yourself.' });

        const recipient = await User.findOne({ username });
        if (!recipient) return res.status(404).json({ error: 'User not found.' });

        if (currentUser.connections.includes(recipient._id)) {
            return res.status(400).json({ error: 'Already connected.' });
        }
        if (recipient.connectionRequests.includes(currentUser._id)) {
            return res.status(400).json({ error: 'Request already sent.' });
        }

        if (currentUser.blockedUsers.includes(recipient._id) || recipient.blockedUsers.includes(currentUser._id)) {
            return res.status(403).json({ error: "Can't be done." });
        }

        recipient.connectionRequests.push(currentUser._id);
        await recipient.save();

        res.status(200).json({ message: 'Connection request sent successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Error sending request.', details: error.message });
    }
};

export const acceptConnectionRequest = async (req, res) => {
    try {
        const { username } = req.body;
        const currentUser = req.user;

        if (!username) return res.status(400).json({ error: 'Username is required.' });
        if (currentUser.username === username) return res.status(400).json({ error: 'Cannot accept request from yourself.' });

        const sender = await User.findOne({ username });
        if (!sender) return res.status(404).json({ error: 'User not found.' });

        if (!currentUser.connectionRequests.includes(sender._id)) {
            return res.status(400).json({ error: 'No pending request from this user.' });
        }

        if (currentUser.blockedUsers.includes(sender._id) || sender.blockedUsers.includes(currentUser._id)) {
            return res.status(403).json({ error: "Can't be done." });
        }

        currentUser.connectionRequests = currentUser.connectionRequests.filter(id => !id.equals(sender._id));
        currentUser.connections.push(sender._id);
        sender.connections.push(currentUser._id);

        await currentUser.save();
        await sender.save();

        res.status(200).json({ message: 'Connection request accepted.' });
    } catch (error) {
        res.status(500).json({ error: 'Error accepting request.', details: error.message });
    }
};

export const viewConnectionRequests = async (req, res) => {
    try {
        const currentUser = req.user;
        const requests = await User.find({ _id: { $in: currentUser.connectionRequests } })
            .select('firstName lastName username profilePicture');

        res.status(200).json(requests);
    } catch (error) {
        res.status(500).json({ error: 'Error retrieving requests.', details: error.message });
    }
};

export const unsendConnectionRequest = async (req, res) => {
    try {
        const { username } = req.body;
        const currentUser = req.user;

        if (!username) return res.status(400).json({ error: 'Username is required.' });
        if (currentUser.username === username) return res.status(400).json({ error: 'Cannot unsend request to yourself.' });

        const recipient = await User.findOne({ username });
        if (!recipient) return res.status(404).json({ error: 'User not found.' });

        if (!recipient.connectionRequests.includes(currentUser._id)) {
            return res.status(400).json({ error: 'No request to unsend.' });
        }

        if (currentUser.connections.includes(recipient._id)) {
            return res.status(400).json({ error: 'Request cannot be unsent.' });
        }

        recipient.connectionRequests = recipient.connectionRequests.filter(id => !id.equals(currentUser._id));
        await recipient.save();

        res.status(200).json({ message: 'Connection request unsent successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Error unsending request.', details: error.message });
    }
};

export const deleteConnectionRequest = async (req, res) => {
    try {
        const { username } = req.body;
        const currentUser = req.user;

        if (!username) return res.status(400).json({ error: 'Username is required.' });
        if (currentUser.username === username) return res.status(400).json({ error: 'Cannot delete request from yourself.' });

        const sender = await User.findOne({ username });
        if (!sender) return res.status(404).json({ error: 'User not found.' });

        if (!currentUser.connectionRequests.includes(sender._id)) {
            return res.status(400).json({ error: 'No request to delete.' });
        }

        currentUser.connectionRequests = currentUser.connectionRequests.filter(id => !id.equals(sender._id));
        await currentUser.save();

        res.status(200).json({ message: 'Connection request deleted.' });
    } catch (error) {
        res.status(500).json({ error: 'Error deleting request.', details: error.message });
    }
};

export const removeConnection = async (req, res) => {
    try {
        const { username } = req.body;
        const currentUser = req.user;

        if (!username) return res.status(400).json({ error: 'Username is required.' });
        if (currentUser.username === username) return res.status(400).json({ error: 'Cannot remove connection with yourself.' });

        const recipient = await User.findOne({ username });
        if (!recipient) return res.status(404).json({ error: 'User not found.' });

        if (!currentUser.connections.includes(recipient._id)) {
            return res.status(400).json({ error: 'No connection exists.' });
        }

        currentUser.connections = currentUser.connections.filter(id => !id.equals(recipient._id));
        recipient.connections = recipient.connections.filter(id => !id.equals(currentUser._id));

        await currentUser.save();
        await recipient.save();

        res.status(200).json({ message: 'Connection removed successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Error removing connection.', details: error.message });
    }
};

export const blockUser = async (req, res) => {
    try {
        const { username } = req.body;
        const currentUser = req.user;

        if (!username) return res.status(400).json({ error: 'Username is required.' });
        if (currentUser.username === username) return res.status(400).json({ error: 'Cannot block yourself.' });

        const userToBlock = await User.findOne({ username });
        if (!userToBlock) return res.status(404).json({ error: 'User not found.' });

        if (currentUser.blockedUsers.includes(userToBlock._id)) {
            return res.status(400).json({ error: 'User is already blocked.' });
        }

        currentUser.connections = currentUser.connections.filter(id => !id.equals(userToBlock._id));
        userToBlock.connections = userToBlock.connections.filter(id => !id.equals(currentUser._id));

        currentUser.connectionRequests = currentUser.connectionRequests.filter(id => !id.equals(userToBlock._id));
        userToBlock.connectionRequests = userToBlock.connectionRequests.filter(id => !id.equals(currentUser._id));

        currentUser.blockedUsers.push(userToBlock._id);

        await currentUser.save();
        await userToBlock.save();

        res.status(200).json({ message: 'User blocked successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Error blocking user.', details: error.message });
    }
};

export const unblockUser = async (req, res) => {
    try {
        const { username } = req.body;
        const currentUser = req.user;

        if (!username) return res.status(400).json({ error: 'Username is required.' });
        if (currentUser.username === username) return res.status(400).json({ error: 'Cannot unblock yourself.' });

        const userToUnblock = await User.findOne({ username });
        if (!userToUnblock) return res.status(404).json({ error: 'User not found.' });

        if (!currentUser.blockedUsers.includes(userToUnblock._id)) {
            return res.status(400).json({ error: 'User is not blocked.' });
        }

        currentUser.blockedUsers = currentUser.blockedUsers.filter(id => !id.equals(userToUnblock._id));

        await currentUser.save();

        res.status(200).json({ message: 'User unblocked successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Error unblocking user.', details: error.message });
    }
};

export const viewBlocklist = async (req, res) => {
    try {
        const currentUser = req.user;

        const blockedUsers = await User.find({ _id: { $in: currentUser.blockedUsers } })
            .select('firstName lastName username profilePicture');

        res.status(200).json(blockedUsers);
    } catch (error) {
        res.status(500).json({ error: 'Error retrieving blocked users.', details: error.message });
    }
};

export const viewConnections = async (req, res) => {
    try {
        const currentUser = req.user;

        const connections = await User.find({ _id: { $in: currentUser.connections } })
            .select('firstName lastName username bio profilePicture');

        res.status(200).json(connections);
    } catch (error) {
        res.status(500).json({ error: 'Error retrieving connections.', details: error.message });
    }
};