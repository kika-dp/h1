# API Documentation

## Authentication Endpoints

Base URL: `http://localhost:5000/auth`

### POST /auth/register

Register a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "confirmPassword": "SecurePass123!"
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "SecurePass123!",
    "confirmPassword": "SecurePass123!"
  }'
```

**Response (201):**
```json
{
  "success": true,
  "message": "User registered successfully. Please check your email to verify your account.",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "is_verified": false,
    "created_at": "2024-01-15T10:30:00.000Z"
  }
}
```

**Error Responses:**
- `400` - Validation error (weak password, email already exists)
- `500` - Server error

---

### POST /auth/login

Authenticate user and receive JWT tokens.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123!",
  "rememberMe": true
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:5000/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123!",
    "rememberMe": true
  }'
```

**Response (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "is_verified": true
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error Responses:**
- `400` - Invalid credentials
- `401` - Email not verified
- `429` - Too many login attempts (rate limited)
- `500` - Server error

---

### POST /auth/refresh

Refresh access token using refresh token.

**cURL Example:**
```bash
curl -X POST http://localhost:5000/auth/refresh \
  -H "Content-Type: application/json" \
  -b cookies.txt
```

**Response (200):**
```json
{
  "success": true,
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error Responses:**
- `401` - Invalid or expired refresh token
- `500` - Server error

---

### POST /auth/logout

Logout user and blacklist refresh token.

**cURL Example:**
```bash
curl -X POST http://localhost:5000/auth/logout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -b cookies.txt
```

**Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

**Error Responses:**
- `401` - Invalid token
- `500` - Server error

---

### POST /auth/forgot-password

Request password reset email.

**Request Body:**
```json
{
  "email": "john@example.com"
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:5000/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com"
  }'
```

**Response (200):**
```json
{
  "success": true,
  "message": "Password reset email sent"
}
```

**Error Responses:**
- `400` - Invalid email format
- `404` - User not found
- `429` - Rate limited (3 requests per hour)
- `500` - Server error

---

### POST /auth/reset-password

Reset password using reset token.

**Request Body:**
```json
{
  "token": "reset-token-from-email",
  "password": "NewSecurePass123!",
  "confirmPassword": "NewSecurePass123!"
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:5000/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{
    "token": "reset-token-from-email",
    "password": "NewSecurePass123!",
    "confirmPassword": "NewSecurePass123!"
  }'
```

**Response (200):**
```json
{
  "success": true,
  "message": "Password reset successfully"
}
```

**Error Responses:**
- `400` - Invalid or expired token, password validation error
- `500` - Server error

---

### GET /auth/me

Get current user profile (protected route).

**cURL Example:**
```bash
curl -X GET http://localhost:5000/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Response (200):**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "is_verified": true,
    "created_at": "2024-01-15T10:30:00.000Z"
  }
}
```

**Error Responses:**
- `401` - Invalid or expired token
- `500` - Server error

---

### GET /auth/verify-email

Verify email address using verification token.

**Query Parameters:**
- `token` - Email verification token

**cURL Example:**
```bash
curl -X GET "http://localhost:5000/auth/verify-email?token=verification-token-from-email"
```

**Response (200):**
```json
{
  "success": true,
  "message": "Email verified successfully",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "is_verified": true
  }
}
```

**Error Responses:**
- `400` - Invalid or expired token
- `500` - Server error

---

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **Login attempts**: 5 attempts per 5 minutes per IP
- **General auth endpoints**: 20 requests per 15 minutes per IP  
- **Password reset**: 3 requests per hour per IP

When rate limited, you'll receive a `429` status code:

```json
{
  "success": false,
  "message": "Too many requests, please try again later.",
  "retryAfter": 300
}
```

## Authentication

Most endpoints require authentication via JWT tokens:

1. **Access Token**: Short-lived (15 minutes), sent in Authorization header
2. **Refresh Token**: Long-lived (7 days), sent as httpOnly cookie

**Authorization Header Format:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Password Requirements

Passwords must meet the following criteria:
- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 number  
- At least 1 special character (!@#$%^&*(),.?":{}|<>)

## Error Response Format

All error responses follow this format:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    {
      "field": "email",
      "message": "Email is required"
    }
  ]
}
```

## Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (authentication required)
- `404` - Not Found
- `429` - Too Many Requests (rate limited)
- `500` - Internal Server Error