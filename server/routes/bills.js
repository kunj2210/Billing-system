const express = require('express');
const router = express.Router();
const Bill = require('../models/Bill');
const Product = require('../models/Product');

// Get all bills with filters
router.get('/', async (req, res) => {
    try {
        const { startDate, endDate, customerId, billType } = req.query;
        let query = {};

        if (startDate && endDate) {
            query.date = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        if (customerId) {
            query.customer = customerId;
        }

        if (billType) {
            query.billType = billType;
        }

        const bills = await Bill.find(query)
            .populate('customer')
            .populate('items.product')
            .sort({ date: -1 });
        res.json(bills);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get single bill
router.get('/:id', async (req, res) => {
    try {
        const bill = await Bill.findById(req.params.id)
            .populate('customer')
            .populate('items.product');
        if (!bill) {
            return res.status(404).json({ message: 'Bill not found' });
        }
        res.json(bill);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create bill
router.post('/', async (req, res) => {
    const bill = new Bill({
        customer: req.body.customerId,
        items: req.body.items.map(item => ({
            product: item.productId,
            quantity: item.quantity,
            pricePerUnit: item.pricePerUnit,
            total: item.quantity * item.pricePerUnit
        })),
        totalAmount: req.body.items.reduce((sum, item) => 
            sum + (item.quantity * item.pricePerUnit), 0),
        billType: req.body.billType,
        paymentStatus: req.body.paymentStatus,
        notes: req.body.notes
    });

    try {
        // Update product stock
        for (const item of req.body.items) {
            const product = await Product.findById(item.productId);
            if (!product) {
                return res.status(404).json({ message: `Product ${item.productId} not found` });
            }

            // For sales, decrease stock; for purchases, increase stock
            const stockChange = bill.billType === 'sale' ? -item.quantity : item.quantity;
            product.stock += stockChange;

            if (product.stock < 0) {
                return res.status(400).json({ 
                    message: `Insufficient stock for product ${product.name}` 
                });
            }

            await product.save();
        }

        const newBill = await bill.save();
        const populatedBill = await Bill.findById(newBill._id)
            .populate('customer')
            .populate('items.product');
        res.status(201).json(populatedBill);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Update bill
router.put('/:id', async (req, res) => {
    try {
        const bill = await Bill.findById(req.params.id);
        if (!bill) {
            return res.status(404).json({ message: 'Bill not found' });
        }

        // Revert old stock changes
        for (const item of bill.items) {
            const product = await Product.findById(item.product);
            const stockChange = bill.billType === 'sale' ? item.quantity : -item.quantity;
            product.stock += stockChange;
            await product.save();
        }

        // Apply new stock changes
        for (const item of req.body.items) {
            const product = await Product.findById(item.productId);
            const stockChange = req.body.billType === 'sale' ? -item.quantity : item.quantity;
            product.stock += stockChange;

            if (product.stock < 0) {
                return res.status(400).json({ 
                    message: `Insufficient stock for product ${product.name}` 
                });
            }

            await product.save();
        }

        // Update bill
        bill.items = req.body.items.map(item => ({
            product: item.productId,
            quantity: item.quantity,
            pricePerUnit: item.pricePerUnit,
            total: item.quantity * item.pricePerUnit
        }));
        bill.totalAmount = req.body.items.reduce((sum, item) => 
            sum + (item.quantity * item.pricePerUnit), 0);
        bill.billType = req.body.billType;
        bill.paymentStatus = req.body.paymentStatus;
        bill.notes = req.body.notes;

        const updatedBill = await bill.save();
        const populatedBill = await Bill.findById(updatedBill._id)
            .populate('customer')
            .populate('items.product');
        res.json(populatedBill);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete bill - FIXED
router.delete('/:id', async (req, res) => {
    try {
        const bill = await Bill.findById(req.params.id);
        if (!bill) {
            return res.status(404).json({ message: 'Bill not found' });
        }

        // Revert stock changes
        for (const item of bill.items) {
            const product = await Product.findById(item.product);
            const stockChange = bill.billType === 'sale' ? item.quantity : -item.quantity;
            product.stock += stockChange;
            await product.save();
        }

        // Use deleteOne() instead of remove()
        await Bill.deleteOne({ _id: req.params.id });
        res.json({ message: 'Bill deleted successfully' });
    } catch (err) {
        console.error('Delete bill error:', err);
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;