const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Product = require('./models/Product');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

const importData = async () => {
    try {
        await User.deleteMany();
        await Product.deleteMany();

        const createdUsers = await User.create([
            { username: 'admin', email: 'admin@shapel.com', password: 'password123', role: 'admin' },
            { username: 'rep1', email: 'rep1@shapel.com', password: 'password123', role: 'sales_rep' }
        ]);

        const sampleProducts = [
            {
                name: 'iPhone 15',
                barcode: '885909123',
                description: 'Latest Apple Smartphone',
                category: 'Electronics',
                price: 999.99,
                quantity: 50,
                lowStockThreshold: 15,
                supplier: 'Apple Inc.',
                expiryDate: null
            },
            {
                name: 'Samsung S24',
                barcode: '880609456',
                description: 'Android Flagship',
                category: 'Electronics',
                price: 899.99,
                quantity: 45,
                lowStockThreshold: 10,
                supplier: 'Samsung Distribution',
                expiryDate: null
            },
            {
                name: 'Organic Milk',
                barcode: '123456789',
                description: 'Fresh Whole Milk',
                category: 'Groceries',
                price: 5.99,
                quantity: 4,
                lowStockThreshold: 20,
                supplier: 'Local Farms',
                expiryDate: new Date('2026-02-01')
            },
        ];

        await Product.insertMany(sampleProducts);

        console.log('Data Imported!');
        console.log('Admin: admin@shapel.com / password123');
        console.log('Rep: rep1@shapel.com / password123');
        process.exit();
    } catch (error) {
        console.error(`${error}`);
        process.exit(1);
    }
};

importData();
