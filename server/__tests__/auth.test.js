const request = require('supertest');
const app = require('../index');
const User = require('../models/User');
const redisClient = require('../config/redis');

// Mock email sending
jest.mock('../config/email', () => ({
  sendEmail: jest.fn().mockResolvedValue({ messageId: 'test-message-id' }),
}));

describe('Authentication API', () => {
  beforeAll(async () => {
    // Clean up database before tests
    await User.createTable();
  });

  afterAll(async () => {
    // Clean up Redis connections
    await redisClient.quit();
  });

  describe('POST /auth/register', () => {
    const validUser = {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    };

    test('should register a new user successfully', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send(validUser);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.user.email).toBe(validUser.email);
      expect(response.body.user.name).toBe(validUser.name);
      expect(response.body.user.isVerified).toBe(false);
    });

    test('should reject duplicate email registration', async () => {
      await request(app).post('/auth/register').send(validUser);
      
      const response = await request(app)
        .post('/auth/register')
        .send({
          ...validUser,
          email: 'john@example.com',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Email already registered');
    });

    test('should reject invalid email format', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          ...validUser,
          email: 'invalid-email',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors).toContain('Please provide a valid email address');
    });

    test('should reject weak password', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          ...validUser,
          email: 'test2@example.com',
          password: 'weak',
          confirmPassword: 'weak',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors[0]).toContain('Password must be at least 8 characters long');
    });

    test('should reject password without special characters', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          ...validUser,
          email: 'test3@example.com',
          password: 'Password123',
          confirmPassword: 'Password123',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors[0]).toContain('Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character');
    });

    test('should reject mismatched passwords', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          ...validUser,
          email: 'test4@example.com',
          confirmPassword: 'DifferentPassword123!',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors).toContain('Passwords do not match');
    });

    test('should reject missing required fields', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email: 'test5@example.com',
          password: 'Password123!',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors).toContain('Name is required');
    });
  });

  describe('POST /auth/login', () => {
    beforeAll(async () => {
      // Create a verified user for login tests
      const user = await User.create({
        name: 'Login Test User',
        email: 'logintest@example.com',
        password: 'Password123!',
        verificationToken: 'test-token',
      });
      await User.verifyEmail('test-token');
    });

    test('should login with valid credentials', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: 'logintest@example.com',
          password: 'Password123!',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.accessToken).toBeDefined();
      expect(response.body.user.email).toBe('logintest@example.com');
      expect(response.headers['set-cookie']).toBeDefined();
    });

    test('should reject invalid email', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'Password123!',
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid email or password');
    });

    test('should reject invalid password', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: 'logintest@example.com',
          password: 'WrongPassword123!',
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid email or password');
    });

    test('should reject unverified user login', async () => {
      await User.create({
        name: 'Unverified User',
        email: 'unverified@example.com',
        password: 'Password123!',
        verificationToken: 'unverified-token',
      });

      const response = await request(app)
        .post('/auth/login')
        .send({
          email: 'unverified@example.com',
          password: 'Password123!',
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Please verify your email address before logging in');
      expect(response.body.code).toBe('EMAIL_NOT_VERIFIED');
    });

    test('should reject invalid email format', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: 'invalid-email',
          password: 'Password123!',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors).toContain('Please provide a valid email address');
    });
  });

  describe('POST /auth/refresh', () => {
    let refreshToken;

    beforeAll(async () => {
      // Login to get refresh token
      const loginResponse = await request(app)
        .post('/auth/login')
        .send({
          email: 'logintest@example.com',
          password: 'Password123!',
        });

      const cookies = loginResponse.headers['set-cookie'];
      refreshToken = cookies.find(cookie => cookie.startsWith('refreshToken='));
    });

    test('should refresh access token with valid refresh token', async () => {
      const response = await request(app)
        .post('/auth/refresh')
        .set('Cookie', refreshToken);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.accessToken).toBeDefined();
      expect(response.body.user).toBeDefined();
    });

    test('should reject request without refresh token', async () => {
      const response = await request(app)
        .post('/auth/refresh');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Refresh token required');
    });
  });

  describe('GET /auth/me', () => {
    let accessToken;

    beforeAll(async () => {
      const loginResponse = await request(app)
        .post('/auth/login')
        .send({
          email: 'logintest@example.com',
          password: 'Password123!',
        });

      accessToken = loginResponse.body.accessToken;
    });

    test('should get user profile with valid token', async () => {
      const response = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.user.email).toBe('logintest@example.com');
      expect(response.body.user.password).toBeUndefined();
    });

    test('should reject request without token', async () => {
      const response = await request(app)
        .get('/auth/me');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Access token required');
    });

    test('should reject request with invalid token', async () => {
      const response = await request(app)
        .get('/auth/me')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid access token');
    });
  });

  describe('POST /auth/forgot-password', () => {
    test('should send reset email for existing user', async () => {
      const response = await request(app)
        .post('/auth/forgot-password')
        .send({
          email: 'logintest@example.com',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('password reset link');
    });

    test('should not reveal if email does not exist', async () => {
      const response = await request(app)
        .post('/auth/forgot-password')
        .send({
          email: 'nonexistent@example.com',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('password reset link');
    });

    test('should reject invalid email format', async () => {
      const response = await request(app)
        .post('/auth/forgot-password')
        .send({
          email: 'invalid-email',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors).toContain('Please provide a valid email address');
    });
  });

  describe('POST /auth/logout', () => {
    test('should logout successfully', async () => {
      const response = await request(app)
        .post('/auth/logout');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Logout successful');
    });
  });

  describe('Rate Limiting', () => {
    test('should enforce login rate limiting', async () => {
      const promises = [];
      
      // Make 6 failed login attempts (limit is 5)
      for (let i = 0; i < 6; i++) {
        promises.push(
          request(app)
            .post('/auth/login')
            .send({
              email: 'test@example.com',
              password: 'wrongpassword',
            })
        );
      }

      const responses = await Promise.all(promises);
      const lastResponse = responses[responses.length - 1];

      expect(lastResponse.status).toBe(429);
      expect(lastResponse.body.message).toContain('Too many login attempts');
    }, 10000);
  });

  describe('Edge Cases', () => {
    test('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send('invalid json')
        .set('Content-Type', 'application/json');

      expect(response.status).toBe(400);
    });

    test('should handle very long input strings', async () => {
      const longString = 'a'.repeat(1000);
      
      const response = await request(app)
        .post('/auth/register')
        .send({
          name: longString,
          email: 'test@example.com',
          password: 'Password123!',
          confirmPassword: 'Password123!',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should handle SQL injection attempts', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: "'; DROP TABLE users; --",
          password: 'Password123!',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });
});