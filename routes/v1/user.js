var express = require('express');
var router = express.Router();
var authorizationMiddleware = require('../../middleware/authorization');

const routes = require('../../models/routes')

router.get('/profile', authorizationMiddleware, async function(req, res, next) {
    const userId = req.user.userId
    const selectedRouteId = req.user.selectedRouteId
    // Find route
    const route = await routes.findOne({ _id: selectedRouteId });
    if (!route) {
        return res.status(401).json({})
    }

    return res.status(200).json({
        name: req.user.username,
        role: req.user.role,
        route: {
            id:   route._id,
            name: route.name,
            code: route.code,
        }
    })


})

module.exports = router;