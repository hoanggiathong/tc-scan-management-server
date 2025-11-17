const express = require("express");
const router = express.Router();

const authorizeToken = require('@/middleware/authorization');

const authRouter = require('./auth');
const userRouter = require('./user');
const tripRouter = require('./trip');
const routeRouter = require('./route');
const auditRouter = require('./audit');
const ttsRouter = require('./tts');

const driversData = require("@/data/driver.json");
const vehiclesData = require("@/data/vehicle.json");


router.use('/auth', authRouter);
router.use('/user', userRouter);
router.use('/trip', tripRouter);
router.use('/route', routeRouter);
router.use('/audit', auditRouter);
router.use('/tts', ttsRouter);

router.get('/drivers', authorizeToken, (req, res) => {
    if (process.env.ENVIRONMENT !== 'production') {
        return res.status(200).json(driversData)
    }
    // TODO: implement call API partner
    return res.status(200).json(driversData)
})

router.get('/vehicles', authorizeToken, (req, res) => {
    if (process.env.ENVIRONMENT !== 'production') {
        return res.status(200).json(vehiclesData)
    }
    // TODO: implement call API partner
    return res.status(200).json(vehiclesData)
})

module.exports = router;