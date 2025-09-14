const mongoose = require('mongoose');

const routesModel = require("../models/routes")

const getRouteById = async (routeId) => {
    const route = await routesModel.findOne({ _id: routeId });
    return route;
};

module.exports = {
    getRouteById,
}