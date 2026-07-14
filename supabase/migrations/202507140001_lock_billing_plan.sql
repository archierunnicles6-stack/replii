-- Prevent clients from spoofing subscription entitlements via profiles.plan
-- or embedding plan inside app_state. Service role (webhooks / sync API) bypasses RLS.

CREATE OR REPLACE FUNCTION public.protect_billing_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Authenticated users (including anon JWT) must not change billing fields.
  -- Service role connections typically have auth.uid() IS NULL.
  IF auth.uid() IS NOT NULL THEN
    NEW.plan := OLD.plan;
    NEW.stripe_customer_id := OLD.stripe_customer_id;
    NEW.stripe_subscription_id := OLD.stripe_subscription_id;

    -- Strip entitlement fields from client-written app_state blobs.
    IF NEW.app_state IS NOT NULL AND jsonb_typeof(NEW.app_state) = 'object' THEN
      NEW.app_state := NEW.app_state - 'plan';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_billing_columns ON public.profiles;
CREATE TRIGGER protect_billing_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_billing_columns();
