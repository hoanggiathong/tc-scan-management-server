
const jwt = require("jsonwebtoken");

function generateAccessToken(user) {
    return jwt.sign(
        { username: user.username, role: user.role },
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: process.env.ACCESS_TOKEN_EXPIRE } // access token hết hạn sau 15 phút
    );
}

function generateRefreshToken(user) {
    return jwt.sign(
        { username: user.username, role: user.role },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRE } // refresh token có thể dùng lại trong 30 ngày
    );
}

function verifyRefreshToken(refreshToken) {
    return jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
}

module.exports = {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken,
}