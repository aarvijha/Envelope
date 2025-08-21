import Chat from '../models/Chat.js';
import User from '../models/User.js';
import { processMessageFile } from '../utils/messageFileUpload.js';

export const sendMessage = async (req, res) => {
    try {
        console.log('req.body:', req.body);
        console.log('req.file:', req.file);
        const { username, content } = req.body;
        const sender = req.user;
        let fileData = null;

        if (!content?.trim() && !req.file) {
            return res.status(400).json({ error: 'Message must have content or a file.' });
        }

        if (req.file) {
            fileData = await processMessageFile(req.file);
        }

        const recipient = await User.findOne({ username });
        if (!recipient) return res.status(404).json({ error: 'Recipient not found' });

        let chat = await Chat.findOne({ participants: { $all: [sender._id, recipient._id] } });

        if (!chat) {
            chat = new Chat({
                participants: [sender._id, recipient._id],
                createdBy: sender._id,
                messages: []
            });
        }

        const message = {
            sender: sender._id,
            content: content || '',
            file: fileData ? fileData.processedFile : undefined,
            fileType: fileData ? fileData.fileType : undefined,
        };

        chat.messages.push(message);
        await chat.save();
        res.status(201).json({ message: 'Message sent successfully', chat });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error.', details: error.message });
    }
};

export const getMessages = async (req, res) => {
    try {
        const { chatId } = req.params;
        const userId = req.user._id;

        const chat = await Chat.findOne({ _id: chatId, participants: userId }).populate('messages.sender', 'username');

        if (!chat) {
            return res.status(404).json({ error: 'Chat not found or unauthorized' });
        }

        res.status(200).json({ messages: chat.messages });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
};

export const editMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { content } = req.body;
        const userId = req.user._id;

        if (!content.trim()) {
            return res.status(400).json({ error: 'Message content cannot be empty' });
        }

        const chat = await Chat.findOneAndUpdate(
            { 'messages._id': messageId, 'messages.sender': userId },
            { $set: { 'messages.$.content': content } },
            { new: true }
        );

        if (!chat) {
            return res.status(404).json({ error: 'Message not found or unauthorized' });
        }

        res.status(200).json({ message: 'Message updated successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
};

export const deleteMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user._id;

        const chat = await Chat.findOneAndUpdate(
            { 'messages._id': messageId, 'messages.sender': userId },
            { $pull: { messages: { _id: messageId } } },
            { new: true }
        );

        if (!chat) {
            return res.status(404).json({ error: 'Message not found or unauthorized' });
        }

        res.status(200).json({ message: 'Message deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
};

export const deleteChat = async (req, res) => {
    try {
        const { chatId } = req.params;
        const userId = req.user._id;

        const chat = await Chat.findOne({ _id: chatId });

        if (!chat) {
            return res.status(404).json({ error: 'Chat not found' });
        }

        if (!chat.participants.includes(userId)) {
            return res.status(403).json({ error: 'Unauthorized to delete this chat' });
        }

        await Chat.deleteOne({ _id: chatId });

        res.status(200).json({ message: 'Chat deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
};

export const markSeen = async (req, res) => {
    try {
        const { chatId } = req.params;
        const userId = req.user._id;

        const chat = await Chat.findOneAndUpdate(
            { _id: chatId, 'messages.seenBy': { $ne: userId } },
            { $addToSet: { 'messages.$[].seenBy': userId } },
            { new: true }
        );

        if (!chat) {
            return res.status404().json({ error: 'Chat not found or messages already seen' });
        }

        res.status(200).json({ message: 'Messages marked as seen' });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
};

export const getUserChats = async (req, res) => {
    try {
        const userId = req.user._id;

        const chats = await Chat.find({ participants: userId })
            .populate('participants', 'username')
            .select('-messages');

        res.status(200).json({ chats });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
};
