const express = require('express');
const AuthController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { loginLimiter, authLimiter, passwordResetLimiter } = require('../middleware/rateLimiter');
const { validateRequest, registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } = require('../utils/validators');

const router = express.Router();

// Apply general auth rate limiting to all routes
router.use(authLimiter);

// POST /auth/register
router.post('/register', validateRequest(registerSchema), AuthController.register);

// POST /auth/login
router.post('/login', loginLimiter, validateRequest(loginSchema), AuthController.login);

// POST /auth/refresh
router.post('/refresh', AuthController.refresh);

// POST /auth/logout
router.post('/logout', AuthController.logout);

// POST /auth/forgot-password
router.post('/forgot-password', passwordResetLimiter, validateRequest(forgotPasswordSchema), AuthController.forgotPassword);

// POST /auth/reset-password
router.post('/reset-password', validateRequest(resetPasswordSchema), AuthController.resetPassword);

// GET /auth/me (Protected route)
router.get('/me', authenticateToken, AuthController.getProfile);

// GET /auth/verify-email
router.get('/verify-email', AuthController.verifyEmail);

module.exports = router;