CREATE TABLE public.home_posters (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  image_url text NOT NULL,
  title text NOT NULL DEFAULT '',
  link_url text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX home_posters_active_order_idx ON public.home_posters (is_active, sort_order);

GRANT SELECT ON public.home_posters TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.home_posters TO authenticated;
GRANT ALL ON public.home_posters TO service_role;

ALTER TABLE public.home_posters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active posters" ON public.home_posters
  FOR SELECT TO anon, authenticated USING (is_active = true);

CREATE POLICY "Admins can view all posters" ON public.home_posters
  FOR SELECT TO authenticated USING (public.is_admin_user(auth.uid()));

CREATE POLICY "Admins can add posters" ON public.home_posters
  FOR INSERT TO authenticated WITH CHECK (public.is_admin_user(auth.uid()));

CREATE POLICY "Admins can update posters" ON public.home_posters
  FOR UPDATE TO authenticated USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

CREATE POLICY "Admins can delete posters" ON public.home_posters
  FOR DELETE TO authenticated USING (public.is_admin_user(auth.uid()));

CREATE TRIGGER update_home_posters_updated_at BEFORE UPDATE ON public.home_posters
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();