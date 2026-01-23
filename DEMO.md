# Kredi Agent - Demo Guide

## Quick Start

### 1. Set Up Environment

Copy the example env file and fill in your credentials:

```bash
cp .env.example .env.local
```

Required credentials:
- **Supabase**: Create project at [supabase.com](https://supabase.com), get URL and keys
- **Gemini**: Get API key from [Google AI Studio](https://aistudio.google.com)
- **Circle** (optional): Set up at [Circle Console](https://console.circle.com) for real USDC transfers

### 2. Set Up Database

Run the schema in Supabase SQL Editor:
```sql
-- Copy contents of supabase/schema.sql
```

Then seed demo data:
```sql
-- Copy contents of supabase/seed.sql
```

### 3. Run Development Server

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Demo Flow

### User Journey

1. **Landing Page** (`/`)
   - Click "Get Started" to begin onboarding

2. **Phone Verification** (`/onboard`)
   - Enter any phone number
   - Check console for OTP (logged for demo)
   - Enter OTP to verify

3. **AI Onboarding Chat**
   - Chat with Kredi AI about your work and income
   - AI assigns initial credit limit (max $10)
   - Celebrates completion

4. **Dashboard** (`/dashboard`)
   - View available credit
   - See trust score and level
   - Scan QR to pay

5. **Payment Flow** (`/pay/{invoiceId}`)
   - Scan merchant QR or visit directly
   - Review payment details and fees
   - Approve to create loan

### Merchant Journey

1. **Merchant Login** (`/merchant/login`)
   - Enter phone, verify OTP
   - Access merchant dashboard

2. **Create Invoice** (`/merchant/invoice/new`)
   - Enter amount and description
   - Generate QR code
   - Wait for payment

3. **Confirm Repayments** (`/merchant/repayments`)
   - View pending cash repayments
   - Confirm when customer pays cash
   - Updates customer's trust score

---

## Test Scenarios

### Scenario 1: First-Time User
1. Complete onboarding → Get $10 limit
2. Scan QR for $5 purchase → Approved
3. Return to merchant, pay cash
4. Merchant confirms → Trust score increases
5. Credit limit grows to $15

### Scenario 2: Payment Rejection
1. Try to pay more than credit limit
2. AI explains why rejected
3. Suggests repaying existing loans

### Scenario 3: Late Payment Impact
1. Loan goes overdue (after due date)
2. Trust score decreases
3. Credit limit may be reduced

---

## Key URLs

| URL | Description |
|-----|-------------|
| `/` | Landing page |
| `/onboard` | User onboarding |
| `/dashboard` | User dashboard |
| `/scan` | QR code scanner |
| `/pay/{id}` | Payment page |
| `/merchant/login` | Merchant login |
| `/merchant/dashboard` | Merchant dashboard |
| `/merchant/invoice/new` | Create invoice |
| `/merchant/repayments` | Confirm repayments |

---

## API Endpoints

```bash
# Send OTP
curl -X POST http://localhost:3000/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567"}'

# Verify OTP
curl -X POST http://localhost:3000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567", "otp": "123456"}'

# Create Invoice
curl -X POST http://localhost:3000/api/invoice/create \
  -H "Content-Type: application/json" \
  -d '{"merchantId": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11", "amount": 5.00}'

# Process Payment
curl -X POST http://localhost:3000/api/payment/process \
  -H "Content-Type: application/json" \
  -d '{"userId": "b0eebc99-9c0b-4ef8-bb6d-6bb9bd380b22", "invoiceId": "c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c33"}'
```

---

## Troubleshooting

### "Supabase URL not configured"
Make sure `.env.local` has:
```
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### OTP not working
For demo, OTP is logged to console. Check terminal output.

### Circle transfers failing
Without Circle credentials, payments are mocked. Add credentials for real USDC transfers.

---

## Architecture

```
User App                    Merchant App
    │                            │
    ▼                            ▼
┌─────────┐               ┌─────────────┐
│ Onboard │               │ Create QR   │
│ (Gemini)│               │ Invoice     │
└────┬────┘               └──────┬──────┘
     │                           │
     ▼                           ▼
┌─────────┐               ┌─────────────┐
│  Scan   │──────────────▶│  Payment    │
│   QR    │               │  Process    │
└────┬────┘               └──────┬──────┘
     │                           │
     ▼                           ▼
┌─────────┐               ┌─────────────┐
│ Approve │               │ USDC via    │
│ Payment │◀──────────────│ Circle      │
└────┬────┘               └──────┬──────┘
     │                           │
     ▼                           ▼
┌─────────┐               ┌─────────────┐
│  Repay  │──────────────▶│ Confirm     │
│  Cash   │               │ Repayment   │
└─────────┘               └─────────────┘
```
