-- Function to increment rejection count atomically
CREATE OR REPLACE FUNCTION increment_rejection_count(user_id_param UUID)
RETURNS void AS $$
BEGIN
  UPDATE trust_scores
  SET rejection_count = COALESCE(rejection_count, 0) + 1,
      last_updated = NOW()
  WHERE user_id = user_id_param;
END;
$$ LANGUAGE plpgsql;
