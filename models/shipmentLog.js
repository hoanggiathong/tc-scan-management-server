const mongoose = require('mongoose');

const ShipmentLogSchema = new mongoose.Schema({
    _id: mongoose.Schema.Types.ObjectId,
    fullCode: { type: String, required: true, index: true },
    barcode: { type: String, required: true, index: true },
    tripId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Trip',
        required: true
    },
    tripCode: { type: String, required: true },
    type: {
        type: String,
        enum: ['load', 'unload'], // Len hang, xuong hang
        require: true
    },
    actionTime: { type: Date, required: true },
    driverName: { type: String, required: true },
    driverPhone: { type: String, required: true },
    licensePlate: { type: String, required: true },
    scanCount: { type: Number, required: true },
    syncTime: { type: Date, required: true },
    location: { type: String, required: true },
}, { timestamps: true });

module.exports = mongoose.model('shipmentLog', ShipmentLogSchema);
