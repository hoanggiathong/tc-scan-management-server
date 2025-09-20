const express = require('express');
const router = express.Router();
const authorizationMiddleware = require('@/middleware/authorization');
const logger = require('@/logger')

const routeService = require('@/services/route')

router.get('/', authorizationMiddleware, async function(req, res, next) {
    try {
        const listRoutes = await routeService.getRouteAssignedUser(req.user.userId);
        return res.status(200).json(listRoutes);
    } catch (error) {
        logger.error(error);
        return res.status(500).json({
            message: error.message,
        })
    }
})

module.exports = router;