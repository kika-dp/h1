# Database Schema Documentation

## Overview

The authentication system uses PostgreSQL as the primary database and Redis for session management and token blacklisting.

## PostgreSQL Schema

### Users Table

The `users` table stores all user account information.

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  is_verified BOOLEAN DEFAULT FALSE,
  verification_token VARCHAR(255),
  reset_token VARCHAR(255),
  reset_token_expires TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### Field Descriptions

| Field | Type | Description |
|-------|------|-------------|
| `id` | SERIAL | Primary key, auto-incrementing user ID |
| `name` | VARCHAR(255) | User's full name |
| `email` | VARCHAR(255) | User's email address (unique) |
| `password` | VARCHAR(255) | bcrypt hashed password (12 rounds) |
| `is_verified` | BOOLEAN | Email verification status (default: false) |
| `verification_token` | VARCHAR(255) | Token for email verification (nullable) |
| `reset_token` | VARCHAR(255) | Token for password reset (nullable) |
| `reset_token_expires` | TIMESTAMP | Password reset token expiration (nullable) |
| `created_at` | TIMESTAMP | Account creation timestamp |
| `updated_at` | TIMESTAMP | Last update timestamp |

#### Indexes

```sql
-- Automatically created by UNIQUE constraint
CREATE UNIQUE INDEX users_email_idx ON users(email);

-- Additional indexes for performance
CREATE INDEX users_verification_token_idx ON users(verification_token);
CREATE INDEX users_reset_token_idx ON users(reset_token);
CREATE INDEX users_created_at_idx ON users(created_at);
```

#### Constraints

- `email` must be unique
- `name`, `email`, and `password` are required (NOT NULL)
- `password` is hashed using bcrypt with 12 rounds
- `verification_token` and `reset_token` are cleared after use

## Redis Schema

Redis is used for:
1. **Token Blacklisting**: Store invalidated refresh tokens
2. **Rate Limiting**: Track login attempts and API usage
3. **Session Management**: Cache user sessions (optional)

### Token Blacklisting

**Key Pattern:** `blacklist:refresh:{tokenId}`
**Value:** `"1"`
**TTL:** Token expiration time (7 days)

```redis
# Example blacklisted token
SET blacklist:refresh:abc123def456 "1" EX 604800
```

### Rate Limiting

**Key Pattern:** `ratelimit:{endpoint}:{ip}`
**Value:** Request count
**TTL:** Rate limit window duration

```redis
# Login rate limiting (5 requests per 5 minutes)
SET ratelimit:login:192.168.1.1 "3" EX 300

# General auth rate limiting (20 requests per 15 minutes)  
SET ratelimit:auth:192.168.1.1 "15" EX 900

# Password reset rate limiting (3 requests per hour)
SET ratelimit:forgot-password:192.168.1.1 "2" EX 3600
```

## Database Operations

### User Registration Flow

1. Validate input data
2. Check if email already exists
3. Hash password with bcrypt (12 rounds)
4. Generate verification token
5. Insert user record
6. Send verification email

```sql
-- Check existing email
SELECT id FROM users WHERE email = $1;

-- Insert new user
INSERT INTO users (name, email, password, verification_token)
VALUES ($1, $2, $3, $4)
RETURNING id, name, email, is_verified, created_at;
```

### User Login Flow

1. Find user by email
2. Compare password with bcrypt
3. Check if email is verified
4. Generate JWT tokens
5. Store refresh token info in Redis

```sql
-- Find user for login
SELECT * FROM users WHERE email = $1;
```

### Email Verification

1. Find user by verification token
2. Update `is_verified` to true
3. Clear verification token

```sql
-- Verify email
UPDATE users 
SET is_verified = TRUE, verification_token = NULL, updated_at = CURRENT_TIMESTAMP
WHERE verification_token = $1
RETURNING id, name, email, is_verified;
```

### Password Reset Flow

1. Find user by email
2. Generate reset token with expiration
3. Store token and expiration
4. Send reset email

```sql
-- Set reset token
UPDATE users 
SET reset_token = $1, reset_token_expires = $2, updated_at = CURRENT_TIMESTAMP
WHERE email = $3
RETURNING id, email;

-- Find user by reset token
SELECT * FROM users 
WHERE reset_token = $1 AND reset_token_expires > CURRENT_TIMESTAMP;

-- Update password
UPDATE users 
SET password = $1, reset_token = NULL, reset_token_expires = NULL, updated_at = CURRENT_TIMESTAMP
WHERE id = $2
RETURNING id, email;
```

## Security Considerations

### Password Security
- Passwords are hashed using bcrypt with 12 rounds
- Original passwords are never stored
- Password strength is validated on both client and server

### Token Security
- Verification tokens are UUID v4 (cryptographically secure)
- Reset tokens expire after 15 minutes
- Refresh tokens are blacklisted on logout
- Access tokens have short expiration (15 minutes)

### Database Security
- Email field has unique constraint to prevent duplicates
- Sensitive tokens are cleared after use
- Timestamps track all account changes
- No sensitive data in logs

## Backup and Maintenance

### Regular Backups
```bash
# Daily PostgreSQL backup
pg_dump -h localhost -U postgres ecommerce_auth > backup_$(date +%Y%m%d).sql

# Redis backup (automatic with RDB snapshots)
redis-cli BGSAVE
```

### Cleanup Tasks
```sql
-- Remove expired reset tokens (run daily)
UPDATE users 
SET reset_token = NULL, reset_token_expires = NULL 
WHERE reset_token_expires < CURRENT_TIMESTAMP;

-- Remove old unverified accounts (run weekly)
DELETE FROM users 
WHERE is_verified = FALSE 
AND created_at < CURRENT_TIMESTAMP - INTERVAL '7 days';
```

### Performance Monitoring
```sql
-- Check user growth
SELECT DATE(created_at) as date, COUNT(*) as new_users
FROM users 
WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY DATE(created_at)
ORDER BY date;

-- Verification rates
SELECT 
  COUNT(*) as total_users,
  COUNT(CASE WHEN is_verified THEN 1 END) as verified_users,
  ROUND(COUNT(CASE WHEN is_verified THEN 1 END) * 100.0 / COUNT(*), 2) as verification_rate
FROM users;
```

## Connection Configuration

### PostgreSQL Connection
```javascript
// config/database.js
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'ecommerce_auth',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  max: 20, // Maximum connections
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

### Redis Connection
```javascript
// config/redis.js
const redis = require('redis');

const client = redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD,
  db: 0, // Database number
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
});
```

## Migration Scripts

### Initial Setup
```sql
-- Create database
CREATE DATABASE ecommerce_auth;

-- Create users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  is_verified BOOLEAN DEFAULT FALSE,
  verification_token VARCHAR(255),
  reset_token VARCHAR(255),
  reset_token_expires TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX users_verification_token_idx ON users(verification_token);
CREATE INDEX users_reset_token_idx ON users(reset_token);
CREATE INDEX users_created_at_idx ON users(created_at);
```

### Future Migrations
```sql
-- Example: Add user roles (future enhancement)
ALTER TABLE users ADD COLUMN role VARCHAR(50) DEFAULT 'user';
CREATE INDEX users_role_idx ON users(role);

-- Example: Add user profile fields
ALTER TABLE users ADD COLUMN phone VARCHAR(20);
ALTER TABLE users ADD COLUMN address TEXT;
ALTER TABLE users ADD COLUMN date_of_birth DATE;
```