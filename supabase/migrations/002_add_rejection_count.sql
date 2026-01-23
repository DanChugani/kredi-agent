-- Kredi Schema Migration - Add rejection_count
-- Run this on existing database to add the rejection_count column to trust_scores

ALTER TABLE trust_scores ADD COLUMN IF NOT EXISTS rejection_count INTEGER DEFAULT 0;
