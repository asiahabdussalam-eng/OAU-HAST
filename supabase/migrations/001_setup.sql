-- OAU-HAST: Run this once in the Supabase SQL Editor
-- Dashboard → SQL Editor → New query → paste & run

-- Profiles (linked to auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  role TEXT DEFAULT 'student' CHECK (role IN ('student', 'agent', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Properties
CREATE TABLE IF NOT EXISTS properties (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  area TEXT NOT NULL DEFAULT 'Ile-Ife',
  price INTEGER NOT NULL,
  distance_km NUMERIC NOT NULL,
  room_type TEXT NOT NULL,
  facilities TEXT[] DEFAULT '{}',
  available BOOLEAN DEFAULT TRUE,
  verified BOOLEAN DEFAULT FALSE,
  rating NUMERIC DEFAULT 0,
  reviews_count INTEGER DEFAULT 0,
  description TEXT,
  gender TEXT DEFAULT 'Mixed' CHECK (gender IN ('Mixed', 'Male', 'Female')),
  spaces INTEGER DEFAULT 1,
  image_url TEXT,
  agent_name TEXT,
  agent_phone TEXT,
  owner_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Saved properties (per user)
CREATE TABLE IF NOT EXISTS saved_properties (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, property_id)
);

-- RLS Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_properties ENABLE ROW LEVEL SECURITY;

-- Profiles: users manage their own
CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Properties: public read, authenticated insert
CREATE POLICY "properties_select" ON properties FOR SELECT USING (true);
CREATE POLICY "properties_insert" ON properties FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Saved: users manage their own
CREATE POLICY "saved_select" ON saved_properties FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "saved_insert" ON saved_properties FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "saved_delete" ON saved_properties FOR DELETE USING (auth.uid() = user_id);

-- Seed initial property data
INSERT INTO properties (name, location, area, price, distance_km, room_type, facilities, available, verified, rating, reviews_count, description, gender, spaces, image_url, agent_name, agent_phone)
VALUES
  ('Mayfair Lodge A', 'Mayfair', 'Ile-Ife', 250000, 1.8, 'Self-contained', ARRAY['Water','Electricity','Wi-Fi','Security'], true, true, 4.5, 18, 'A clean, well-maintained self-contained apartment in the heart of Mayfair. Reliable power supply, constant water, and 24-hour security. Close to OAU main gate and markets.', 'Mixed', 3, 'https://images.unsplash.com/photo-1768077712695-25e3a69b4dc7?w=600&h=400&fit=crop&auto=format', 'Alhaji Mustapha', '0803 456 7890'),
  ('Road 7 Chambers', 'Road 7', 'Ile-Ife', 220000, 2.4, 'Self-contained', ARRAY['Water','Security'], true, false, 3.8, 9, 'Affordable self-contained rooms on Road 7. Borehole water supply and gated compound. Students from OAU and Techno preferred.', 'Female', 2, 'https://images.unsplash.com/photo-1529408632839-a54952c491e5?w=600&h=400&fit=crop&auto=format', 'Mrs. Adeyemi', '0705 234 5678'),
  ('Modakeke Road Suites', 'Modakeke Road', 'Ile-Ife', 280000, 1.5, 'Self-contained', ARRAY['Water','Electricity','Security','Parking','Kitchen'], true, true, 4.7, 32, 'Premium self-contained units just 1.5 km from OAU main gate. Full kitchen, dedicated parking bay, and estate security. Tiled throughout, modern finishing.', 'Mixed', 1, 'https://images.unsplash.com/photo-1758874573111-76d77f6ec690?w=600&h=400&fit=crop&auto=format', 'Lagos Property Hub', '0901 567 8901'),
  ('Lagere Student Haven', 'Lagere', 'Ile-Ife', 180000, 0.9, 'Single room', ARRAY['Water','Electricity','Borehole'], true, true, 4.1, 24, 'Budget-friendly single rooms very close to the OAU campus gate. Ideal for fresh students. Borehole water, shared kitchen facilities available.', 'Male', 5, 'https://images.unsplash.com/photo-1778835548903-4c22d991bec6?w=600&h=400&fit=crop&auto=format', 'Mr. Okonkwo', '0812 345 6789'),
  ('Opa Dam View Flat', 'Opa Dam Road', 'Ile-Ife', 320000, 2.1, 'Mini flat', ARRAY['Water','Electricity','Wi-Fi','Security','Parking','Kitchen','Tiled'], false, true, 4.9, 41, 'Premium mini flat overlooking the scenic Opa Dam area. Fully tiled, full kitchen, high-speed fibre Wi-Fi, inverter backup power. Currently occupied — join the waitlist.', 'Mixed', 0, 'https://images.unsplash.com/photo-1788341977051-6af565ebc960?w=600&h=400&fit=crop&auto=format', 'Tunde & Associates', '0703 987 6543'),
  ('Ede Road Hostel', 'Ede Road', 'Ile-Ife', 150000, 3.4, 'Shared room', ARRAY['Water','Electricity','Security'], true, false, 3.2, 7, 'Economical shared rooms along the Ede Road axis. Suitable for students on a tight budget. Shared kitchen and living areas. Regular electricity supply.', 'Mixed', 8, 'https://images.unsplash.com/photo-1639774275491-71d62502a4e0?w=600&h=400&fit=crop&auto=format', 'Ede Road Properties', '0816 543 2109'),
  ('Ile-Ife Heritage Court', 'Mayfair', 'Ile-Ife', 350000, 1.2, '2-bedroom', ARRAY['Water','Electricity','Wi-Fi','Security','Parking','Kitchen','Tiled','Borehole'], true, true, 4.8, 15, 'Spacious 2-bedroom apartment ideal for two students sharing. All facilities included — fibre internet, estate management, 24-hour security. Full kitchen with cabinets.', 'Mixed', 2, 'https://images.unsplash.com/photo-1759366761826-112ce26596a1?w=600&h=400&fit=crop&auto=format', 'Heritage Estates Ltd', '0701 234 5678'),
  ('Obafemi Close Rooms', 'Obafemi Close', 'Ile-Ife', 200000, 0.7, 'Self-contained', ARRAY['Water','Electricity','Wi-Fi','Tiled'], true, true, 4.3, 27, 'Closest self-contained rooms to the OAU main gate. Tiled throughout, reliable power, and fast internet. Clean environment with friendly neighbours.', 'Female', 4, 'https://images.unsplash.com/photo-1669148935174-66f9bb9a3956?w=600&h=400&fit=crop&auto=format', 'Chioma Nwosu', '0908 765 4321')
ON CONFLICT DO NOTHING;
