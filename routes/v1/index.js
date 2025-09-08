const express = require("express");
var router = express.Router();

var authorizeToken = require('../../middleware/authorization');

var authRouter = require('./auth');
var userRouter = require('./user');

var driversData = require("../../data/driver.json");
var vehiclesData = require("../../data/vehicle.json");


router.use('/auth', authRouter);
router.use('/user', userRouter);

router.get('/drivers', authorizeToken, (req, res) => {
    if (process.env.ENVIRONMENT !== 'production') {
        return res.status(200).json(driversData)
    }
    // TODO: implement call API partner
    return res.status(200).json('')
})

router.get('/vehicles', authorizeToken, (req, res) => {
    if (process.env.ENVIRONMENT !== 'production') {
        return res.status(200).json(driversData)
    }
    // TODO: implement call API partner
    return res.status(200).json(vehiclesData)
})

module.exports = router;