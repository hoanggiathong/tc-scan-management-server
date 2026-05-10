const mongoose = require('mongoose');

const routesModel = require("@/models/routes")
const userRouteModel = require('@/models/userRoutes')

const getRouteById = async (routeId) => {
    return await routesModel.findOne({_id: routeId});
};

const getRouteByCode = async (code) => {
    return await routesModel.findOne({ code });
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
    getRouteByCode,
}