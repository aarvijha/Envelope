import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema({
    participants: [
        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
    ],

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    isGroup: { type: Boolean, default: false },
    name: { type: String }, // For group chats
    description: { type: String, maxlength: 500 },
    groupImage: { type: String }, // URL for group image

    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' }, // quick access to latest message
    unreadCounts: { type: Map, of: Number, default: {} }, // key: userId, value: unread count

    pinned: { type: Map, of: Boolean, default: {} }, // key: userId, pinned chat
    mutedUntil: { type: Map, of: Date, default: {} }, // key: userId, mute expiration

    chatDeletedAt: { type: Map, of: Date, default: {} }, // per-user chat deletion time

}, {
    timestamps: true,
    versionKey: false
});

// Index for faster participant-based queries
chatSchema.index({ participants: 1 });

export default mongoose.model('Chat', chatSchema);
