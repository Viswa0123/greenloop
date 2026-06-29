-- Drop the unique constraint on user_id for delivery_partners (one user can manage multiple partner entries for demo)
ALTER TABLE public.delivery_partners DROP CONSTRAINT IF EXISTS delivery_partners_user_id_key;

-- Make user_id nullable for demo purposes (partners created by admin)
ALTER TABLE public.delivery_partners ALTER COLUMN user_id DROP NOT NULL;