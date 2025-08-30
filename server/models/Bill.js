const mongoose = require('mongoose');

const billItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    quantity: {
        type: Number,
        required: true,
        min: 1
    },
    pricePerUnit: {
        type: Number,
        required: true,
        min: 0
    },
    taxPerUnit: {
        type: Number,
        required: false,
        min: 0,
        default: 0
    },
    total: {
        type: Number,
        required: true,
        min: 0
    }
});

const billSchema = new mongoose.Schema({
    billNumber: {
        type: String,
        unique: true,
        required: false
    },
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer',
        required: true
    },
    items: [billItemSchema],
    totalAmount: {
        type: Number,
        required: true,
        min: 0
    },
    discount: {
        type: Number,
        required: false,
        min: 0,
        default: 0
    },
    receivedAmount: {
        type: Number,
        required: false,
        min: 0,
        default: 0
    },
    billType: {
        type: String,
        required: true,
        enum: ['sale', 'purchase'],
        default: 'sale'
    },
    date: {
        type: Date,
        default: Date.now
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'partial'],
        default: 'pending'
    },
    notes: {
        type: String,
        trim: true
    }
});

module.exports = mongoose.model('Bill', billSchema); 