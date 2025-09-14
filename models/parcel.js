const mongoose = require('mongoose');

const ParcelSchema = new mongoose.Schema({
    parcelId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    scannedAt: { type: Date, required: true },
    barcode: { type: String, required: true, unique: true },
    departureTime: { type: Date, required: true },
    quantity: { type: Number, required: true },
    tripId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Trip',
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model('parcel', ParcelSchema);
