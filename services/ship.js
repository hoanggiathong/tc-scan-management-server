const mongoose = require('mongoose');
const deliveriesModel = require('../models/Delivery');

const getTodayDeliveriesByRoute = async (routeId) => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    return deliveriesModel.find({
        createdAt: {$gte: startOfDay, $lte: endOfDay},
        fromRoute: new mongoose.Types.ObjectId(routeId)
    });
};

module.exports = { getTodayDeliveriesByRoute };
