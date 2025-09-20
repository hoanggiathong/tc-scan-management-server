// config/db.js
const mongoose = require('mongoose');
mongoose.set('debug', true);
const logger = require('@/logger');

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI, {});
        logger.info('MongoDB đã kết nối');
    } catch (err) {
        logger.error('Lỗi kết nối MongoDB:', err.message);
        process.exit(1);
    }
};

module.exports = connectDB;
