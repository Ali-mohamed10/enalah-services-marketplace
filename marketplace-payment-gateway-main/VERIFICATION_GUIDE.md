# Email Verification System (Vercel Functions)

## Overview

Secure email verification using SendGrid and standalone Vercel Serverless Functions.

## Files

- `/api/send-email-verification.js`: Trigger verification email.
- `/api/verify-email.js`: Process the verification token.
- `/utils/email.js`: Sending logic with Arabic/English templates.

## Firestore Structure

1. **`emailVerifications/{token}`**:
   - `userId`: String
   - `email`: String
   - `expiresAt`: Timestamp
   - `used`: Boolean
2. **`users/{userId}`**:
   - `emailVerified`: Boolean

## API Endpoints

### 1. Send Verification

**URL**: `POST /api/send-email-verification`
**Body**:

```json
{
  "userId": "123",
  "email": "user@example.com"
}
```

### 2. Verify Token

**URL**: `GET /api/verify-email?token=XXXX`
**Response**: JSON Success or Error.

## Environment Variables

- `SENDGRID_API_KEY`: Required
- `FRONTEND_URL`: Used to build the link (e.g., `https://enalink.sa`)
