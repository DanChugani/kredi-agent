-- Demo Seed Script for Kredi
-- Run this after setting up your Supabase project to create demo data

-- Demo Merchant: Corner Store Demo
INSERT INTO merchants (id, phone, business_name, owner_name, wallet_id, wallet_address, is_verified, created_at)
VALUES (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    '+15551234567',
    'Corner Store Demo',
    'Demo Owner',
    '7c6eb308-9172-5c55-a798-1b7bdf72fcd0',
    '0xe85bd83b15406cc30cd6d71627de297322fb53f0',
    true,
    NOW()
) ON CONFLICT (id) DO UPDATE SET
    owner_name = EXCLUDED.owner_name,
    wallet_id = EXCLUDED.wallet_id,
    wallet_address = EXCLUDED.wallet_address,
    is_verified = EXCLUDED.is_verified;

-- Demo User: Test User
INSERT INTO users (id, phone, phone_verified, created_at)
VALUES (
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380b22',
    '+15559876543',
    true,
    NOW()
) ON CONFLICT (id) DO NOTHING;

-- Demo User Profile
INSERT INTO user_profiles (id, user_id, work_type, weekly_income_estimate, income_variability, past_repayment_issues, repayment_method, created_at)
VALUES (
    gen_random_uuid(),
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380b22',
    'Street vendor',
    50,
    'variable',
    false,
    'cash',
    NOW()
) ON CONFLICT (user_id) DO NOTHING;

-- Demo Trust Score (starting position)
INSERT INTO trust_scores (id, user_id, score, credit_limit, total_loans, successful_repayments, late_repayments, defaults, last_updated)
VALUES (
    gen_random_uuid(),
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380b22',
    500,
    10.00,
    0,
    0,
    0,
    0,
    NOW()
) ON CONFLICT (user_id) DO NOTHING;

-- Demo Invoice (pending - for testing payment flow)
INSERT INTO invoices (id, merchant_id, amount, description, status, expires_at, created_at)
VALUES (
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c33',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    5.00,
    'Demo purchase - snacks',
    'pending',
    NOW() + INTERVAL '1 hour',
    NOW()
) ON CONFLICT (id) DO NOTHING;

-- Print summary
DO $$
BEGIN
    RAISE NOTICE 'Demo data seeded successfully!';
    RAISE NOTICE '---';
    RAISE NOTICE 'Demo Merchant: Corner Store Demo (ID: a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11)';
    RAISE NOTICE 'Demo User: +15559876543 (ID: b0eebc99-9c0b-4ef8-bb6d-6bb9bd380b22)';
    RAISE NOTICE 'Demo Invoice: $5.00 (ID: c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c33)';
    RAISE NOTICE '---';
    RAISE NOTICE 'Test payment flow: /pay/c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c33';
END $$;
