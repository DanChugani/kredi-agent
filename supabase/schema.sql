-- Kredi Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users (borrowers)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(255),
  phone_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User profiles (from onboarding)
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  work_type VARCHAR(255),
  weekly_income_estimate DECIMAL(10,2),
  income_variability VARCHAR(50), -- 'stable', 'variable', 'seasonal'
  past_repayment_issues BOOLEAN DEFAULT FALSE,
  repayment_method VARCHAR(50), -- 'bank', 'wallet', 'cash'
  onboarding_responses JSONB, -- Full conversation stored
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Trust scores
CREATE TABLE trust_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  score INTEGER DEFAULT 100, -- 0-1000 scale
  credit_limit DECIMAL(10,2) DEFAULT 10.00,
  total_loans INTEGER DEFAULT 0,
  successful_repayments INTEGER DEFAULT 0,
  late_repayments INTEGER DEFAULT 0,
  defaults INTEGER DEFAULT 0,
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Merchants
CREATE TABLE merchants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name VARCHAR(255) NOT NULL,
  owner_name VARCHAR(255),
  phone VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(255),
  wallet_id VARCHAR(255), -- Circle wallet ID
  wallet_address VARCHAR(255), -- Arc address
  is_verified BOOLEAN DEFAULT FALSE,
  signup_qr_code TEXT, -- Unique signup QR for this merchant
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Invoices
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID REFERENCES merchants(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  description VARCHAR(255),
  status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'paid', 'expired', 'cancelled'
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Loans
CREATE TABLE loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  merchant_id UUID REFERENCES merchants(id),
  invoice_id UUID REFERENCES invoices(id),
  principal DECIMAL(10,2) NOT NULL,
  fee DECIMAL(10,2) NOT NULL,
  total_due DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'active', -- 'active', 'repaid', 'overdue', 'defaulted'
  due_date DATE NOT NULL,
  tx_hash VARCHAR(255), -- Arc transaction hash
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  repaid_at TIMESTAMP WITH TIME ZONE
);

-- Repayments
CREATE TABLE repayments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id UUID REFERENCES loans(id),
  amount DECIMAL(10,2) NOT NULL,
  method VARCHAR(20) NOT NULL, -- 'bank', 'wallet', 'cash'
  confirmed_by UUID REFERENCES merchants(id), -- For cash repayments
  confirmed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- OTP codes for authentication (temporary storage)
CREATE TABLE otp_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) NOT NULL,
  code VARCHAR(6) NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_invoices_merchant ON invoices(merchant_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_loans_user ON loans(user_id);
CREATE INDEX idx_loans_status ON loans(status);
CREATE INDEX idx_loans_due_date ON loans(due_date);
CREATE INDEX idx_otp_phone ON otp_codes(phone);
CREATE INDEX idx_otp_expires ON otp_codes(expires_at);

-- Row Level Security Policies

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE repayments ENABLE ROW LEVEL SECURITY;
ALTER TABLE otp_codes ENABLE ROW LEVEL SECURITY;

-- For the hackathon, we'll use service role key which bypasses RLS
-- In production, you'd want to set up proper policies like:
-- CREATE POLICY "Users can view own data" ON users FOR SELECT USING (auth.uid() = id);

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to clean up expired OTPs
CREATE OR REPLACE FUNCTION cleanup_expired_otps()
RETURNS void AS $$
BEGIN
    DELETE FROM otp_codes WHERE expires_at < NOW();
END;
$$ language 'plpgsql';

-- Sample data for demo (uncomment to use)
/*
-- Demo merchant
INSERT INTO merchants (id, business_name, phone, email, wallet_id, wallet_address)
VALUES (
  'demo-merchant-001',
  'Demo Corner Store',
  '+1234567890',
  'demo@example.com',
  'YOUR_CIRCLE_WALLET_ID',
  'YOUR_ARC_ADDRESS'
);
*/
