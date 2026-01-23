-- Kredi Schema Migration - Add name field
-- Run this on existing database to add the name column

-- Add name column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS name VARCHAR(255);
