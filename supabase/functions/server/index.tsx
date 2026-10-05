import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js";

const app = new Hono();

app.use("*", logger(console.log));
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  })
);

function getSupabase(authHeader?: string) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY")!;
  return createClient(supabaseUrl, supabaseKey, {
    global: { headers: authHeader ? { Authorization: authHeader } : {} },
  });
}

// ── Bootstrap DB tables ────────────────────────────────────────────────────

app.post("/make-server-44a68453/setup", async (c) => {
  const supabase = getSupabase();

  const sql = `
    CREATE TABLE IF NOT EXISTS profiles (
      id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
      full_name TEXT,
      phone TEXT,
      role TEXT DEFAULT 'student' CHECK (role IN ('student', 'agent', 'admin')),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS properties (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      location TEXT NOT NULL,
      area TEXT NOT NULL,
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

    CREATE TABLE IF NOT EXISTS saved_properties (
      id SERIAL PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
      property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(user_id, property_id)
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id SERIAL PRIMARY KEY,
      property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS inspection_requests (
      id SERIAL PRIMARY KEY,
      property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
      status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected')),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  const { error } = await supabase.rpc("exec_sql", { sql }).catch(() => ({ error: null }));

  // Seed properties if table is empty
  const { count } = await supabase.from("properties").select("*", { count: "exact", head: true });
  if ((count ?? 0) === 0) {
    await supabase.from("properties").insert([
      { name: "Mayfair Lodge A", location: "Mayfair", area: "Ile-Ife", price: 250000, distance_km: 1.8, room_type: "Self-contained", facilities: ["Water","Electricity","Wi-Fi","Security"], available: true, verified: true, rating: 4.5, reviews_count: 18, description: "A clean, well-maintained self-contained apartment in the heart of Mayfair. Reliable power supply, constant water, and 24-hour security. Close to OAU main gate and markets.", gender: "Mixed", spaces: 3, image_url: "https://images.unsplash.com/photo-1768077712695-25e3a69b4dc7?w=600&h=400&fit=crop&auto=format", agent_name: "Alhaji Mustapha", agent_phone: "0803 456 7890" },
      { name: "Road 7 Chambers", location: "Road 7", area: "Ile-Ife", price: 220000, distance_km: 2.4, room_type: "Self-contained", facilities: ["Water","Security"], available: true, verified: false, rating: 3.8, reviews_count: 9, description: "Affordable self-contained rooms on Road 7. Borehole water supply and gated compound.", gender: "Female", spaces: 2, image_url: "https://images.unsplash.com/photo-1529408632839-a54952c491e5?w=600&h=400&fit=crop&auto=format", agent_name: "Mrs. Adeyemi", agent_phone: "0705 234 5678" },
      { name: "Modakeke Road Suites", location: "Modakeke Road", area: "Ile-Ife", price: 280000, distance_km: 1.5, room_type: "Self-contained", facilities: ["Water","Electricity","Security","Parking","Kitchen"], available: true, verified: true, rating: 4.7, reviews_count: 32, description: "Premium self-contained units just 1.5 km from OAU main gate. Full kitchen, dedicated parking bay, and estate security.", gender: "Mixed", spaces: 1, image_url: "https://images.unsplash.com/photo-1758874573111-76d77f6ec690?w=600&h=400&fit=crop&auto=format", agent_name: "Lagos Property Hub", agent_phone: "0901 567 8901" },
      { name: "Lagere Student Haven", location: "Lagere", area: "Ile-Ife", price: 180000, distance_km: 0.9, room_type: "Single room", facilities: ["Water","Electricity","Borehole"], available: true, verified: true, rating: 4.1, reviews_count: 24, description: "Budget-friendly single rooms very close to the OAU campus gate. Ideal for fresh students.", gender: "Male", spaces: 5, image_url: "https://images.unsplash.com/photo-1778835548903-4c22d991bec6?w=600&h=400&fit=crop&auto=format", agent_name: "Mr. Okonkwo", agent_phone: "0812 345 6789" },
      { name: "Opa Dam View Flat", location: "Opa Dam Road", area: "Ile-Ife", price: 320000, distance_km: 2.1, room_type: "Mini flat", facilities: ["Water","Electricity","Wi-Fi","Security","Parking","Kitchen","Tiled"], available: false, verified: true, rating: 4.9, reviews_count: 41, description: "Premium mini flat overlooking the scenic Opa Dam area. Fully tiled, full kitchen, high-speed fibre Wi-Fi.", gender: "Mixed", spaces: 0, image_url: "https://images.unsplash.com/photo-1788341977051-6af565ebc960?w=600&h=400&fit=crop&auto=format", agent_name: "Tunde & Associates", agent_phone: "0703 987 6543" },
      { name: "Ede Road Hostel", location: "Ede Road", area: "Ile-Ife", price: 150000, distance_km: 3.4, room_type: "Shared room", facilities: ["Water","Electricity","Security"], available: true, verified: false, rating: 3.2, reviews_count: 7, description: "Economical shared rooms along the Ede Road axis. Suitable for students on a tight budget.", gender: "Mixed", spaces: 8, image_url: "https://images.unsplash.com/photo-1639774275491-71d62502a4e0?w=600&h=400&fit=crop&auto=format", agent_name: "Ede Road Properties", agent_phone: "0816 543 2109" },
      { name: "Ile-Ife Heritage Court", location: "Mayfair", area: "Ile-Ife", price: 350000, distance_km: 1.2, room_type: "2-bedroom", facilities: ["Water","Electricity","Wi-Fi","Security","Parking","Kitchen","Tiled","Borehole"], available: true, verified: true, rating: 4.8, reviews_count: 15, description: "Spacious 2-bedroom apartment ideal for two students sharing. All facilities included — fibre internet, estate management, 24-hour security.", gender: "Mixed", spaces: 2, image_url: "https://images.unsplash.com/photo-1759366761826-112ce26596a1?w=600&h=400&fit=crop&auto=format", agent_name: "Heritage Estates Ltd", agent_phone: "0701 234 5678" },
      { name: "Obafemi Close Rooms", location: "Obafemi Close", area: "Ile-Ife", price: 200000, distance_km: 0.7, room_type: "Self-contained", facilities: ["Water","Electricity","Wi-Fi","Tiled"], available: true, verified: true, rating: 4.3, reviews_count: 27, description: "Closest self-contained rooms to the OAU main gate. Tiled throughout, reliable power, and fast internet.", gender: "Female", spaces: 4, image_url: "https://images.unsplash.com/photo-1669148935174-66f9bb9a3956?w=600&h=400&fit=crop&auto=format", agent_name: "Chioma Nwosu", agent_phone: "0908 765 4321" },
    ]);
  }

  return c.json({ ok: true });
});

// ── Properties ─────────────────────────────────────────────────────────────

app.get("/make-server-44a68453/properties", async (c) => {
  const supabase = getSupabase(c.req.header("Authorization"));
  const { data, error } = await supabase.from("properties").select("*").order("distance_km");
  if (error) return c.json({ error: error.message }, 500);
  return c.json(data);
});

app.post("/make-server-44a68453/properties", async (c) => {
  const supabase = getSupabase(c.req.header("Authorization"));
  const body = await c.req.json();
  const { data, error } = await supabase.from("properties").insert(body).select().single();
  if (error) return c.json({ error: error.message }, 500);
  return c.json(data);
});

// ── Saved properties ───────────────────────────────────────────────────────

app.get("/make-server-44a68453/saved", async (c) => {
  const supabase = getSupabase(c.req.header("Authorization"));
  const userId = c.req.query("user_id");
  const { data, error } = await supabase
    .from("saved_properties")
    .select("property_id")
    .eq("user_id", userId);
  if (error) return c.json({ error: error.message }, 500);
  return c.json(data?.map((r: any) => r.property_id) ?? []);
});

app.post("/make-server-44a68453/saved", async (c) => {
  const supabase = getSupabase(c.req.header("Authorization"));
  const { user_id, property_id } = await c.req.json();
  const { error } = await supabase.from("saved_properties").insert({ user_id, property_id });
  if (error) return c.json({ error: error.message }, 500);
  return c.json({ ok: true });
});

app.delete("/make-server-44a68453/saved", async (c) => {
  const supabase = getSupabase(c.req.header("Authorization"));
  const { user_id, property_id } = await c.req.json();
  const { error } = await supabase.from("saved_properties").delete().eq("user_id", user_id).eq("property_id", property_id);
  if (error) return c.json({ error: error.message }, 500);
  return c.json({ ok: true });
});

// ── Profile ────────────────────────────────────────────────────────────────

app.get("/make-server-44a68453/profile/:id", async (c) => {
  const supabase = getSupabase(c.req.header("Authorization"));
  const { data, error } = await supabase.from("profiles").select("*").eq("id", c.req.param("id")).single();
  if (error) return c.json({ error: error.message }, 404);
  return c.json(data);
});

app.post("/make-server-44a68453/profile", async (c) => {
  const supabase = getSupabase(c.req.header("Authorization"));
  const body = await c.req.json();
  const { data, error } = await supabase.from("profiles").upsert(body).select().single();
  if (error) return c.json({ error: error.message }, 500);
  return c.json(data);
});

// ── Health ─────────────────────────────────────────────────────────────────

app.get("/make-server-44a68453/health", (c) => c.json({ status: "ok" }));

Deno.serve(app.fetch);
