import express from 'express';
import {
    sendMessage,
    getMessages,
    editMessage,
    deleteMessage,
    deleteChat,
    markSeen,
    getUserChats
} from '../controllers/chat.js';
import { isCurrentUser } from '../middlewares/isCurrentUser.js';
import { isConnected } from '../middlewares/isConnected.js';
import upload from '../utils/upload.js';

const router = express.Router();

router.post('/send-message', [isCurrentUser, isConnected, upload.single('file')], sendMessage);
router.get('/get-messages/:chatId', isCurrentUser, getMessages);
router.put('/edit-message/:messageId', isCurrentUser, editMessage);
router.delete('/delete-message/:messageId', isCurrentUser, deleteMessage);
router.delete('/delete-chat/:chatId', isCurrentUser, deleteChat);
router.post('/mark-seen/:chatId', isCurrentUser, markSeen);
router.get('/get-user-chats', isCurrentUser, getUserChats);

export default router;
