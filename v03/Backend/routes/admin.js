import express from 'express';
import { getAllUser, deleteAllUser, deleteUser } from '../controllers/admin.js';

const router = express.Router();

router.post('/view-all', getAllUser);
router.delete('/delete-all', deleteAllUser);
router.delete('/deleteuser', deleteUser);

export default router;
