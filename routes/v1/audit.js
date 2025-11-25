const authorizationMiddleware = require("@/middleware/authorization");
const express = require('express');
const router = express.Router();

const logger = require('@/logger');
const mongoose = require("mongoose");
const ParcelAuditModel = require("@/models/parcelAudit");
const ParcelAuditLogModel = require("@/models/parcelAuditLogs");
const RouteModel = require('@/models/routes');
const moment = require("moment");
const DeliveryModel = require("@/models/delivery");


router.post('/',  authorizationMiddleware, async (req, res, next) => {
    const routeId = req.body.routeId;
    if (!routeId || routeId.length === 0) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'RouteId không tồn tại'
        })
    }

    const routeData = await RouteModel.findById( routeId )
    if (!routeData) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'RouteId không tồn tại'
        })
    }

    const parcels = req.body.parcels ?? []
    if (parcels.length === 0) {
        return res.status(400).json({
            errorCode: 400,
            errorMessage: 'List parcel audit is empty',
        })
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {

        // Implement
        const newAuditParcel = new ParcelAuditModel({
            routeId : routeId,
            routeCode: routeData.code,
            createdBy: req.user.userId,
        })

        await ParcelAuditModel.insertOne(newAuditParcel, { session});

        const auditParcelLogs = []

        for (const parcel of parcels) {
            const deli = await DeliveryModel.findOne({
                subCode: parcel.barcode,
            }, {}, { session })

            if (!deli) {
                throw new Error('Delivery not found');
            }

            const newAuditParcelLog = new ParcelAuditLogModel({
                barcode: parcel.barcode,
                quantity: Math.min(parcel.quantity, deli.quantity),
                scannedAt: moment.unix(parcel.scannedAt).toDate(),
                parcelAuditId: new mongoose.Types.ObjectId(newAuditParcel.id),
                createdBy: req.user.userId,
            })
            auditParcelLogs.push(newAuditParcelLog)
        }

        await ParcelAuditLogModel.insertMany(auditParcelLogs, { session })

        for (const parcel of parcels) {
            const deli = await DeliveryModel.findOneAndUpdate({
                subCode: parcel.barcode,
            }, {
                $set: {
                    inventory:`${routeData.code} ${moment.unix(parcel.scannedAt).format('DD-MM-YYYY HH:mm:ss')}`
                }
            }, { session })
        }

        await session.commitTransaction();
        await session.endSession();

        return res.status(200).json({
            data: {},
        });
    } catch (error) {
        await session.abortTransaction();
        await session.endSession();

        logger.error('error', error);

        return res.status(500).json({
            errorCode: 500,
            errorMessage: 'Lỗi khi audit log',
            details: error.message
        });
    }
})

module.exports = router;