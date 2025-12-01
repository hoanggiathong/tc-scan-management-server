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

const eupClient = require('@/external/eup')

const { mcGet, mcSet, mcDelete } = require('@/cache')

const { formatLicense } = require('@/utils/license')

const logger = require('@/logger');

const keyDataCache = "eup_data_vehicle"

router.use('/auth', authRouter);
router.use('/user', userRouter);
router.use('/trip', tripRouter);
router.use('/route', routeRouter);
router.use('/audit', auditRouter);
router.use('/tts', ttsRouter);

router.get('/drivers', authorizeToken, async (req, res) => {
    if (process.env.ENVIRONMENT !== 'production') {
        return res.status(200).json(driversData)
    }

    return res.status(200).json(driversData)
})

router.get('/vehicles', authorizeToken, async (req, res) => {
    if (false) {
        return res.status(200).json(vehiclesData)
    }

    try {
        const data = await mcGet(keyDataCache)
        if (data) {
            return res.status(200).json(JSON.parse(data))
        }
    } catch (error) {
        logger.error(error)
    }


    try {

        const newData = await eupClient.getRealtime()

        const vehicleList = newData.result.map(item => {
            return {
                id: item.VehicleId,
                license_plate: formatLicense(item.VehicleNo),
            }
        })

        vehicleList.unshift({
            id: 0,
            license_plate: 'CHƯA XÁC ĐỊNH'
        })


        try {
            await mcSet(keyDataCache, JSON.stringify(vehicleList), { expires: 300 })
        }
        catch (err) {
            logger.error('Save to memcached error', err)
        }

        return res.status(200).json(vehicleList);
    } catch (err) {
        logger.error(err);
        return res.status(500).json(err)
    }
})

module.exports = router;