const mongoose = require('mongoose');

const routesModel = require("@/models/routes")
const userRouteModel = require('@/models/userRoutes')

const getRouteById = async (routeId) => {
    const route = await routesModel.findOne({ _id: routeId });
    return route;
};

const getRouteAssignedUser = async (userId) => {
    const listRoutes = await userRouteModel.find({
        userId: userId,
    }).populate('routeId');

    return listRoutes;
}

module.exports = {
    getRouteById,
    getRouteAssignedUser,
}