const express = require('express');
const router = express.Router();

const mongoose = require('mongoose');
const moment = require('moment');

const shipService = require('@/services/ship');
const routeService = require('@/services/route');

const tripModel = require("@/models/trip");
const tripParcelModel = require("@/models/tripParcel");
const parcelStatusModel = require('@/models/parcelStatus');
const deliveryModel = require('@/models/delivery');
const shipmentLogModel = require('@/models/shipmentLog');

const authorizationMiddleware = require('@/middleware/authorization');
const factoryIdempotencyMiddleware = require('@/middleware/idempotency');

const logger = require('@/logger');

router.get('/',  authorizationMiddleware, async (req, res, next) => {
    try {
        const { page = 1, limit = 1000, route, type } = req.query;

        const query = {};
        query.status = 'departed_from_hub';
        if (route) query.route = route;

        if (!type) {
            return res.status(400).json({
                errorMessage: "type is required"
            })
        }

        query.type = type;

        const trips = await tripModel
            .find(query)
            .sort({ createdAt: -1 }) // mới nhất trước
            .skip((+page - 1) * +limit)
            .limit(+limit);

        const total = await tripModel.countDocuments(query);

        return res.status(200).json({
            data: trips,
            pagination: {
                total,
                page: +page,
                limit: +limit
            }
        });
    } catch (error) {
        return res.status(500).json({
            errorCode: 500,
            errorMessage: 'Lỗi khi lấy danh sách chuyến xe',
            details: error.message
        });
    }
})

router.get('/:tripId/parcel', authorizationMiddleware, async (req, res, next) => {
    try {
        const { tripId } = req.params;
        const { page = 1, limit = 1000 } = req.query;

        // Giả sử bạn có một model tên là tripParcelModel
        const query = { tripId };

        const parcels = await tripParcelModel
            .find(query)
            .sort({ createdAt: -1 }) // mới nhất trước
            .skip((+page - 1) * +limit)
            .limit(+limit);

        const total = await tripParcelModel.countDocuments(query);

        return res.status(200).json({
            data: parcels,
            pagination: {
                total,
                page: +page,
                limit: +limit
            }
        });
    } catch (error) {
        return res.status(500).json({
            errorCode: 500,
            errorMessage: 'Lỗi khi lấy danh sách kiện hàng',
            details: error.message
        });
    }
});


router.get('/get-shipment-in-day', authorizationMiddleware, async function(req, res, next) {
    const routeId = req.query.routeId
    if (!routeId || routeId.length === 0) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'RouteId không tồn tại'
        })
    }

    try {
        let shipmentData = await shipService.getTodayDeliveriesByRoute(routeId);
        const barcodes = shipmentData.map(s => {
            return s.subCode
        })

        const parcels = await parcelStatusModel.find({ barcode: { $in: barcodes } })

        for (const parcel of parcels) {
            const barcode = parcel.barcode

            let shipmentIdx = shipmentData.findIndex(s => s.subCode === barcode)
            if (shipmentIdx === -1) { continue }

            shipmentData[shipmentIdx].quantity -= 1;
        }

        shipmentData = shipmentData.filter(s => s.quantity > 0)

        return res.status(200).json({
            data: shipmentData,
        })

    } catch (error) {
        return res.status(500).json({
            errorCode: 500,
            errorMessage: 'RouteId không tồn tại'
        })
    }
})

router.get('/get-shipment-unload', authorizationMiddleware, async function(req, res, next) {
    const routeId = req.query.routeId
    if (!routeId || routeId.length === 0) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'RouteId không tồn tại'
        })
    }

    try {
        let shipmentData = await shipService.getTodayUnloadDeliveriesByRoute(routeId);
        const barcodes = shipmentData.map(s => {
            return s.subCode
        })

        const parcels = await parcelStatusModel.find({
            barcode: { $in: barcodes },
            status: 'delivered',
        })

        for (const parcel of parcels) {
            const barcode = parcel.barcode

            let shipmentIdx = shipmentData.findIndex(s => s.subCode === barcode)
            if (shipmentIdx === -1) { continue }

            shipmentData[shipmentIdx].quantity -= 1;
        }

        shipmentData = shipmentData.filter(s => s.quantity > 0)

        return res.status(200).json({
            data: shipmentData,
        })

    } catch (error) {
        return res.status(500).json({
            errorCode: 500,
            errorMessage: 'RouteId không tồn tại'
        })
    }
})

router.get('/get-latest-trip-in-day', authorizationMiddleware, async function(req, res, next) {
    const routeId = req.query.routeId
    const type = req.query.type

    if (!routeId || routeId.length === 0) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'RouteId không tồn tại'
        })
    }
    if (!type || type.length === 0) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'Type không hợp lệ'
        })
    }
    const route = await routeService.getRouteById(routeId);
    if (!route) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'Không tồn tại route'
        })
    }


    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    let tripInDay = await tripModel.findOne({
        route: route.code,
        createdAt: {$gte: todayStart, $lte: todayEnd},
        type: type,
    })

    if (tripInDay) {
        return res.status(200).json({
            data: {
                tripCode: tripInDay.tripCode,
                driverName: tripInDay.driverName,
                vehiclePlate: tripInDay.vehiclePlate,
                driverTel: tripInDay.driverTel,
            },
        })
    }

    let reverseType = ""
    if (type === "load") {
        reverseType = "unload"
    } else {
        reverseType = "load"
    }

    tripInDay = await tripModel.findOne({
        route: route.code,
        createdAt: {$gte: todayStart, $lte: todayEnd},
        type: reverseType,
    })

    if (tripInDay) {
        return res.status(200).json({
            data: {
                driverName: tripInDay.driverName,
                vehiclePlate: tripInDay.vehiclePlate,
                driverTel: tripInDay.driverTel,
            },
        })
    }

    return res.status(404).json({
        errorCode: 404,
        errorMessage: "Not found"
    })
})

router.post('/gen-trip-code', authorizationMiddleware, async function(req, res, next) {
    const routeId = req.body.routeId;
    const type = req.body.type;

    const driver = req.body.driver;
    const vehiclePalette = req.body.vehiclePalette;
    const driverTel = req.body.driverTel;

    if (!routeId || routeId.length === 0) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'RouteId không tồn tại'
        })
    }
    if (!type || type.length === 0) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'Type không hợp lệ'
        })
    }

    if (!driver || driver.length === 0) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'Tên tài xế không hợp lệ'
        })
    }

    if (!vehiclePalette || vehiclePalette.length === 0) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'Biển số xe không hợp lệ'
        })
    }

    const route = await routeService.getRouteById(routeId);
    if (!route) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'Không tồn tại route'
        })
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const tripInDay = await tripModel.findOne({
        route: route.code,
        driverName: driver,
        vehiclePlate: vehiclePalette,
        createdAt: {$gte: todayStart, $lte: todayEnd},
        type: type,
    })

    if (tripInDay) {
        return res.status(201).json({
            trip: tripInDay,
            message: 'Bổ sung chuyến xe cũ!',
        })
    }

    // Tìm chuyến xe gần nhất có mã bắt đầu bằng routePrefix
    let resCount = await tripModel.aggregate([
        { $match: { route: route.code } },
        { $count: "totalTrips" }
    ]);

    let  numTrips = resCount[0]?.totalTrips || 0;

    const trip_code = `${route.code}${(numTrips + 1).toString().padStart(6, '0')}`;

    // Tạo document mới với mã vừa sinh
    const newTrip = new tripModel({
        tripCode: trip_code,
        route: route.code,
        _id: new mongoose.Types.ObjectId(),
        createdBy: req.user.userId,
        type,
        driverName: driver,
        driverTel: driverTel,
        vehiclePlate: vehiclePalette,
    });

    try {
        await newTrip.save();
    } catch (ex) {
        return res.status(409).json({})
    }

    return res.status(201).json({
        message: 'Điều xe thành công',
        trip: newTrip
    });
})

router.post('/transfer/gen-trip-code', authorizationMiddleware, async function(req, res, next) {
    const routeId = req.body.routeId;
    const load = req.body.load;
    const unload = req.body.unload;


    if (!routeId || routeId.length === 0) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'RouteId không tồn tại'
        })
    }
    if (!load) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'Type không hợp lệ'
        })
    }

    if (!load.driver || !unload.driver || load.driver.length === 0 || unload.driver.length === 0) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'Tên tài xế không hợp lệ'
        })
    }

    if (!load.vehiclePalette || !unload.vehiclePalette || load.vehiclePalette.length === 0 || unload.vehiclePalette.length === 0) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'Biển số xe không hợp lệ'
        })
    }

    const route = await routeService.getRouteById(routeId);
    if (!route) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'Không tồn tại route'
        })
    }

    let message = [];

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // Unload
    let tripInDay = await tripModel.findOne({
        route: route.code,
        driverName: unload.driver,
        vehiclePlate: unload.vehiclePalette,
        createdAt: {$gte: todayStart, $lte: todayEnd},
        type: 'unload',
    })

    let unloadTrip;

    if (tripInDay) {
        unloadTrip = tripInDay;
        message.push('Xuống hàng: Bổ sung chuyến xe cũ!')
    } else {
        // Tìm chuyến xe gần nhất có mã bắt đầu bằng routePrefix
        let resCount = await tripModel.aggregate([
            { $match: { route: route.code } },
            { $count: "totalTrips" }
        ]);

        let  numTrips = resCount[0]?.totalTrips || 0;

        const trip_code = `${route.code}${(numTrips + 1).toString().padStart(6, '0')}`;

        // Tạo document mới với mã vừa sinh
        const newTrip = new tripModel({
            tripCode: trip_code,
            route: route.code,
            _id: new mongoose.Types.ObjectId(),
            createdBy: req.user.userId,
            type: 'unload',
            driverName: unload.driver,
            driverTel: unload.driverTel,
            vehiclePlate: unload.vehiclePalette,
        });

        try {
            await newTrip.save();
            unloadTrip = newTrip
            message.push('Xuống hàng: Điều xe thành công!')
        } catch (ex) {
            return res.status(409).json({})
        }
    }

    // Unload
    tripInDay = await tripModel.findOne({
        route: route.code,
        driverName: load.driver,
        vehiclePlate: load.vehiclePalette,
        createdAt: {$gte: todayStart, $lte: todayEnd},
        type: 'load',
    })

    let loadTrip;

    if (tripInDay) {
        loadTrip = tripInDay;
        message.push('Lên hàng: Bổ sung chuyến xe cũ!')
    } else {
        // Tìm chuyến xe gần nhất có mã bắt đầu bằng routePrefix
        let resCount = await tripModel.aggregate([
            { $match: { route: route.code } },
            { $count: "totalTrips" }
        ]);

        let  numTrips = resCount[0]?.totalTrips || 0;

        const trip_code = `${route.code}${(numTrips + 1).toString().padStart(6, '0')}`;

        // Tạo document mới với mã vừa sinh
        const newTrip = new tripModel({
            tripCode: trip_code,
            route: route.code,
            _id: new mongoose.Types.ObjectId(),
            createdBy: req.user.userId,
            type: 'load',
            driverName: load.driver,
            vehiclePlate: load.vehiclePalette,
            driverTel: load.driverTel,
        });

        try {
            await newTrip.save();
            loadTrip = newTrip
            message.push('Lên hàng: Điều xe thành công!')
        } catch (ex) {
            return res.status(409).json({})
        }
    }

    return res.status(201).json({
        message: message.join('\n'),
        unload: unloadTrip,
        load: loadTrip,
    });
})

router.put('/load/:id', factoryIdempotencyMiddleware('load'), authorizationMiddleware, async (req, res) => {
    const { id } = req.params;
    const { driver_name, vehicle_plate, parcels, driver_tel } = req.body;

    if (!Array.isArray(parcels) || parcels.length === 0) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'Danh sách kiện hàng không hợp lệ'
        });
    }

    const trip = await tripModel.findOne({ _id: new mongoose.Types.ObjectId(id), type: 'load' });
    if (!trip) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'trip id is forbidden'
        })
    }

    const route = await routeService.getRouteByCode(trip.route);
    if (!route) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'Không tồn tại route'
        })
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        // Cập nhật chuyến xe
        const updatedTrip = await tripModel.findByIdAndUpdate(
            id,
            {
                driverName: driver_name,
                vehiclePlate: vehicle_plate,
                driverTel: driver_tel,
                status: 'departed_from_hub',
                createdBy: new mongoose.Types.ObjectId(req.user.userId)
            },
            { new: true, session }
        );

        if (!updatedTrip) {
            await session.abortTransaction();
            await session.endSession();
            return res.status(400).json({
                errorCode: 404,
                errorMessage: 'Không tìm thấy chuyến xe'
            });
        }

        for (const parcel of parcels) {

            const deli = await deliveryModel.findById(parcel.deliveryId,  null,{ session })
            if (!deli) { continue }

            let upItems = deli.upItems ?? ''
            upItems = upItems.split(',')

            upItems.unshift(trip.tripCode + '[' + parcel.quantity.toString() + ']')

            deli.upItems = upItems.filter(u => u.length > 0).join(',')
            await deli.save()
        }


        // Gắn trip_id và departure_time vào từng parcel
        const parcelsToCreate = parcels.map(p => ({
            deliveryId: p.deliveryId,
            tripId: updatedTrip._id,
            parcelId: p.parcelId,
            name: p.name,
            fullCode: p.fullCode,
            scannedAt: moment.unix(p.scannedAt).toDate(),
            barcode: p.barcode,
            departureTime: new Date(),
            quantity: p.quantity,
        }));


        // Gán kiện hàng lên chuyến xe
        const newTripParcels = await tripParcelModel.insertMany(parcelsToCreate, { session });

        // Tạo parcel status
        let parcelStatusList = []
        for (const parcel of newTripParcels) {

            let p = parcels.find(p => p.deliveryId === parcel.deliveryId.toString());
            if (!p) { continue }

            for (let i = 1; i <= parcel.quantity; i++) {
                parcelStatusList.push({
                    sequenceNumber: i,
                    deliveryId: new mongoose.Types.ObjectId(p.deliveryId),
                    tripId: new mongoose.Types.ObjectId(id),
                    status: 'on_truck',
                    currentRoute: p.currentRoute,
                    destinationRoute: p.destinationRoute,
                    barcode: p.barcode,
                })
            }
        }

        await parcelStatusModel.insertMany(parcelStatusList, { session });

        let shipmentLogs = []
        for (const parcel of newTripParcels) {
            const newLog = {
                _id: new mongoose.Types.ObjectId(),
                fullCode: parcel.fullCode,
                barcode: parcel.barcode,
                tripId: parcel.tripId,
                tripCode: trip.tripCode,
                type: 'load',
                actionTime: parcel.scannedAt,
                driverName: driver_name,
                driverPhone: driver_tel,
                licensePlate: vehicle_plate,
                scanCount: parcel.quantity,
                syncTime: new Date(),
                location: route.name,
            }

            shipmentLogs.push(newLog)
        }

        await shipmentLogModel.insertMany(shipmentLogs, { session });

        await session.commitTransaction();
        await session.endSession();

        return res.status(200).json({
            message: 'Cập nhật chuyến xe và gán kiện hàng thành công',
            trip: updatedTrip,
        });
    } catch (error) {
        logger.error(error);
        await session.abortTransaction();
        await session.endSession();
        return res.status(500).json({
            errorCode: 500,
            errorMessage: 'Lỗi khi cập nhật và gán kiện hàng',
            details: error.message
        });
    }
});

router.put('/unload/:id', factoryIdempotencyMiddleware('unload'), authorizationMiddleware, async (req, res) => {
    const { id } = req.params;
    const { driver_name, vehicle_plate, parcels, driver_tel } = req.body;
    if (!Array.isArray(parcels) || parcels.length === 0) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: "Không có danh sách hàng hoá đã quét"
        })
    }

    const trip = await tripModel.findOne({ _id: new mongoose.Types.ObjectId(id), type: 'unload' });
    if (!trip) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'trip id is forbidden'
        })
    }

    const route = await routeService.getRouteByCode(trip.route);
    if (!route) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'Không tồn tại route'
        })
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        // Cập nhật chuyến xe
        const updatedTrip = await tripModel.findByIdAndUpdate(
            id,
            {
                driverName: driver_name,
                vehiclePlate: vehicle_plate,
                driverTel: driver_tel,
                status: 'departed_from_hub',
                createdBy: new mongoose.Types.ObjectId(req.user.userId)
            },
            { new: true, session }
        );

        if (!updatedTrip) {
            await session.abortTransaction();
            await session.endSession();
            return res.status(400).json({
                errorCode: 404,
                errorMessage: 'Không tìm thấy chuyến xe'
            });
        }

        // Check if number scanned is greater than number is on truck
        let barcodes = []
        for (const parcel of parcels) {
            barcodes.push(parcel.barcode)
        }

        let currentParcelsStatus = await parcelStatusModel.find({
            barcode: { $in: barcodes },
            status: { $ne: 'delivered'}
        })

        for (const parcel of parcels) {

            const deli = await deliveryModel.findById(parcel.deliveryId,  null,{ session })
            if (!deli) { continue }

            let downItems = deli.downItems ?? ''
            downItems = downItems.split(',')

            downItems.unshift(trip.tripCode + '[' + parcel.quantity.toString() + ']')

            deli.downItems = downItems.filter(u => u.length > 0).join(',')

            if (parcel.currentRoute === deli.toRoute.toString()) {
                deli.quantityReturn = (deli.quantityReturn ?? 0) + parcel.quantity
            }

            await deli.save()
        }

        let mapCurrentParcelStatus = {}
        for (const parcel of currentParcelsStatus) {
            if (!mapCurrentParcelStatus[parcel.barcode]) {
                mapCurrentParcelStatus[parcel.barcode] = 0
            }
            mapCurrentParcelStatus[parcel.barcode]++
        }

        // Gắn trip_id và departure_time vào từng parcel
        const parcelsToCreate = parcels.map(p => ({
            deliveryId: p.deliveryId,
            tripId: updatedTrip._id,
            name: p.name,
            fullCode: p.fullCode,
            scannedAt: moment.unix(p.scannedAt).toDate(),
            barcode: p.barcode,
            departureTime: new Date(),
            quantity: p.quantity,
        }));

        // Save parcel to unload
        const newTripParcels = await tripParcelModel.insertMany(parcelsToCreate, { session });

        let shipmentLogs = []
        for (const parcel of newTripParcels) {
            const newLog = {
                _id: new mongoose.Types.ObjectId(),
                fullCode: parcel.fullCode,
                barcode: parcel.barcode,
                tripId: parcel.tripId,
                tripCode: trip.tripCode,
                type: 'unload',
                actionTime: parcel.scannedAt,
                driverName: driver_name,
                driverPhone: driver_tel,
                licensePlate: vehicle_plate,
                scanCount: parcel.quantity,
                syncTime: new Date(),
                location: route.name,
            }

            shipmentLogs.push(newLog)
        }

        await shipmentLogModel.insertMany(shipmentLogs, { session });

        let mapBarcodeQty = {}
        for (const p of parcels) {
            mapBarcodeQty[p.barcode] = {
                quantity: p.quantity,
                currentRoute: p.currentRoute,
                deliveryId: p.deliveryId,
                destinationRoute: p.destinationRoute,
            };
        }
        // Update status to route
        for (const currentParcel of currentParcelsStatus) {
            const barcodeInfo = mapBarcodeQty[currentParcel.barcode]
            if (barcodeInfo.quantity === 0) { continue; }

            const currentRoute = barcodeInfo.currentRoute;
            let status = '';
            if (currentRoute === currentParcel.destinationRoute.toString()) {
                status = 'delivered'
            } else {
                status = 'reroute'
            }

            await parcelStatusModel.updateOne({ _id: currentParcel._id }, {
                status,
                currentRoute,
            }, { session });

            mapBarcodeQty[currentParcel.barcode].quantity -= 1;
        }

        // Create current parcel
        let parcelStatusList = []
        for (const [key, value] of Object.entries(mapBarcodeQty)) {
            if (value.quantity === 0) { continue }

            const currentRoute = value.currentRoute;

            for (let i = 0; i < value.quantity; i++) {
                const data = {
                    sequenceNumber: 1,
                    deliveryId: new mongoose.Types.ObjectId(value.deliveryId),
                    tripId: new mongoose.Types.ObjectId(id),
                    currentRoute: value.currentRoute,
                    destinationRoute: value.destinationRoute,
                    barcode: key,
                }

                if (currentRoute === value.destinationRoute.toString()) {
                    data.status = 'delivered'
                } else {
                    data.status = 'reroute'
                }

                parcelStatusList.push({ ...data })
            }
        }

        if (parcelStatusList.length > 0) {
            await parcelStatusModel.insertMany(parcelStatusList, { session });
        }

        await session.commitTransaction();
        await session.endSession();

        return res.status(200).json({
            trip: updatedTrip,
            message: "Xuống hàng thành công"
        })
    }
    catch (error) {
        logger.error(error);
        await session.abortTransaction();
        await session.endSession();
        return res.status(500).json({
            errorCode: 500,
            errorMessage: error.message
        })
    }
})

router.get('/delivery/unknown/:barcode', async (req, res) => {
    const barcode = req.params.barcode;
    if (!barcode || barcode.length === 0) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'Barcode is invalid'
        })
    }

    try {
        const delivery = await shipService.getDeliveriesByBarcode(barcode);
        if (!delivery) {
            return res.status(404).json({
                errorCode: 404,
                errorMessage: 'Delivery not found'
            })
        }

        const parcels = await parcelStatusModel.find({
            barcode: barcode,
            status: { $eq: 'delivered'}
        })
        const onHandQty = delivery.quantity - parcels.length
        if (onHandQty === 0) {
            return res.status(404).json({
                errorCode: 404,
                errorMessage: 'Delivery not found'
            })
        }

        const fromRoute = await routeService.getRouteById(delivery.fromRoute.toString())
        const toRoute = await routeService.getRouteById(delivery.toRoute.toString())

        return res.status(200).json({
            barcode: barcode,
            fullCode: delivery.fullCode,
            createdAt: moment(delivery.createdAt).unix(),
            name: delivery.name,
            onHandQuantity: onHandQty,
            fromRoute: delivery.fromRoute,
            toRoute: delivery.toRoute,
            deliveryId: delivery._id.toString(),
            message: `${toRoute.name}`
        })
    } catch (error) {
        return res.status(500).json({
            errorCode: 500,
            errorMessage: error.message
        })
    }
})

router.get('/deliveries/temp/goods', async (req, res) => {
    const routeId = req.query.routeId

    if (!routeId || routeId.length === 0) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'Route id is invalid'
        })
    }

    try {
        const parcelCnt = await parcelStatusModel.aggregate(
            [
                {
                    $match: {
                        currentRoute: new mongoose.Types.ObjectId(routeId),
                        status: 'reroute',
                    }
                },
                {
                    $group: {
                        _id: "$deliveryId",
                        count: { $sum: 1 }
                    }
                }
            ])

        let mapParcelCnt = {}
        for (const item of parcelCnt) {
            mapParcelCnt[item._id.toString()] = item.count
        }

        const deliveryIds = parcelCnt.map(p => p._id)

        const deliveries = await deliveryModel.find({
            _id: { $in: deliveryIds },
            isReturn: { $ne: true }
        })

        for (let i = 0; i < deliveries.length; i++) {
            deliveries[i].quantity = mapParcelCnt[deliveries[i]._id.toString()]
        }


        return res.status(200).json({
            data: [...deliveries],
        })
    } catch (error) {
        logger.error(error);
        return res.status(500).json({
            errorCode: 500,
            errorMessage: error.message
        })
    }
})

router.get('/deliveries/goods', async (req, res) => {
    const barcode = req.query.barcode;
    const route = req.query.route;
    if (!barcode || barcode.length === 0) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'Barcode is invalid'
        })
    }

    if (!route || route.length === 0) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'Route is invalid'
        })
    }

    try {

        const routeData = await routeService.getRouteById(route);
        if (!routeData) {
            return res.status(400).json({
                errorCode: 400,
                errorMessage: 'Route is invalid'
            })
        }

        const delivery = await deliveryModel.findOne({
            subCode: barcode,
        })

        if (!delivery) {
            return res.status(200).json({
                delivery: null,
            })
        }

        const parcelStatuses = await parcelStatusModel.findOne({
            deliveryId: delivery.id,
            barcode: barcode,
            currentRoute: new mongoose.Types.ObjectId(route),
            status: {
                $in: ['delivered', 'reroute'],
            }
        })

        if (!parcelStatuses) {
            if (delivery.fromRoute.toString() !== route) {
                return res.status(200).json({
                    delivery: {
                        ...delivery.toObject(),
                        isReview: true,
                    }
                })
            }
        }

        return res.status(200).json({
           delivery,
        })

    } catch (error) {
        logger.error(error);
        return res.status(500).json({
            errorCode: 500,
            errorMessage: error.message
        })
    }


    return res.status(200).json({})
})


module.exports = router;