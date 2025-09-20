const mongoose = require('mongoose');

const ParcelStatusSchema = new mongoose.Schema({
    deliveryId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Delivery',
    }, // Đơn hàng
    tripId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Trip',
        required: true
    },
    parcelId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Trip',
        required: true,
    },
    sequenceNumber: {
        type: Number,
        required: true
    },
    status: {
        type: String,
        enum: ['waiting', 'on_truck', 'delivered', 'rerouted'],                     // Trip status
        default: 'waiting'
    },
    barcode: { type: String, required: true, index: true },
    currentRoute: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'routes',
        require: true,
    },
    destinationRoute: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'routes'
    },
}, { timestamps: true });

module.exports = mongoose.model('parcelStatus', ParcelStatusSchema);
