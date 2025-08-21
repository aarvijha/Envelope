import dotenv from 'dotenv';
dotenv.config();

export default {
    port: process.env.PORT,
    mongoURI: process.env.MONGO,
    mail: process.env.MAIL,
    mailPass: process.env.MAIL_PASS,
    adminPass: process.env.ADMIN_PASS,
};