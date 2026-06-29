-- Create enums for status and roles
CREATE TYPE public.user_role AS ENUM ('user', 'admin', 'delivery_partner');
CREATE TYPE public.pickup_status AS ENUM ('pending', 'assigned', 'picked', 'delivered', 'cancelled');
CREATE TYPE public.waste_type AS ENUM ('plastic', 'paper', 'metal', 'glass', 'organic', 'e_waste', 'textile', 'mixed');
CREATE TYPE public.partner_status AS ENUM ('available', 'busy', 'offline');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT,
  phone TEXT,
  address TEXT,
  avatar_url TEXT,
  rewards_points INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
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
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  vehicle_type TEXT,
  license_number TEXT,
  status partner_status DEFAULT 'available',
  total_pickups INTEGER DEFAULT 0,
  rating DECIMAL(2,1) DEFAULT 5.0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create recycling_companies table
CREATE TABLE public.recycling_companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  waste_types waste_type[] NOT NULL,
  capacity INTEGER NOT NULL,
  current_load INTEGER DEFAULT 0,
  location TEXT NOT NULL,
  contact_email TEXT,
  contact_phone TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create pickups table
CREATE TABLE public.pickups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  delivery_partner_id UUID REFERENCES public.delivery_partners(id),
  recycling_company_id UUID REFERENCES public.recycling_companies(id),
  waste_type waste_type NOT NULL,
  estimated_weight DECIMAL(10,2) NOT NULL,
  actual_weight DECIMAL(10,2),
  ai_estimated_price DECIMAL(10,2),
  final_price DECIMAL(10,2),
  address TEXT NOT NULL,
  latitude DECIMAL(10,8),
  longitude DECIMAL(11,8),
  status pickup_status DEFAULT 'pending',
  scheduled_date DATE,
  scheduled_time TIME,
  picked_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create analytics_daily table for tracking
CREATE TABLE public.analytics_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL UNIQUE,
  total_pickups INTEGER DEFAULT 0,
  total_weight DECIMAL(10,2) DEFAULT 0,
  co2_saved DECIMAL(10,2) DEFAULT 0,
  landfill_reduction DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recycling_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pickups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_daily ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role user_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_delivery_partners_updated_at BEFORE UPDATE ON public.delivery_partners
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_recycling_companies_updated_at BEFORE UPDATE ON public.recycling_companies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pickups_updated_at BEFORE UPDATE ON public.pickups
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name');
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  RETURN NEW;
END;
$$;

-- Create trigger for new user
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- RLS Policies

-- Profiles: Users can read all profiles, update their own
CREATE POLICY "Anyone can read profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- User roles: Admins can manage, users can read their own
CREATE POLICY "Users can read own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can read all roles" ON public.user_roles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Delivery partners: Admins can manage, everyone can read active partners
CREATE POLICY "Anyone can read active partners" ON public.delivery_partners FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage partners" ON public.delivery_partners FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Partners can update own record" ON public.delivery_partners FOR UPDATE USING (auth.uid() = user_id);

-- Recycling companies: Everyone can read active, admins can manage
CREATE POLICY "Anyone can read active companies" ON public.recycling_companies FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage companies" ON public.recycling_companies FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Pickups: Users see their own, admins see all, partners see assigned
CREATE POLICY "Users can read own pickups" ON public.pickups FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can read all pickups" ON public.pickups FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Partners can read assigned pickups" ON public.pickups FOR SELECT 
  USING (delivery_partner_id IN (SELECT id FROM public.delivery_partners WHERE user_id = auth.uid()));
CREATE POLICY "Users can create pickups" ON public.pickups FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can manage all pickups" ON public.pickups FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Partners can update assigned pickups" ON public.pickups FOR UPDATE 
  USING (delivery_partner_id IN (SELECT id FROM public.delivery_partners WHERE user_id = auth.uid()));

-- Notifications: Users see their own, admins can manage all
CREATE POLICY "Users can read own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage notifications" ON public.notifications FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can update own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);

-- Analytics: Admins can read and manage
CREATE POLICY "Admins can read analytics" ON public.analytics_daily FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage analytics" ON public.analytics_daily FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Enable realtime for pickups and notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.pickups;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;