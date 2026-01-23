-- Add country and currency to user_profiles table
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS country VARCHAR(2),
ADD COLUMN IF NOT EXISTS currency VARCHAR(3);
