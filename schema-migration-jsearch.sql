-- Migration: Add 'jsearch' to opportunities source constraint
-- Date: 2026-11-28
-- Purpose: Enable OpenWebNinja JSearch API integration
-- Safe to rerun: Uses IF EXISTS/IF NOT EXISTS patterns

-- Step 1: Drop the existing constraint (safe to rerun)
ALTER TABLE opportunities DROP CONSTRAINT IF EXISTS opportunities_source_check;

-- Step 2: Add the new constraint including 'jsearch'
-- Preserves all existing sources: linkedin, wellfound, yc, telegram, career_page, hackathon, fellowship, competition
-- Adds new source: jsearch
ALTER TABLE opportunities ADD CONSTRAINT opportunities_source_check 
  CHECK (source IN (
    'linkedin', 
    'wellfound', 
    'yc', 
    'telegram', 
    'career_page', 
    'hackathon', 
    'fellowship', 
    'competition',
    'jsearch'
  ));

-- Step 3: Verify the constraint was updated
SELECT conname, pg_get_constraintdef(oid) 
FROM pg_constraint 
WHERE conname = 'opportunities_source_check';

-- Expected output should show all 9 source values including 'jsearch'
