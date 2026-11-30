/*
  # Bound what the public support form can write

  1. Problem
     `support_requests` accepts an insert from anyone (the public data-usage and
     account-deletion pages need that), but no column had a length or value
     limit. A crafted request could store megabytes of text per row, or any
     arbitrary request_type/status value, in the support inbox.

  2. Changes
     - Length limits: email <= 320, name <= 200, subject <= 300, message <= 5000.
     - Email must look like an address.
     - `request_type` restricted to the values the app sends:
       general_support, account_deletion, data_request, privacy.
     - `status` restricted to: pending, processing, completed, rejected.
     - Constraints are added NOT VALID-free (table is empty) and use IF NOT EXISTS
       guards so the migration is safe to re-run.

  3. Notes
     1. No column is dropped or retyped; only CHECK constraints are added.
     2. Legitimate submissions from both public forms stay well inside these bounds.
*/

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_requests_email_valid') THEN
    ALTER TABLE public.support_requests
      ADD CONSTRAINT support_requests_email_valid
      CHECK (email IS NULL OR (char_length(email) <= 320 AND email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_requests_name_len') THEN
    ALTER TABLE public.support_requests
      ADD CONSTRAINT support_requests_name_len
      CHECK (name IS NULL OR char_length(name) <= 200);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_requests_subject_len') THEN
    ALTER TABLE public.support_requests
      ADD CONSTRAINT support_requests_subject_len
      CHECK (subject IS NULL OR char_length(subject) <= 300);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_requests_message_len') THEN
    ALTER TABLE public.support_requests
      ADD CONSTRAINT support_requests_message_len
      CHECK (message IS NULL OR char_length(message) <= 5000);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_requests_type_allowed') THEN
    ALTER TABLE public.support_requests
      ADD CONSTRAINT support_requests_type_allowed
      CHECK (request_type IN ('general_support', 'account_deletion', 'data_request', 'privacy'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_requests_status_allowed') THEN
    ALTER TABLE public.support_requests
      ADD CONSTRAINT support_requests_status_allowed
      CHECK (status IS NULL OR status IN ('pending', 'processing', 'completed', 'rejected'));
  END IF;
END $$;
