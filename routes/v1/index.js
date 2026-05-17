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
            phone_number: '0900000000',
        },
        {
            id: 99999998,
            name: 'Huỳnh Thanh Phong',
            vehicle_palette: '0000000001',
            phone_number: '0963332727',
        },
        {
            id: 99999997,
            name: 'Trần Văn Ngoan',
            vehicle_palette: '0000000002',
            phone_number: '0908770999',
        },
        {
            id: 99999996,
            name: 'Trương Nhựt Thanh',
            vehicle_palette: '0000000003',
            phone_number: '0969951451',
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
            license_plate: '66H-05907',
        },
        {
            id: '000001',
            license_plate: '66H-04242',
        },
        {
            id: '000002',
            license_plate: '67C-08694',
        },
    ]

    if (false) {
        return res.status(200).json(vehiclesData)
    }

    try {
        const data = await mcGet(keyDataVehicleCache)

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
            license_plate: 'CHƯA XÁC ĐỊNH',
        })

        vehicleList.splice(1, 0, ...staticVehicles)

        try {
            await mcSet(keyDataVehicleCache, JSON.stringify(vehicleList), {
                expires: 300,
            })
        } catch (err) {
            logger.error('Save to memcached error', err)
        }

        return res.status(200).json(vehicleList)
    } catch (err) {
        logger.error(err)
        return res.status(500).json(err)
    }
})

module.exports = router;