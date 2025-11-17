const mongoose = require('mongoose');

const ParcelAuditSchema = new mongoose.Schema({
    _id: mongoose.Schema.Types.ObjectId, // MongoDB auto-generated ID
    routeCode: { type: String, required: true },
    routeId: { type: String, index: true },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users',
        required: true
    }
}, {timestamps: true});

module.exports = mongoose.model('parcelAudit', ParcelAuditSchema);
