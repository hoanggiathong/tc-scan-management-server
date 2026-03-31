const mongoose = require('mongoose');

const TripSchema = new mongoose.Schema({
    _id: mongoose.Schema.Types.ObjectId, // MongoDB auto-generated ID
    tripCode: { type: String, required: true, unique: true }, // Unique trip identifier
    route: { type: String, index: true },
    driverName: { type: String },              // Driver's full name
    vehiclePlate: { type: String },            // License plate number
    driverTel: { type: String },               // Driver's telephone
    status: {
        type: String,
        enum: ['draft', 'departed_from_hub'],                     // Trip status
        default: 'draft'
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users',
        required: true
    },
    type: {
        type: String,
        enum: ['load', 'unload'], // Len hang, xuong hang
        require: true
    }
}, {timestamps: true});

TripSchema.index({ driverName: 1, vehiclePlate: 1 });

module.exports = mongoose.model('trip', TripSchema);
