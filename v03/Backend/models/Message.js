import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String },
    file: { type: Buffer },
    fileType: { type: String },
    seenBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    private: { type: Boolean, default: false },
    expires: { type: Date }
}, { timestamps: true });

export default messageSchema;
