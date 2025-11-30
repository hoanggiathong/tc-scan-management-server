const mongoose = require('mongoose');
const deliveriesModel = require('@/models/delivery');

const getTodayDeliveriesByRoute = async (routeId) => {
    // const startOfDay = new Date();
    // startOfDay.setHours(0, 0, 0, 0);
    //
    // const endOfDay = new Date();
    // endOfDay.setHours(23, 59, 59, 999);

    return deliveriesModel.find({
        // createdAt: {$gte: startOfDay, $lte: endOfDay},
        fromRoute: new mongoose.Types.ObjectId(routeId)
    });
};

const getTodayUnloadDeliveriesByRoute = async (routeId) => {
    // const startOfDay = new Date();
    // startOfDay.setHours(0, 0, 0, 0);
    //
    // const endOfDay = new Date();
    // endOfDay.setHours(23, 59, 59, 999);

    return deliveriesModel.find({
        // createdAt: {$gte: startOfDay, $lte: endOfDay},
        toRoute: new mongoose.Types.ObjectId(routeId)
    });
};

const getDeliveriesByBarcode = async (barcode) => {
    return deliveriesModel.findOne({ subCode: barcode })
}

module.exports = {
    getTodayDeliveriesByRoute,
    getTodayUnloadDeliveriesByRoute,
    getDeliveriesByBarcode
};
