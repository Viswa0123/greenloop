-- Create enum for user roles
CREATE TYPE public.user_role AS ENUM ('user', 'admin', 'delivery_partner');

-- Create enum for pickup status
CREATE TYPE public.pickup_status AS ENUM ('pending', 'accepted', 'picked', 'delivered', 'cancelled');

-- Create enum for waste type
CREATE TYPE public.waste_type AS ENUM ('plastic', 'paper', 'glass', 'metal', 'organic', 'e_waste', 'mixed');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  address TEXT,
  city TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create user_roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role user_role NOT NULL DEFAULT 'user',
  UNIQUE(user_id, role)
);

-- Create delivery_partners table
CREATE TABLE public.delivery_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  service_area TEXT,
  vehicle_type TEXT,
  license_number TEXT,
  is_online BOOLEAN DEFAULT false,
  total_pickups_completed INTEGER DEFAULT 0,
  rating DECIMAL(3,2) DEFAULT 5.00,
  notification_preferences JSONB DEFAULT '{"push": true, "email": true, "sms": false}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create recycling_companies table
CREATE TABLE public.recycling_companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT,
  contact_phone TEXT,
  waste_types waste_type[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create pickups table
CREATE TABLE public.pickups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pickup_id TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  delivery_partner_id UUID REFERENCES delivery_partners(id) ON DELETE SET NULL,
  recycling_company_id UUID REFERENCES recycling_companies(id) ON DELETE SET NULL,
  address TEXT NOT NULL,
  city TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  waste_type waste_type NOT NULL,
  estimated_weight DECIMAL(10,2),
  actual_weight DECIMAL(10,2),
  status pickup_status DEFAULT 'pending',
  scheduled_date DATE,
  scheduled_time_slot TEXT,
  picked_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  delivery_notes TEXT,
  issue_reported TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recycling_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pickups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Security definer function for role checking
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role user_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function to get current user's roles
CREATE OR REPLACE FUNCTION public.get_user_roles()
RETURNS SETOF user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = auth.uid()
$$;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- User roles policies (read only for users, only admins can modify)
CREATE POLICY "Users can view own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

-- Delivery partners policies
CREATE POLICY "Delivery partners can view own record"
  ON public.delivery_partners FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Delivery partners can update own record"
  ON public.delivery_partners FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all delivery partners"
  ON public.delivery_partners FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Recycling companies policies (public read)
CREATE POLICY "Anyone can view recycling companies"
  ON public.recycling_companies FOR SELECT
  TO authenticated
  USING (true);

-- Pickups policies
CREATE POLICY "Users can view own pickups"
  ON public.pickups FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Delivery partners can view assigned pickups"
  ON public.pickups FOR SELECT
  USING (
    delivery_partner_id IN (
      SELECT id FROM public.delivery_partners WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Delivery partners can update assigned pickups"
  ON public.pickups FOR UPDATE
  USING (
    delivery_partner_id IN (
      SELECT id FROM public.delivery_partners WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all pickups"
  ON public.pickups FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all pickups"
  ON public.pickups FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can create pickups"
  ON public.pickups FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Notifications policies
CREATE POLICY "Users can view own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id);

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  
  -- Default role is 'user'
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  RETURN NEW;
END;
$$;

-- Trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_delivery_partners_updated_at
  BEFORE UPDATE ON public.delivery_partners
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_pickups_updated_at
  BEFORE UPDATE ON public.pickups
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for pickups table
ALTER PUBLICATION supabase_realtime ADD TABLE public.pickups;

-- Generate pickup_id function
CREATE OR REPLACE FUNCTION public.generate_pickup_id()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.pickup_id = 'GL-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(FLOOR(RANDOM() * 10000)::TEXT, 4, '0');
  RETURN NEW;
END;
$$;

CREATE TRIGGER generate_pickup_id_trigger
  BEFORE INSERT ON public.pickups
  FOR EACH ROW EXECUTE FUNCTION public.generate_pickup_id();