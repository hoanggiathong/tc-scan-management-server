const express = require('express');
const router = express.Router();

const mongoose = require('mongoose');
const moment = require('moment');

const shipService = require('@/services/ship');
const routeService = require('@/services/route');

const tripModel = require("@/models/trip");
const tripParcelModel = require("@/models/tripParcel");

const authorizationMiddleware = require('@/middleware/authorization');

const logger = require('@/logger');

router.get('/',  authorizationMiddleware, async (req, res, next) => {
    try {
        const { page = 1, limit = 1000, from_route } = req.query;

        const query = {};
        query.status = 'departed_from_hub';
        if (from_route) query.fromRoute = from_route;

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

    const shipmentData = await shipService.getTodayDeliveriesByRoute(routeId);

    return res.status(200).json({
       data: shipmentData,
    })
})

router.post('/gen-trip-code', authorizationMiddleware, async function(req, res, next) {
    const routeId = req.body.routeId;
    if (!routeId || routeId.length === 0) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'RouteId không tồn tại'
        })
    }

    const route = await routeService.getRouteById(routeId);
    if (!route) {
        return res.status(403).json({
            errorCode: 403,
            errorMessage: 'Không tồn tại route'
        })
    }

    // Tìm chuyến xe gần nhất có mã bắt đầu bằng routePrefix
    let resCount = await tripModel.aggregate([
        { $match: { fromRoute: route.code } },
        { $count: "totalTrips" }
    ]);

    let  numTrips = resCount[0]?.totalTrips || 0;

    const trip_code = `${route.code}${(numTrips + 1).toString().padStart(6, '0')}`;

    // Tạo document mới với mã vừa sinh
    const newTrip = new tripModel({
        tripCode: trip_code,
        fromRoute: route.code,
        _id: new mongoose.Types.ObjectId(),
        createdBy: new mongoose.Types.ObjectId(req.user.userId)
    });

    try {
        await newTrip.save();
    } catch (ex) {
        return res.status(409).json({})
    }

    return res.status(201).json({
        message: 'Tạo chuyến xe thành công',
        trip: newTrip
    });
})

router.put('/:id', authorizationMiddleware, async (req, res) => {
    const { id } = req.params;
    const { driver_name, vehicle_plate, parcels } = req.body;

    if (!Array.isArray(parcels) || parcels.length === 0) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'Danh sách kiện hàng không hợp lệ'
        });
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

        // Gắn trip_id và departure_time vào từng parcel
        const parcelsToCreate = parcels.map(p => ({
            tripId: updatedTrip._id,
            parcelId: p.parcel_id,
            name: p.name,
            scannedAt: moment(p.scanned_at),
            barcode: p.barcode,
            departureTime: new Date(),
            quantity: p.quantity,
        }));


        // Gán kiện hàng lên chuyến xe
        await tripParcelModel.insertMany(parcelsToCreate);

        await session.commitTransaction();
        await session.endSession();

        return res.status(200).json({
            message: 'Cập nhật chuyến xe và gán kiện hàng thành công',
            trip: updatedTrip,
        });
    } catch (error) {
        await session.abortTransaction();
        await session.endSession();
        logger.error(error);
        return res.status(500).json({
            errorCode: 500,
            errorMessage: 'Lỗi khi cập nhật và gán kiện hàng',
            details: error.message
        });
    }
});


module.exports = router;