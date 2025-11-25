const mongoose = require('mongoose');

const ParcelAuditSchema = new mongoose.Schema({
    routeCode: { type: String, required: true },
    routeId: { type: String, index: true },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users',
        required: true
    }
}, {timestamps: true});

module.exports = mongoose.model('parcelAudit', ParcelAuditSchema);
