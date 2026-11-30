/*
  # Restrict Data API grants to the verbs and roles each table actually uses

  1. Problem
     Every table and view in the public schema granted SELECT, INSERT, UPDATE and
     DELETE to BOTH `anon` and `authenticated`, including billing tables and the
     support inbox, even though no policy allows those roles to write them. Row
     level security was the only thing standing between a crafted request and
     those tables, leaving no second line of defence.

  2. Changes (privileges only, no data or schema is touched)
     - Revoke all privileges on every public table/view from `anon`, then grant
       back only INSERT on `support_requests` (its one anon policy).
     - Narrow `authenticated` to the verbs backed by a policy:
       - families, family_members, family_points, family_achievements: full CRUD
       - scan_history: SELECT, INSERT (no update/delete policy exists)
       - subscriptions, stripe_customers, stripe_subscriptions, stripe_orders,
         and both stripe_user_* views: SELECT only
       - support_requests: INSERT only (no read policy exists)
       - profiles: left as previously restricted (SELECT plus column-level
         INSERT/UPDATE), with DELETE revoked since no delete policy exists
     - `service_role` keeps the access the edge functions rely on.

  3. Notes
     1. No feature loses access: every grant removed here had no matching policy,
        so those requests already failed.
     2. RLS still decides which rows; these grants decide which verbs are reachable.
*/

-- anon: no policy anywhere except inserting a support request
REVOKE ALL ON public.families FROM anon;
REVOKE ALL ON public.family_members FROM anon;
REVOKE ALL ON public.family_points FROM anon;
REVOKE ALL ON public.family_achievements FROM anon;
REVOKE ALL ON public.scan_history FROM anon;
REVOKE ALL ON public.subscriptions FROM anon;
REVOKE ALL ON public.stripe_customers FROM anon;
REVOKE ALL ON public.stripe_subscriptions FROM anon;
REVOKE ALL ON public.stripe_orders FROM anon;
REVOKE ALL ON public.support_requests FROM anon;
REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.stripe_user_orders FROM anon;
REVOKE ALL ON public.stripe_user_subscriptions FROM anon;

GRANT INSERT ON public.support_requests TO anon;

-- authenticated: only the verbs each table has a policy for
REVOKE ALL ON public.families FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.families TO authenticated;

REVOKE ALL ON public.family_members FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_members TO authenticated;

REVOKE ALL ON public.family_points FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_points TO authenticated;

REVOKE ALL ON public.family_achievements FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_achievements TO authenticated;

REVOKE ALL ON public.scan_history FROM authenticated;
GRANT SELECT, INSERT ON public.scan_history TO authenticated;

REVOKE ALL ON public.subscriptions FROM authenticated;
GRANT SELECT ON public.subscriptions TO authenticated;

REVOKE ALL ON public.stripe_customers FROM authenticated;
GRANT SELECT ON public.stripe_customers TO authenticated;

REVOKE ALL ON public.stripe_subscriptions FROM authenticated;
GRANT SELECT ON public.stripe_subscriptions TO authenticated;

REVOKE ALL ON public.stripe_orders FROM authenticated;
GRANT SELECT ON public.stripe_orders TO authenticated;

REVOKE ALL ON public.stripe_user_orders FROM authenticated;
GRANT SELECT ON public.stripe_user_orders TO authenticated;

REVOKE ALL ON public.stripe_user_subscriptions FROM authenticated;
GRANT SELECT ON public.stripe_user_subscriptions TO authenticated;

REVOKE ALL ON public.support_requests FROM authenticated;
GRANT INSERT ON public.support_requests TO authenticated;

-- profiles: keep the previously applied column-level write restriction,
-- re-stated here so the end state is explicit, and drop DELETE.
REVOKE ALL ON public.profiles FROM authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (display_name, role, avatar_emoji) ON public.profiles TO authenticated;
GRANT INSERT (id, display_name, role, avatar_emoji) ON public.profiles TO authenticated;
