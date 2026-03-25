var express = require('express');
var router = express.Router();
let inventoryModel = require('../schemas/inventory');

// GET all inventories
router.get('/', async function (req, res, next) {
    try {
        let data = await inventoryModel.find().populate({
            path: 'product',
            select: 'title price images'
        });
        res.send(data);
    } catch (error) {
        res.status(500).send({ error: error.message });
    }
});

// GET inventory by ID
router.get('/:id', async function (req, res, next) {
    try {
        let id = req.params.id;
        let data = await inventoryModel.findById(id).populate({
            path: 'product',
            select: 'title price images'
        });
        if (data) {
            res.send(data);
        } else {
            res.status(404).send({ error: "Inventory not found" });
        }
    } catch (error) {
        res.status(500).send({ error: error.message });
    }
});

// POST Add_stock
router.post('/add_stock', async function (req, res, next) {
    try {
        let { product, quantity } = req.body;
        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ error: "Valid product ID and positive quantity are required" });
        }

        let inventory = await inventoryModel.findOne({ product: product });
        if (!inventory) {
            return res.status(404).send({ error: "Inventory not found for this product" });
        }

        inventory.stock += Number(quantity);
        await inventory.save();
        res.send(inventory);
    } catch (error) {
        res.status(500).send({ error: error.message });
    }
});

// POST Remove_stock
router.post('/remove_stock', async function (req, res, next) {
    try {
        let { product, quantity } = req.body;
        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ error: "Valid product ID and positive quantity are required" });
        }

        let inventory = await inventoryModel.findOne({ product: product });
        if (!inventory) {
            return res.status(404).send({ error: "Inventory not found for this product" });
        }

        if (inventory.stock < quantity) {
            return res.status(400).send({ error: "Not enough stock to remove" });
        }

        inventory.stock -= Number(quantity);
        await inventory.save();
        res.send(inventory);
    } catch (error) {
        res.status(500).send({ error: error.message });
    }
});

// POST reservation
router.post('/reservation', async function (req, res, next) {
    try {
        let { product, quantity } = req.body;
        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ error: "Valid product ID and positive quantity are required" });
        }

        let inventory = await inventoryModel.findOne({ product: product });
        if (!inventory) {
            return res.status(404).send({ error: "Inventory not found for this product" });
        }

        if (inventory.stock < quantity) {
            return res.status(400).send({ error: "Not enough stock to reserve" });
        }

        inventory.stock -= Number(quantity);
        inventory.reserved += Number(quantity);
        await inventory.save();
        res.send(inventory);
    } catch (error) {
        res.status(500).send({ error: error.message });
    }
});

// POST sold
router.post('/sold', async function (req, res, next) {
    try {
        let { product, quantity } = req.body;
        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ error: "Valid product ID and positive quantity are required" });
        }

        let inventory = await inventoryModel.findOne({ product: product });
        if (!inventory) {
            return res.status(404).send({ error: "Inventory not found for this product" });
        }

        if (inventory.reserved < quantity) {
            return res.status(400).send({ error: "Not enough reserved quantity to sell" });
        }

        inventory.reserved -= Number(quantity);
        inventory.soldCount += Number(quantity);
        await inventory.save();
        res.send(inventory);
    } catch (error) {
        res.status(500).send({ error: error.message });
    }
});

module.exports = router;
