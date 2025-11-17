const mongoose = require('mongoose');

const ParcelAuditLogSchema = new mongoose.Schema({
    _id: mongoose.Schema.Types.ObjectId,
    barcode: { type: String, index: true },
    quantity: { type: Number, required: true },
    scannedAt: { type: Date, required: true },
    parcelAuditId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ParcelAudit',
        required: true
    },

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users',
        required: true
    }
}, {timestamps: true});

module.exports = mongoose.model('parcelAuditLog', ParcelAuditLogSchema);
