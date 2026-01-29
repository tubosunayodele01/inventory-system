const { loginUser, registerUser } = require('../controllers/authController');
const User = require('../models/User');
const httpMocks = require('node-mocks-http');

// Mock Mongoose Model
jest.mock('../models/User');

describe('Auth Controller', () => {
    let req, res;

    beforeEach(() => {
        req = httpMocks.createRequest();
        res = httpMocks.createResponse();
    });

    describe('loginUser', () => {
        it('should return 200 and user data for valid credentials', async () => {
            req.body = { email: 'test@example.com', password: 'password123' };
            const mockUser = {
                _id: 'user_id',
                username: 'testuser',
                email: 'test@example.com',
                role: 'sales_rep',
                matchPassword: jest.fn().mockReturnValue(true)
            };

            User.findOne.mockResolvedValue(mockUser);

            await loginUser(req, res);

            expect(res.statusCode).toBe(200);
            expect(res._getJSONData()).toEqual({
                _id: 'user_id',
                username: 'testuser',
                email: 'test@example.com',
                role: 'sales_rep'
            });
        });

        it('should return 401 for invalid password', async () => {
            req.body = { email: 'test@example.com', password: 'wrongpassword' };
            const mockUser = {
                email: 'test@example.com',
                matchPassword: jest.fn().mockReturnValue(false)
            };

            User.findOne.mockResolvedValue(mockUser);

            await loginUser(req, res);

            expect(res.statusCode).toBe(401);
            expect(res._getJSONData()).toEqual({ message: 'Invalid email or password' });
        });

        it('should return 401 if user not found', async () => {
            req.body = { email: 'notfound@example.com', password: 'password123' };

            User.findOne.mockResolvedValue(null);

            await loginUser(req, res);

            expect(res.statusCode).toBe(401);
            expect(res._getJSONData()).toEqual({ message: 'Invalid email or password' });
        });
    });
});
