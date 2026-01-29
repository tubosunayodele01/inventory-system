const { createOrder } = require('../controllers/orderController');
const Order = require('../models/Order');
const Product = require('../models/Product');
const httpMocks = require('node-mocks-http');

jest.mock('../models/Order');
jest.mock('../models/Product');

describe('Order Controller', () => {
    let req, res;

    beforeEach(() => {
        req = httpMocks.createRequest();
        res = httpMocks.createResponse();
    });

    describe('createOrder', () => {
        it('should return 400 if insufficient stock', async () => {
            req.body = {
                items: [{ product: 'prod1', quantity: 10, name: 'Test Item' }]
            };

            const mockProduct = {
                _id: 'prod1',
                name: 'Test Item',
                quantity: 5, // Less than requested
                save: jest.fn()
            };

            Product.findById.mockResolvedValue(mockProduct);

            await createOrder(req, res);

            expect(res.statusCode).toBe(400);
            expect(res._getJSONData()).toEqual({ message: 'Insufficient stock for: Test Item' });
        });

        it('should create order and reduce stock if valid', async () => {
            req.body = {
                salesRepId: 'user1',
                items: [{ product: 'prod1', quantity: 2, name: 'Test Item' }],
                totalAmount: 20
            };

            const mockProduct = {
                _id: 'prod1',
                name: 'Test Item',
                quantity: 10,
                save: jest.fn()
            };

            Product.findById.mockResolvedValue(mockProduct);

            const mockSaveOrder = jest.fn().mockResolvedValue({ ...req.body, _id: 'order1' });
            Order.mockImplementation(() => ({
                save: mockSaveOrder
            }));

            await createOrder(req, res);

            expect(res.statusCode).toBe(201);
            expect(mockProduct.quantity).toBe(8); // 10 - 2
            expect(mockProduct.save).toHaveBeenCalled();
            expect(mockSaveOrder).toHaveBeenCalled();
        });
    });
});
