const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    }
}, {
    timestamps: true // tự động tạo createdAt và updatedAt
});

module.exports = mongoose.model('routes', routeSchema);