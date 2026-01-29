const { getProducts, createProduct } = require('../controllers/productController');
const Product = require('../models/Product');
const httpMocks = require('node-mocks-http');

jest.mock('../models/Product');

describe('Product Controller', () => {
    let req, res;

    beforeEach(() => {
        req = httpMocks.createRequest();
        res = httpMocks.createResponse();
    });

    describe('getProducts', () => {
        it('should return all products', async () => {
            const mockProducts = [
                { name: 'Item 1', price: 10 },
                { name: 'Item 2', price: 20 }
            ];
            Product.find.mockResolvedValue(mockProducts);

            await getProducts(req, res);

            expect(res.statusCode).toBe(200);
            expect(res._getJSONData()).toEqual(mockProducts);
        });
    });

    describe('createProduct', () => {
        it('should create a new product', async () => {
            req.body = {
                name: 'New Product',
                category: 'Electronics',
                price: 100,
                quantity: 50
            };

            // Mock the save method on the instance
            // Since `new Product()` returns an object, we need to mock the constructor response
            // or use a different mocking strategy. 
            // In Jest, we can just mock the implementation of the class if we want, 
            // but `jest.mock` on the module often makes the constructor a spy.

            const mockSave = jest.fn().mockResolvedValue(req.body);
            Product.mockImplementation(() => ({
                save: mockSave
            }));

            await createProduct(req, res);

            expect(res.statusCode).toBe(201);
            expect(mockSave).toHaveBeenCalled();
            expect(res._getJSONData()).toEqual(req.body);
        });
    });
});
