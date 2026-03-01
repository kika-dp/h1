// Jest setup file
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
process.env.DB_NAME = 'ecommerce_auth_test';
process.env.CLIENT_URL = 'http://localhost:3000';

// Increase timeout for database operations
jest.setTimeout(30000);