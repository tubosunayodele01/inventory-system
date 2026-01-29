const Product = require('../models/Product');

// @desc    Fetch all products
// @route   GET /api/products
// @access  Public (or Protected)
const getProducts = async (req, res) => {
    try {
        const products = await Product.find({});
        res.json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create a product
// @route   POST /api/products
// @access  Admin
const createProduct = async (req, res) => {
    const {
        name, barcode, description, category, price, quantity,
        lowStockThreshold, supplier, expiryDate, imageUrl
    } = req.body;

    try {
        const product = new Product({
            name,
            imageUrl,
            barcode,
            description,
            category,
            price,
            quantity,
            lowStockThreshold,
            supplier,
            expiryDate
        });

        const createdProduct = await product.save();
        res.status(201).json(createdProduct);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Admin
const updateProduct = async (req, res) => {
    const {
        name, barcode, description, category, price, quantity,
        lowStockThreshold, supplier, expiryDate, imageUrl
    } = req.body;

    try {
        const product = await Product.findById(req.params.id);

        if (product) {
            product.name = name || product.name;
            product.barcode = barcode || product.barcode;
            product.description = description || product.description;
            product.category = category || product.category;
            product.imageUrl = imageUrl || product.imageUrl;
            product.price = price !== undefined ? price : product.price;
            product.quantity = quantity !== undefined ? quantity : product.quantity;
            product.lowStockThreshold = lowStockThreshold !== undefined ? lowStockThreshold : product.lowStockThreshold;
            product.supplier = supplier || product.supplier;
            product.expiryDate = expiryDate || product.expiryDate;

            const updatedProduct = await product.save();
            res.json(updatedProduct);
        } else {
            res.status(404).json({ message: 'Product not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Admin
const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (product) {
            await product.deleteOne();
            res.json({ message: 'Product removed' });
        } else {
            res.status(404).json({ message: 'Product not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getProducts,
    createProduct,
    updateProduct,
    deleteProduct
};
