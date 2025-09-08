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
    res.status(200).json(driversData)
})

router.get('/vehicles', authorizeToken, (req, res) => {
    res.status(200).json(vehiclesData)
})

module.exports = router;