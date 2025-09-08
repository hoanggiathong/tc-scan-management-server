var mongoose = require('mongoose');
var bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['user', 'admin'], // bạn có thể thêm các role khác nếu cần
        default: 'user'
    },
    selectedRouteId: {
        type: String,
    },
}, {
    timestamps: true // tự động tạo createdAt và updatedAt
});

// Compare password method
userSchema.methods.comparePassword = function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('users', userSchema);