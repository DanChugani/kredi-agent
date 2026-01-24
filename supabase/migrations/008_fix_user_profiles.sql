-- Combined migration to fix user_profiles table for update-profile API
-- Run this in Supabase SQL Editor to fix the 500 error

-- Add country column if missing
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS country VARCHAR(100);

-- Add currency column if missing
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS currency VARCHAR(10);

-- Add updated_at column if missing
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Verify columns exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
AND column_name IN ('country', 'currency', 'updated_at');
