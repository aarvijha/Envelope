import express from 'express';
import {
    currentUserProfile, searchUser,
    uploadProfilePicture,
    getProfilePicture,
    deleteProfilePicture,
    sendConnectionRequest,
    acceptConnectionRequest,
    viewConnectionRequests,
    unsendConnectionRequest,
    deleteConnectionRequest,
    removeConnection, blockUser,
    unblockUser, viewBlocklist,
    viewConnections
} from '../controllers/user.js';
import { isCurrentUser } from '../middlewares/isCurrentUser.js';
import upload from '../utils/upload.js';

const router = express.Router();

router.get('/', isCurrentUser, currentUserProfile);
router.get('/search', isCurrentUser, searchUser);
router.post('/uploadProfilePicture', [isCurrentUser, upload.single('profilePicture')], uploadProfilePicture);
router.get('/profilePicture/:username', isCurrentUser, getProfilePicture);
router.delete('/deleteProfilePicture', isCurrentUser, deleteProfilePicture);
router.post('/sendRequest', isCurrentUser, sendConnectionRequest);
router.post('/acceptRequest', isCurrentUser, acceptConnectionRequest);
router.get('/viewRequests', isCurrentUser, viewConnectionRequests);
router.post('/unsendRequest', isCurrentUser, unsendConnectionRequest);
router.post('/deleteRequest', isCurrentUser, deleteConnectionRequest);
router.post('/removeConnection', isCurrentUser, removeConnection);
router.post('/block', isCurrentUser, blockUser);
router.post('/unblock', isCurrentUser, unblockUser);
router.get('/blockedUsers', isCurrentUser, viewBlocklist);
router.get('/connections', isCurrentUser, viewConnections);

export default router;
