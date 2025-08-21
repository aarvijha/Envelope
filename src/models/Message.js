import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
    chat: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat', required: true }, // Which chat this belongs to
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    
    type: { 
        type: String, 
        enum: ['text', 'image', 'video', 'file', 'system'], 
        default: 'text' 
    },
    
    content: { type: String }, // For text messages
    fileUrl: { type: String }, // For media/files stored in cloud
    fileName: { type: String }, // Optional original name
    fileSize: { type: Number }, // In bytes
    fileType: { type: String }, // MIME type
    
    seenBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // read receipts
    deliveredTo: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // delivery receipts

    replyTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' }, // message threading

    private: { type: Boolean, default: false }, // e.g., disappearing message
    expiresAt: { type: Date }, // scheduled deletion
    edited: { type: Boolean, default: false }, // if message was edited
}, 
{ timestamps: true });

export default mongoose.model('Message', messageSchema);
