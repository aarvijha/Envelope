import mongoose from 'mongoose';
import messageSchema from './Message.js';

const chatSchema = new mongoose.Schema({
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    messages: [messageSchema],
    chatDeleteAt: { type: Date }
}, {
    timestamps: true,
    versionKey: false,
});

chatSchema.index({ participants: 1 });

const Chat = mongoose.model('Chat', chatSchema);

export default Chat;
