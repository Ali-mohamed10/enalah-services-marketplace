# Automated Payout System Documentation

## Overview

This is a complete automated payout system integrated with PayTabs Sandbox API. The system processes withdrawal requests from sellers, deducts platform fees, and executes payouts through PayTabs.

## Architecture

### File Structure

```
backend-marketplace/
├── api/
│   └── payout.js              # Vercel Serverless Function endpoint
├── services/
│   ├── paytabsService.js       # PayTabs API integration (updated)
│   └── notificationService.js # Notification creation service
├── utils/
│   ├── validation.js          # Request validation utilities
│   ├── idempotency.js         # Duplicate request prevention
│   ├── errorHandler.js        # Centralized error handling
│   ├── logger.js              # Payout logging utility
│   └── axiosWrapper.js        # Safe HTTP request wrapper
└── firestore.js               # Firestore configuration
```

## Environment Variables

Add these to your `.env` file:

```env
# PayTabs Configuration
PAYTABS_PROFILE_ID=your_profile_id
PAYTABS_SERVER_KEY=your_server_key
PAYTABS_PAYOUT_ENDPOINT=https://secure.paytabs.com/sandbox/payout

# Server Security
SERVER_SECRET_KEY=your_secret_key_for_server_to_server_auth

# Admin Configuration
ADMIN_USER_ID=admin_user_id_in_firestore

# Existing variables
BACKEND_URL=your_backend_url
FRONTEND_URL=your_frontend_url
```

## API Endpoint

### POST `/api/payout`

Processes a withdrawal request and executes automatic payout.

#### Request Headers

```
Content-Type: application/json
X-Server-Key: your_server_secret_key
# OR
Authorization: your_server_secret_key
```

**Important**: This endpoint only accepts server-to-server requests. Direct client requests are blocked.

#### Request Body

```json
{
  "withdrawId": "withdraw_1234567890",
  "sellerId": "seller_user_id",
  "amount": 120,
  "sellerBankInfo": {
    "fullName": "Ahmed Mohamed",
    "iban": "EG123456789012345678901234",
    "bankName": "National Bank of Egypt",
    "country": "EG"
  }
}
```

#### Response (Success - 200)

```json
{
  "success": true,
  "message": "Payout processed successfully",
  "data": {
    "withdrawId": "withdraw_1234567890",
    "sellerId": "seller_user_id",
    "grossAmount": 120,
    "platformFee": 12,
    "netAmount": 108,
    "tranRef": "TXN123456789",
    "status": "approved",
    "approvedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

#### Response (Error - 400)

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      "amount must be a positive number"
    ]
  }
}
```

#### Response (Error - 403)

```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Direct client requests are not allowed. This endpoint requires server-to-server authentication."
  }
}
```

## Features

### 1. Validation
- Validates all required fields
- Validates IBAN format
- Validates amount (minimum 10 EGP)
- Validates country code format

### 2. Idempotency
- Prevents duplicate payouts using `withdrawId`
- Returns existing result if request was already processed
- Handles retry scenarios for failed requests

### 3. Balance Verification
- Checks seller wallet balance before processing
- Ensures sufficient funds are available
- Returns clear error if balance is insufficient

### 4. Platform Fee
- Automatically deducts 10% platform fee
- Calculates net payout amount
- Transparent fee breakdown in response

### 5. PayTabs Integration
- Integrates with PayTabs Sandbox Payout API
- Handles API errors gracefully
- Stores transaction references

### 6. Firestore Updates
- Creates withdrawal request record
- Updates seller wallet balance
- Logs payout operations
- Creates notifications

### 7. Notifications
- Seller notification: "تم تحويل مبلغ السحب إلى حسابك البنكي."
- Admin notification: "تم تنفيذ عملية سحب رصيد للبائع بمبلغ <amount>."

## Firestore Collections

### `withdrawRequests/{withdrawId}`

```javascript
{
  withdrawId: "withdraw_1234567890",
  sellerId: "seller_user_id",
  grossAmount: 120,
  platformFee: 12,
  netAmount: 108,
  sellerBankInfo: {
    fullName: "Ahmed Mohamed",
    iban: "EG123456789012345678901234",
    bankName: "National Bank of Egypt",
    country: "EG"
  },
  status: "approved", // pending | approved | failed
  tranRef: "TXN123456789",
  approvedAt: Timestamp,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### `walletBalances/{sellerId}` (New Structure)

```javascript
{
  balance: 500.00, // Updated after successful payout
  updatedAt: Timestamp
}
```

**Note**: The system also supports the legacy `users/{sellerId}` structure with a `wallet` field for backward compatibility.

### `payoutLogs/{logId}`

```javascript
{
  logId: "log_1234567890_abc123",
  operation: "payout_completed",
  withdrawId: "withdraw_1234567890",
  sellerId: "seller_user_id",
  grossAmount: 120,
  platformFee: 12,
  netAmount: 108,
  tranRef: "TXN123456789",
  timestamp: Timestamp
}
```

### `notifications/{notificationId}`

```javascript
{
  id: "notif_1234567890_abc123",
  userId: "seller_user_id",
  type: "payout",
  amount: 108,
  withdrawId: "withdraw_1234567890",
  message: "تم تحويل مبلغ السحب إلى حسابك البنكي.",
  title: "تم تنفيذ عملية السحب",
  read: false,
  createdAt: Timestamp
}
```

## Usage Example

### From Frontend (via your backend server)

```javascript
// In your backend server (not directly from client)
const response = await fetch(`${BACKEND_URL}/api/payout`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Server-Key': process.env.SERVER_SECRET_KEY
  },
  body: JSON.stringify({
    withdrawId: `withdraw_${Date.now()}_${sellerId}`,
    sellerId: sellerId,
    amount: 120,
    sellerBankInfo: {
      fullName: "Ahmed Mohamed",
      iban: "EG123456789012345678901234",
      bankName: "National Bank of Egypt",
      country: "EG"
    }
  })
});

const result = await response.json();
```

### Error Handling

```javascript
try {
  const response = await fetch(`${BACKEND_URL}/api/payout`, { ... });
  const result = await response.json();
  
  if (!result.success) {
    switch (result.error.code) {
      case 'VALIDATION_ERROR':
        console.error('Validation failed:', result.error.details);
        break;
      case 'INSUFFICIENT_BALANCE':
        console.error('Insufficient balance:', result.error.currentBalance);
        break;
      case 'FORBIDDEN':
        console.error('Authentication required');
        break;
      default:
        console.error('Payout failed:', result.error.message);
    }
  }
} catch (error) {
  console.error('Request failed:', error);
}
```

## Testing

### Test Request

```bash
curl -X POST https://your-vercel-app.vercel.app/api/payout \
  -H "Content-Type: application/json" \
  -H "X-Server-Key: your_server_secret_key" \
  -d '{
    "withdrawId": "test_withdraw_123",
    "sellerId": "test_seller_id",
    "amount": 100,
    "sellerBankInfo": {
      "fullName": "Test Seller",
      "iban": "EG123456789012345678901234",
      "bankName": "Test Bank",
      "country": "EG"
    }
  }'
```

## Security Considerations

1. **Server-to-Server Only**: The endpoint blocks direct client requests
2. **Idempotency**: Prevents duplicate payouts
3. **Balance Verification**: Ensures sufficient funds before processing
4. **Error Logging**: All errors are logged for audit purposes
5. **Transaction References**: All payouts are tracked with unique references

## Deployment

The system is ready for deployment on Vercel:

1. Push code to your repository
2. Connect to Vercel
3. Set environment variables in Vercel dashboard
4. Deploy

The `/api/payout` endpoint will be automatically available as a serverless function.

## Notes

- Platform fee is fixed at 10% (configurable in `api/payout.js`)
- Minimum withdrawal amount is 10 EGP (configurable in `utils/validation.js`)
- All amounts are in EGP
- PayTabs Sandbox endpoint is used for testing
- Switch to production endpoint by updating `PAYTABS_PAYOUT_ENDPOINT` environment variable

