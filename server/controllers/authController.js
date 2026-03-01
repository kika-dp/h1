const User = require('../models/User');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { sendEmail } = require('../config/email');
const redisClient = require('../config/redis');
const crypto = require('crypto');

class AuthController {
  // POST /auth/register
  static async register(req, res, next) {
    try {
      const { name, email, password } = req.body;

      // Check if user already exists
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email already registered',
        });
      }

      // Generate verification token
      const verificationToken = crypto.randomBytes(32).toString('hex');

      // Create user
      const user = await User.create({
        name,
        email,
        password,
        verificationToken,
      });

      // Send verification email
      const verificationUrl = `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Welcome to Our E-commerce Platform!</h2>
          <p>Hi ${name},</p>
          <p>Thank you for registering. Please verify your email address by clicking the button below:</p>
          <a href="${verificationUrl}" style="display: inline-block; background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; margin: 20px 0;">
            Verify Email Address
          </a>
          <p>Or copy and paste this link in your browser:</p>
          <p>${verificationUrl}</p>
          <p>This link will expire in 24 hours.</p>
          <p>If you didn't create an account, please ignore this email.</p>
        </div>
      `;

      await sendEmail(email, 'Verify Your Email Address', emailHtml);

      res.status(201).json({
        success: true,
        message: 'Registration successful. Please check your email to verify your account.',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          isVerified: user.is_verified,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  // POST /auth/login
  static async login(req, res, next) {
    try {
      const { email, password, rememberMe } = req.body;

      // Find user
      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      // Check password
      const isValidPassword = await User.comparePassword(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      // Check if email is verified
      if (!user.is_verified) {
        return res.status(401).json({
          success: false,
          message: 'Please verify your email address before logging in',
          code: 'EMAIL_NOT_VERIFIED',
        });
      }

      // Generate tokens
      const payload = { userId: user.id, email: user.email };
      const accessToken = generateAccessToken(payload);
      const refreshToken = generateRefreshToken(payload);

      // Store refresh token in Redis with expiry
      const refreshTokenExpiry = rememberMe ? 7 * 24 * 60 * 60 : 24 * 60 * 60; // 7 days or 1 day
      await redisClient.setEx(`refresh_token:${user.id}`, refreshTokenExpiry, refreshToken);

      // Set refresh token as httpOnly cookie
      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: refreshTokenExpiry * 1000,
      });

      res.json({
        success: true,
        message: 'Login successful',
        accessToken,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          isVerified: user.is_verified,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  // POST /auth/refresh
  static async refresh(req, res, next) {
    try {
      const { refreshToken } = req.cookies;

      if (!refreshToken) {
        return res.status(401).json({
          success: false,
          message: 'Refresh token required',
        });
      }

      // Verify refresh token
      const decoded = verifyRefreshToken(refreshToken);
      
      // Check if token exists in Redis
      const storedToken = await redisClient.get(`refresh_token:${decoded.userId}`);
      if (!storedToken || storedToken !== refreshToken) {
        return res.status(401).json({
          success: false,
          message: 'Invalid refresh token',
        });
      }

      // Get user
      const user = await User.findById(decoded.userId);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User not found',
        });
      }

      // Generate new access token
      const payload = { userId: user.id, email: user.email };
      const newAccessToken = generateAccessToken(payload);

      res.json({
        success: true,
        accessToken: newAccessToken,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          isVerified: user.is_verified,
        },
      });
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Refresh token expired',
          code: 'REFRESH_TOKEN_EXPIRED',
        });
      }
      next(error);
    }
  }

  // POST /auth/logout
  static async logout(req, res, next) {
    try {
      const { refreshToken } = req.cookies;
      
      if (refreshToken) {
        // Verify and get user ID from refresh token
        try {
          const decoded = verifyRefreshToken(refreshToken);
          // Remove refresh token from Redis
          await redisClient.del(`refresh_token:${decoded.userId}`);
        } catch (error) {
          // Token might be invalid, but we still want to clear the cookie
          console.log('Invalid refresh token during logout:', error.message);
        }
      }

      // Clear refresh token cookie
      res.clearCookie('refreshToken');

      res.json({
        success: true,
        message: 'Logout successful',
      });
    } catch (error) {
      next(error);
    }
  }

  // POST /auth/forgot-password
  static async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;

      const user = await User.findByEmail(email);
      if (!user) {
        // Don't reveal if email exists or not
        return res.json({
          success: true,
          message: 'If an account with that email exists, we have sent a password reset link.',
        });
      }

      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

      // Save reset token
      await User.setResetToken(email, resetToken, resetTokenExpires);

      // Send reset email
      const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Password Reset Request</h2>
          <p>Hi ${user.name},</p>
          <p>You requested a password reset. Click the button below to reset your password:</p>
          <a href="${resetUrl}" style="display: inline-block; background-color: #dc3545; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; margin: 20px 0;">
            Reset Password
          </a>
          <p>Or copy and paste this link in your browser:</p>
          <p>${resetUrl}</p>
          <p>This link will expire in 15 minutes.</p>
          <p>If you didn't request this, please ignore this email.</p>
        </div>
      `;

      await sendEmail(email, 'Password Reset Request', emailHtml);

      res.json({
        success: true,
        message: 'If an account with that email exists, we have sent a password reset link.',
      });
    } catch (error) {
      next(error);
    }
  }

  // POST /auth/reset-password
  static async resetPassword(req, res, next) {
    try {
      const { token, password } = req.body;

      const user = await User.findByResetToken(token);
      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired reset token',
        });
      }

      // Update password
      await User.updatePassword(user.id, password);

      res.json({
        success: true,
        message: 'Password reset successful. You can now login with your new password.',
      });
    } catch (error) {
      next(error);
    }
  }

  // GET /auth/me
  static async getProfile(req, res, next) {
    try {
      res.json({
        success: true,
        user: {
          id: req.user.id,
          name: req.user.name,
          email: req.user.email,
          isVerified: req.user.is_verified,
          createdAt: req.user.created_at,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  // GET /auth/verify-email
  static async verifyEmail(req, res, next) {
    try {
      const { token } = req.query;

      if (!token) {
        return res.status(400).json({
          success: false,
          message: 'Verification token required',
        });
      }

      const user = await User.verifyEmail(token);
      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired verification token',
        });
      }

      res.json({
        success: true,
        message: 'Email verified successfully. You can now login.',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          isVerified: user.is_verified,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AuthController;