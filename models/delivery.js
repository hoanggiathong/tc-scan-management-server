const mongoose = require('mongoose');
const { Schema } = mongoose;

const deliverySchema = new Schema({
    code: { type: String, required: true },
    collectCost: { type: Number, default: 0 },
    collectForCustomer: { type: Number, default: 0 },
    collectForCustomerCost: { type: Number, default: 0 },
    collectForCustomerNote: { type: String },
    cost: { type: Number },
    createdAt: { type: Date, default: Date.now },
    createdByUser: { type: Schema.Types.ObjectId, ref: 'User' },
    fromRoute: { type: Schema.Types.ObjectId, ref: 'Route' },
    fullCode: { type: String },
    homeDelivery: { type: String },
    homeDeliveryCost: { type: Number },
    itemCost: { type: Number },
    itemValue: { type: Number },
    name: { type: String },
    receiver: { type: Schema.Types.ObjectId, ref: 'Customer' },
    sender: { type: Schema.Types.ObjectId, ref: 'Customer' },
    subCode: { type: String },
    toRoute: { type: Schema.Types.ObjectId, ref: 'Route' },
    totalCost: { type: Number },
    updatedAt: { type: Date, default: Date.now },
    quantity: { type: Number },
    upItems: { type: String },
    downItems: { type: String },
    inventory: { type: String },
    quantityReturn: { type: Number },
    isReturn: { type: Boolean },
}, {
    versionKey: false
});

module.exports = mongoose.model('deliveries', deliverySchema);
