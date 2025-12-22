const mongoose = require('mongoose');

const TripParcelSchema = new mongoose.Schema({
    deliveryId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Delivery',
    },
    name: { type: String, required: true },
    scannedAt: { type: Date, required: true },
    barcode: { type: String, required: true, index: true },
    fullCode: { type: String, required: true },
    departureTime: { type: Date, required: true },
    quantity: { type: Number, required: true },
    tripId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Trip',
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model('tripParcel', TripParcelSchema);
