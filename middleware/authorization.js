const jwt = require('jsonwebtoken');
const Users = require("../models/users");

async function authorizeToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader?.split(' ')[1]; // Expect "Bearer <token>"

    if (!token) {
        return res.status(401).json({ message: 'Access token missing.' });
    }

    try {
        const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

        const user = await Users.findOne({ username: decoded.username });
        if (!user) {
            return res.status(401).json({ message: 'Access token missing.' });
        }

        req.user = {
            ...decoded,
            userId: user._id,
            selectedRouteId: user.selectedRouteId,
        };
        next();
    } catch (err) {
        return res.status(401).json({ message: 'Invalid or expired token.' });
    }
}

module.exports = authorizeToken;