/*
# Restrict client writes to the profiles table to safe columns

1. Problem
   Any signed-in user could change their own `profiles.family_id` (or create a
   profile already pointing at another family). Because every family table's RLS
   policy authorizes through `profiles.family_id`, this granted full read, write
   and delete access to another family's members, health details and receipt history.

2. Security changes
   - Revoke table-wide INSERT/UPDATE on `public.profiles` from `anon` and `authenticated`.
   - Re-grant UPDATE only on (display_name, role, avatar_emoji) to `authenticated`.
   - Re-grant INSERT only on (id, display_name, role, avatar_emoji) to `authenticated`.
   - SELECT and DELETE behaviour is unchanged, and all existing RLS policies remain.

3. Notes
   1. `family_id` is set at signup by the SECURITY DEFINER trigger `handle_new_user`,
      which is unaffected by role grants, so account creation keeps working.
   2. No client code writes `profiles`, so no application feature relies on the
      wider grant that is being removed.
*/

REVOKE INSERT, UPDATE ON public.profiles FROM anon;
REVOKE INSERT, UPDATE ON public.profiles FROM authenticated;

GRANT UPDATE (display_name, role, avatar_emoji) ON public.profiles TO authenticated;
GRANT INSERT (id, display_name, role, avatar_emoji) ON public.profiles TO authenticated;
