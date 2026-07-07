
-- Roles enum + table
CREATE TYPE public.app_role AS ENUM ('admin', 'doctor', 'worker');

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','doctor'));
$$;

-- Workers (patients)
CREATE TABLE public.workers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  health_id TEXT NOT NULL UNIQUE DEFAULT ('MHR-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  date_of_birth DATE,
  gender TEXT,
  nationality TEXT,
  phone TEXT,
  blood_group TEXT,
  allergies TEXT,
  chronic_conditions TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  employer TEXT,
  occupation TEXT,
  address TEXT,
  photo_url TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workers TO authenticated;
GRANT ALL ON public.workers TO service_role;
ALTER TABLE public.workers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read all workers" ON public.workers FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "Worker reads own" ON public.workers FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Staff insert workers" ON public.workers FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff update workers" ON public.workers FOR UPDATE TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "Admin delete workers" ON public.workers FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- Visits
CREATE TABLE public.visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id UUID NOT NULL REFERENCES public.workers(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES auth.users(id),
  visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
  chief_complaint TEXT,
  diagnosis TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.visits TO authenticated;
GRANT ALL ON public.visits TO service_role;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read visits" ON public.visits FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "Worker reads own visits" ON public.visits FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.workers w WHERE w.id = visits.worker_id AND w.user_id = auth.uid()));
CREATE POLICY "Staff insert visits" ON public.visits FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff update visits" ON public.visits FOR UPDATE TO authenticated USING (public.is_staff(auth.uid()));

-- Prescriptions
CREATE TABLE public.prescriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id UUID NOT NULL REFERENCES public.visits(id) ON DELETE CASCADE,
  medication TEXT NOT NULL,
  dosage TEXT,
  frequency TEXT,
  duration TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.prescriptions TO authenticated;
GRANT ALL ON public.prescriptions TO service_role;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read rx" ON public.prescriptions FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "Worker reads own rx" ON public.prescriptions FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.visits v JOIN public.workers w ON w.id = v.worker_id WHERE v.id = prescriptions.visit_id AND w.user_id = auth.uid()));
CREATE POLICY "Staff insert rx" ON public.prescriptions FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff update rx" ON public.prescriptions FOR UPDATE TO authenticated USING (public.is_staff(auth.uid()));

-- Vaccinations
CREATE TABLE public.vaccinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id UUID NOT NULL REFERENCES public.workers(id) ON DELETE CASCADE,
  vaccine_name TEXT NOT NULL,
  dose_number INT,
  administered_date DATE,
  next_due_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vaccinations TO authenticated;
GRANT ALL ON public.vaccinations TO service_role;
ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read vacc" ON public.vaccinations FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "Worker reads own vacc" ON public.vaccinations FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.workers w WHERE w.id = vaccinations.worker_id AND w.user_id = auth.uid()));
CREATE POLICY "Staff insert vacc" ON public.vaccinations FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff update vacc" ON public.vaccinations FOR UPDATE TO authenticated USING (public.is_staff(auth.uid()));

-- Signup trigger: create profile + assign role from metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  chosen_role public.app_role;
BEGIN
  INSERT INTO public.profiles (id, full_name, phone)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name',''), COALESCE(NEW.raw_user_meta_data->>'phone',''));

  chosen_role := CASE
    WHEN NEW.raw_user_meta_data->>'role' = 'doctor' THEN 'doctor'::public.app_role
    WHEN NEW.raw_user_meta_data->>'role' = 'admin'  THEN 'admin'::public.app_role
    ELSE 'worker'::public.app_role
  END;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, chosen_role);

  -- Auto-link worker record when a worker signs up
  IF chosen_role = 'worker' THEN
    INSERT INTO public.workers (user_id, full_name, phone, created_by)
    VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name','New Worker'), NEW.raw_user_meta_data->>'phone', NEW.id);
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER workers_updated BEFORE UPDATE ON public.workers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
