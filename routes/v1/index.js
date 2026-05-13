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

const keyDataVehicleCache = "eup_data_vehicle"
const keyDataDriverCache = "eup_data_driver"

router.use('/auth', authRouter);
router.use('/user', userRouter);
router.use('/trip', tripRouter);
router.use('/route', routeRouter);
router.use('/audit', auditRouter);
router.use('/tts', ttsRouter);

router.get('/drivers', authorizeToken, async (req, res) => {
    
    const staticDrivers = [
        {
            id: 99999999,
            name: 'Nguyễn Trọng Nghĩa (Tx CL)',
            vehicle_palette: '0000000000',
            phone_number: '0900.000.000',
        },
    ]

    try {
        const data = await mcGet(keyDataDriverCache)

        if (data) {
            const cachedDrivers = JSON.parse(data)

            // merge driver cứng + driver api
            return res.status(200).json([
                ...staticDrivers,
                ...cachedDrivers,
            ])
        }
    } catch (error) {
        logger.error(error)
    }

    try {
        const newData = await eupClient.getDriver()

        const driverList = newData.result.map(item => {
            return {
                id: item.driverId,
                name: item.driverName,
                vehicle_palette: item.driverLicenseNumber,
                phone_number: item.driverTel,
            }
        })

        // merge driver cứng + driver api
        const finalDriverList = [
            ...staticDrivers,
            ...driverList,
        ]

        try {
            await mcSet(
                keyDataDriverCache,
                JSON.stringify(driverList),
                { expires: 300 }
            )
        } catch (err) {
            logger.error('Save to memcached error', err)
        }

        return res.status(200).json(finalDriverList)
    } catch (err) {
        logger.error(err)
        return res.status(500).json(err)
    }
})

router.get('/vehicles', authorizeToken, async (req, res) => {
    
    const staticVehicles = [
        {
            id: '000000',
            license_plate: '66H-059.07',
        },
    ]

    if (false) {
        return res.status(200).json(vehiclesData)
    }

    try {
        const data = await mcGet(keyDataVehicleCache)

        if (data) {
            const cachedVehicles = JSON.parse(data)

            return res.status(200).json([
                {
                    id: 0,
                    license_plate: 'CHƯA XÁC ĐỊNH',
                },
                ...staticVehicles,
                ...cachedVehicles,
            ])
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

        const finalVehicleList = [
            {
                id: 0,
                license_plate: 'CHƯA XÁC ĐỊNH',
            },
            ...staticVehicles,
            ...vehicleList,
        ]

        try {
            await mcSet(
                keyDataVehicleCache,
                JSON.stringify(vehicleList),
                { expires: 300 }
            )
        } catch (err) {
            logger.error('Save to memcached error', err)
        }

        return res.status(200).json(finalVehicleList)
    } catch (err) {
        logger.error(err)
        return res.status(500).json(err)
    }
})

module.exports = router;