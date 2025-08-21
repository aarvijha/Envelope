import sharp from 'sharp';
import path from 'path';

export const processMessageFile = async (file) => {
    try {
        if (!file) {
            throw new Error("No file uploaded");
        }

        const allowedExtensions = /jpeg|jpg|png|gif|pdf|mp4|mp3/;
        const extname = allowedExtensions.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedExtensions.test(file.mimetype);

        if (!extname || !mimetype) {
            throw new Error("Invalid file type. Allowed: JPEG, PNG, GIF, PDF, MP4, MP3");
        }

        let processedFile = file.buffer;

        if (file.mimetype.startsWith('image/')) {
            processedFile = await sharp(file.buffer)
                .toFormat(file.mimetype === 'image/png' ? 'png' : 'jpeg', { quality: 80 })
                .toBuffer();
        }

        return { processedFile, fileType: file.mimetype };
    } catch (error) {
        throw new Error(error.message);
    }
};
