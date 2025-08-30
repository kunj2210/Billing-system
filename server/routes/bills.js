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
    const items = req.body.items.map(item => ({
        product: item.productId,
        quantity: item.quantity,
        pricePerUnit: item.pricePerUnit,
        taxPerUnit: item.taxPerUnit || 0,
        total: (item.quantity * (item.pricePerUnit + (item.taxPerUnit || 0)))
    }));

    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const discount = Number(req.body.discount) || 0;
    const receivedAmount = Number(req.body.receivedAmount) || 0;
    const totalAmount = Math.max(subtotal - discount, 0);

    // Ensure billNumber exists to satisfy any lingering schema validators
    let billNumber;
    try {
        const date = new Date(req.body.date || Date.now());
        const year = date.getFullYear().toString().slice(-2);
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const count = await Bill.countDocuments();
        billNumber = `BILL-${year}${month}-${(count + 1).toString().padStart(4, '0')}`;
    } catch (e) {
        // Fallback simple number if counting fails
        billNumber = `BILL-${Date.now()}`;
    }

    const bill = new Bill({
        customer: req.body.customerId,
        items,
        totalAmount,
        discount,
        receivedAmount,
        billType: req.body.billType,
        paymentStatus: req.body.paymentStatus,
        notes: req.body.notes,
        date: req.body.date ? new Date(req.body.date) : undefined
        , billNumber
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
        const newItems = req.body.items.map(item => ({
            product: item.productId,
            quantity: item.quantity,
            pricePerUnit: item.pricePerUnit,
            taxPerUnit: item.taxPerUnit || 0,
            total: (item.quantity * (item.pricePerUnit + (item.taxPerUnit || 0)))
        }));
        bill.items = newItems;
        const newSubtotal = newItems.reduce((sum, item) => sum + item.total, 0);
        const newDiscount = Number(req.body.discount) || 0;
        const newReceived = Number(req.body.receivedAmount) || 0;
        bill.totalAmount = Math.max(newSubtotal - newDiscount, 0);
        bill.discount = newDiscount;
        bill.receivedAmount = newReceived;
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