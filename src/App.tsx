import { useState, useMemo, useEffect, useCallback } from "react";
import { supabase } from "./lib/supabase";
import type { User } from "./lib/supabase";

// ── Types ────────────────────────────────────────────────────────────────────

type RoomType = "Self-contained" | "Single room" | "Shared room" | "Mini flat" | "2-bedroom";
type Facility = "Water" | "Electricity" | "Wi-Fi" | "Security" | "Parking" | "Kitchen" | "Tiled" | "Borehole";
type View = "home" | "listings" | "detail" | "compare" | "saved" | "list-property";

interface Property {
  id: number;
  name: string;
  location: string;
  area: string;
  price: number;
  distance_km: number;
  room_type: RoomType;
  facilities: Facility[];
  available: boolean;
  verified: boolean;
  rating: number;
  reviews_count: number;
  description: string;
  gender: "Mixed" | "Male" | "Female";
  spaces: number;
  image_url: string;
  agent_name: string;
  agent_phone: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const FACILITIES_LIST: Facility[] = ["Water", "Electricity", "Wi-Fi", "Security", "Parking", "Kitchen", "Tiled", "Borehole"];
const ROOM_TYPES: RoomType[] = ["Self-contained", "Single room", "Shared room", "Mini flat", "2-bedroom"];

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatPrice(n: number) {
  return "₦" + n.toLocaleString("en-NG");
}

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg key={s} className={`w-3.5 h-3.5 ${s <= Math.round(rating) ? "text-amber-400" : "text-gray-200"}`} fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
      <span className="text-xs text-gray-500 ml-0.5">{rating}</span>
    </span>
  );
}

function FacilityBadge({ f }: { f: Facility }) {
  const icons: Record<Facility, string> = {
    Water: "💧", Electricity: "⚡", "Wi-Fi": "📶", Security: "🔒",
    Parking: "🚗", Kitchen: "🍳", Tiled: "🏠", Borehole: "🪣",
  };
  return (
    <span className="inline-flex items-center gap-1 text-xs bg-[#E8F5EE] text-[#0D3B2E] px-2 py-0.5 rounded-full font-medium">
      <span>{icons[f]}</span>{f}
    </span>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-4 border-[#0D3B2E] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// ── Sign In / Register Modal ──────────────────────────────────────────────────

function AuthModal({ onClose }: { onClose: () => void }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!email || !password || (isRegister && !fullName)) {
      setError("Please fill in all required fields.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);

    if (isRegister) {
      const { data, error: authErr } = await supabase.auth.signUp({ email, password });
      if (authErr) { setError(authErr.message); setLoading(false); return; }

      if (data.user) {
        await supabase.from("profiles").upsert({ id: data.user.id, full_name: fullName, phone, role: "student" });
      }

      setSuccess("Account created! Check your email to confirm, then sign in.");
      setLoading(false);
    } else {
      const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
      if (authErr) { setError(authErr.message); setLoading(false); return; }
      setLoading(false);
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-2xl font-bold text-[#111111]">
            {isRegister ? "Create Account" : "Welcome Back"}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-2xl leading-none">&times;</button>
        </div>

        <p className="text-sm text-gray-500 mb-6">
          {isRegister
            ? "Join OAU-HAST to save listings, compare properties, and contact agents."
            : "Sign in to your OAU-HAST account."}
        </p>

        {success ? (
          <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-4 text-sm mb-4">{success}</div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">Full Name <span className="text-red-400">*</span></label>
                  <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Amaka Okafor"
                    className="w-full border border-[#D9D5CB] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D3B2E]" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">Phone (optional)</label>
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 0803 456 7890"
                    className="w-full border border-[#D9D5CB] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D3B2E]" />
                </div>
              </>
            )}
            <div>
              <label className="block text-sm font-semibold mb-1.5">Email Address <span className="text-red-400">*</span></label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-[#D9D5CB] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D3B2E]" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5">Password <span className="text-red-400">*</span></label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="w-full border border-[#D9D5CB] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D3B2E]" />
            </div>

            {error && <p className="text-red-500 text-sm bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

            <button type="submit" disabled={loading}
              className="w-full bg-[#0D3B2E] text-white font-bold py-3 rounded-lg hover:bg-[#1a5c44] transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
              {loading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
              {isRegister ? "Create Account" : "Sign In"}
            </button>
          </form>
        )}

        <div className="mt-5 text-center text-sm text-gray-500">
          {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
          <button onClick={() => { setIsRegister(!isRegister); setError(""); setSuccess(""); }}
            className="text-[#0D3B2E] font-semibold hover:underline">
            {isRegister ? "Sign In" : "Register"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Property Card ─────────────────────────────────────────────────────────────

function PropertyCard({
  property, saved, onSave, onView, onCompare, inCompare, requireAuth,
}: {
  property: Property;
  saved: boolean;
  onSave: () => void;
  onView: () => void;
  onCompare: () => void;
  inCompare: boolean;
  requireAuth: () => void;
}) {
  return (
    <div className="bg-white rounded-lg overflow-hidden border border-[#D9D5CB] hover:shadow-lg transition-shadow group">
      <div className="relative overflow-hidden h-48 bg-gray-100">
        <img src={property.image_url} alt={property.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        {!property.available && (
          <div className="absolute top-2 left-2 bg-red-600 text-white text-xs font-semibold px-2 py-1 rounded">
            Not Available
          </div>
        )}
        {property.verified && (
          <div className="absolute top-2 right-2 bg-[#0D3B2E] text-white text-xs font-semibold px-2 py-1 rounded flex items-center gap-1">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
            Verified
          </div>
        )}
        <button
          onClick={(e) => { e.stopPropagation(); onSave(); }}
          className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center hover:bg-white transition-colors"
        >
          <svg className={`w-4 h-4 ${saved ? "text-red-500 fill-red-500" : "text-gray-600"}`} fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </button>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between mb-1">
          <h3 className="font-display font-semibold text-[#111111] text-base leading-tight">{property.name}</h3>
          <span className="text-[#0D3B2E] font-bold text-sm ml-2 shrink-0">
            {formatPrice(property.price)}<span className="text-xs font-normal text-gray-500">/yr</span>
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          {property.location}, {property.area}
          <span className="mx-1">·</span>
          <span className="font-medium text-[#0D3B2E]">{property.distance_km} km</span> from campus
        </div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs bg-[#F5F3EE] text-gray-600 px-2 py-0.5 rounded border border-[#D9D5CB]">{property.room_type}</span>
          <span className="text-xs text-gray-400">·</span>
          <StarRating rating={property.rating} />
          <span className="text-xs text-gray-400">({property.reviews_count})</span>
        </div>
        <div className="flex flex-wrap gap-1 mb-4">
          {property.facilities.slice(0, 4).map((f) => <FacilityBadge key={f} f={f} />)}
          {property.facilities.length > 4 && (
            <span className="text-xs text-gray-400">+{property.facilities.length - 4} more</span>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={onView} className="flex-1 bg-[#0D3B2E] text-white text-sm font-medium py-2 rounded hover:bg-[#1a5c44] transition-colors">
            View Details
          </button>
          <button onClick={onCompare}
            className={`px-3 py-2 text-sm border rounded transition-colors ${inCompare ? "bg-[#E8A020] border-[#E8A020] text-black font-semibold" : "border-[#D9D5CB] text-gray-600 hover:border-[#0D3B2E]"}`}>
            {inCompare ? "✓" : "⇌"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Filter Sidebar ────────────────────────────────────────────────────────────

interface Filters {
  location: string;
  minPrice: number;
  maxPrice: number;
  roomType: RoomType | "";
  maxDistance: number;
  facilities: Facility[];
  availableOnly: boolean;
  verifiedOnly: boolean;
}

const DEFAULT_FILTERS: Filters = {
  location: "", minPrice: 50000, maxPrice: 500000,
  roomType: "", maxDistance: 10, facilities: [],
  availableOnly: false, verifiedOnly: false,
};

function FilterSidebar({ filters, onChange }: { filters: Filters; onChange: (f: Filters) => void }) {
  function toggle(f: Facility) {
    const next = filters.facilities.includes(f)
      ? filters.facilities.filter((x) => x !== f)
      : [...filters.facilities, f];
    onChange({ ...filters, facilities: next });
  }

  return (
    <aside className="bg-white border border-[#D9D5CB] rounded-lg p-5 space-y-5 sticky top-4">
      <h3 className="font-display font-semibold text-[#111111] text-lg">Filters</h3>

      <div>
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Location</label>
        <input type="text" placeholder="e.g. Mayfair, Road 7…" value={filters.location}
          onChange={(e) => onChange({ ...filters, location: e.target.value })}
          className="w-full border border-[#D9D5CB] rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D3B2E]" />
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Price Range &nbsp;<span className="text-[#0D3B2E] font-bold">{formatPrice(filters.minPrice)} – {formatPrice(filters.maxPrice)}</span>
        </label>
        <div className="space-y-2">
          <input type="range" min={50000} max={500000} step={10000} value={filters.minPrice}
            onChange={(e) => onChange({ ...filters, minPrice: Number(e.target.value) })}
            className="w-full accent-[#0D3B2E]" />
          <input type="range" min={50000} max={500000} step={10000} value={filters.maxPrice}
            onChange={(e) => onChange({ ...filters, maxPrice: Number(e.target.value) })}
            className="w-full accent-[#0D3B2E]" />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Room Type</label>
        <select value={filters.roomType}
          onChange={(e) => onChange({ ...filters, roomType: e.target.value as RoomType | "" })}
          className="w-full border border-[#D9D5CB] rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D3B2E] bg-white">
          <option value="">All Types</option>
          {ROOM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Max Distance &nbsp;<span className="text-[#0D3B2E] font-bold">{filters.maxDistance} km</span>
        </label>
        <input type="range" min={0.5} max={10} step={0.5} value={filters.maxDistance}
          onChange={(e) => onChange({ ...filters, maxDistance: Number(e.target.value) })}
          className="w-full accent-[#0D3B2E]" />
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Facilities</label>
        <div className="space-y-2">
          {FACILITIES_LIST.map((f) => (
            <label key={f} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={filters.facilities.includes(f)} onChange={() => toggle(f)} className="accent-[#0D3B2E] w-4 h-4" />
              <span className="text-sm">{f}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2 pt-1">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={filters.availableOnly}
            onChange={(e) => onChange({ ...filters, availableOnly: e.target.checked })}
            className="accent-[#0D3B2E] w-4 h-4" />
          <span className="text-sm font-medium">Available only</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={filters.verifiedOnly}
            onChange={(e) => onChange({ ...filters, verifiedOnly: e.target.checked })}
            className="accent-[#0D3B2E] w-4 h-4" />
          <span className="text-sm font-medium">Verified listings only</span>
        </label>
      </div>

      <button onClick={() => onChange(DEFAULT_FILTERS)}
        className="w-full text-sm text-gray-500 underline text-left hover:text-[#0D3B2E] transition-colors">
        Clear all filters
      </button>
    </aside>
  );
}

// ── Compare Panel ─────────────────────────────────────────────────────────────

function ComparePanel({ properties, onClose, onRemove }: {
  properties: Property[];
  onClose: () => void;
  onRemove: (id: number) => void;
}) {
  const rows: { label: string; key: (p: Property) => React.ReactNode }[] = [
    { label: "Price/year", key: (p) => <span className="font-bold text-[#0D3B2E]">{formatPrice(p.price)}</span> },
    { label: "Room Type", key: (p) => p.room_type },
    { label: "Distance", key: (p) => `${p.distance_km} km from campus` },
    { label: "Available", key: (p) => p.available ? <span className="text-green-600 font-semibold">Yes ({p.spaces} spaces)</span> : <span className="text-red-500 font-semibold">No</span> },
    { label: "Verified", key: (p) => p.verified ? "✅ Yes" : "❌ No" },
    { label: "Rating", key: (p) => <StarRating rating={p.rating} /> },
    { label: "Gender", key: (p) => p.gender },
    { label: "Facilities", key: (p) => <div className="flex flex-wrap gap-1">{p.facilities.map((f) => <FacilityBadge key={f} f={f} />)}</div> },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center overflow-y-auto py-8">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl mx-4">
        <div className="flex items-center justify-between p-6 border-b border-[#D9D5CB]">
          <h2 className="font-display text-2xl font-bold">Compare Accommodations</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-2xl leading-none">&times;</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#D9D5CB]">
                <th className="text-left px-6 py-4 text-sm font-semibold text-gray-500 w-40">Criteria</th>
                {properties.map((p) => (
                  <th key={p.id} className="px-6 py-4 text-left">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display font-semibold text-[#111111]">{p.name}</div>
                        <div className="text-xs text-gray-400 font-normal">{p.location}, {p.area}</div>
                      </div>
                      <button onClick={() => onRemove(p.id)} className="text-gray-300 hover:text-red-400 text-xl leading-none mt-0.5">&times;</button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ label, key }) => (
                <tr key={label} className="border-b border-[#EAE8E3] even:bg-[#F5F3EE]/50">
                  <td className="px-6 py-3 text-sm font-semibold text-gray-600">{label}</td>
                  {properties.map((p) => (
                    <td key={p.id} className="px-6 py-3 text-sm">{key(p)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-6 border-t border-[#D9D5CB] text-sm text-gray-400 text-center">
          Select up to 3 properties to compare side by side.
        </div>
      </div>
    </div>
  );
}

// ── Property Detail ───────────────────────────────────────────────────────────

function PropertyDetail({ property, saved, onSave, onBack, user, onRequireAuth }: {
  property: Property;
  saved: boolean;
  onSave: () => void;
  onBack: () => void;
  user: User | null;
  onRequireAuth: () => void;
}) {
  const [showContact, setShowContact] = useState(false);
  const [inspectionSent, setInspectionSent] = useState(false);
  const [reportSent, setReportSent] = useState(false);

  function handleProtected(action: () => void) {
    if (!user) { onRequireAuth(); return; }
    action();
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-gray-500 hover:text-[#0D3B2E] mb-6 transition-colors">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
        Back to listings
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="relative rounded-xl overflow-hidden h-72 bg-gray-100">
            <img src={property.image_url} alt={property.name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
              <div>
                {property.verified && (
                  <span className="inline-flex items-center gap-1 bg-[#0D3B2E] text-white text-xs font-semibold px-3 py-1 rounded-full mb-2">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                    Verified Listing
                  </span>
                )}
              </div>
              <button onClick={() => handleProtected(onSave)} className="w-10 h-10 bg-white/90 rounded-full flex items-center justify-center hover:bg-white transition-colors">
                <svg className={`w-5 h-5 ${saved ? "text-red-500 fill-red-500" : "text-gray-600"}`} fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div>
                <h1 className="font-display text-3xl font-bold text-[#111111]">{property.name}</h1>
                <div className="flex items-center gap-2 text-gray-500 mt-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  {property.location}, {property.area} — {property.distance_km} km from OAU campus
                </div>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-[#0D3B2E] font-display">{formatPrice(property.price)}</div>
                <div className="text-sm text-gray-400">per year</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Room Type", value: property.room_type },
              { label: "Gender", value: property.gender },
              { label: "Available Spaces", value: property.available ? `${property.spaces} spaces` : "None" },
              { label: "Status", value: property.available ? "Available" : "Not Available" },
            ].map(({ label, value }) => (
              <div key={label} className="bg-[#F5F3EE] rounded-lg p-3">
                <div className="text-xs text-gray-400 mb-1">{label}</div>
                <div className="font-semibold text-sm text-[#111111]">{value}</div>
              </div>
            ))}
          </div>

          <div>
            <h2 className="font-display font-semibold text-xl mb-3">Description</h2>
            <p className="text-gray-600 leading-relaxed">{property.description}</p>
          </div>

          <div>
            <h2 className="font-display font-semibold text-xl mb-3">Facilities</h2>
            <div className="flex flex-wrap gap-2">
              {property.facilities.map((f) => <FacilityBadge key={f} f={f} />)}
            </div>
          </div>

          <div>
            <h2 className="font-display font-semibold text-xl mb-3">Ratings & Reviews</h2>
            <div className="flex items-center gap-4 mb-4">
              <div className="text-5xl font-display font-bold text-[#0D3B2E]">{property.rating}</div>
              <div>
                <StarRating rating={property.rating} />
                <div className="text-sm text-gray-400 mt-1">{property.reviews_count} reviews</div>
              </div>
            </div>
            <div className="space-y-3">
              {[
                { name: "Amaka O.", date: "Aug 2025", text: "Great place, very close to campus. Security is top-notch and the landlord is responsive.", stars: 5 },
                { name: "Tunde A.", date: "Jul 2025", text: "Clean environment. Water can be inconsistent during dry season but overall good value for money.", stars: 4 },
              ].map((r, i) => (
                <div key={i} className="bg-[#F5F3EE] rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-sm">{r.name}</span>
                    <span className="text-xs text-gray-400">{r.date}</span>
                  </div>
                  <StarRating rating={r.stars} />
                  <p className="text-sm text-gray-600 mt-2">{r.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button onClick={() => handleProtected(() => setReportSent(true))}
              className={`text-xs ${reportSent ? "text-green-600" : "text-gray-400 hover:text-red-500"} underline transition-colors`}>
              {reportSent ? "✓ Report submitted — our team will review this listing." : "Report suspicious or inaccurate listing"}
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-[#D9D5CB] rounded-xl p-5 sticky top-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-[#0D3B2E] rounded-full flex items-center justify-center text-white font-bold">
                {property.agent_name[0]}
              </div>
              <div>
                <div className="font-semibold text-sm">{property.agent_name}</div>
                <div className="text-xs text-gray-400">Property Agent</div>
              </div>
            </div>

            {showContact ? (
              <div className="bg-[#E8F5EE] rounded-lg p-3 mb-4">
                <div className="text-xs text-gray-500 mb-1">Phone / WhatsApp</div>
                <div className="font-bold text-[#0D3B2E]">{property.agent_phone}</div>
              </div>
            ) : (
              <button onClick={() => handleProtected(() => setShowContact(true))}
                className="w-full bg-[#0D3B2E] text-white font-semibold py-3 rounded-lg mb-3 hover:bg-[#1a5c44] transition-colors">
                Contact Agent
              </button>
            )}

            <button
              onClick={() => handleProtected(() => setInspectionSent(true))}
              className={`w-full border font-semibold py-3 rounded-lg transition-colors ${inspectionSent ? "border-green-500 text-green-600 bg-green-50" : "border-[#E8A020] text-[#0D3B2E] hover:bg-[#E8A020]/10"}`}>
              {inspectionSent ? "✓ Inspection Requested!" : "Request Inspection"}
            </button>

            {!user && (
              <p className="text-xs text-gray-400 text-center mt-3">
                <button onClick={onRequireAuth} className="underline hover:text-[#0D3B2E]">Sign in</button> to contact the agent or request inspection.
              </p>
            )}

            <div className="mt-4 pt-4 border-t border-[#EAE8E3] space-y-2 text-sm text-gray-500">
              <div className="flex justify-between"><span>Distance</span><span className="font-medium text-[#0D3B2E]">{property.distance_km} km</span></div>
              <div className="flex justify-between"><span>Availability</span><span className={`font-medium ${property.available ? "text-green-600" : "text-red-500"}`}>{property.available ? "Available" : "Occupied"}</span></div>
              <div className="flex justify-between"><span>Verified</span><span className="font-medium">{property.verified ? "✅ Yes" : "No"}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Hero / Home ───────────────────────────────────────────────────────────────

function HeroSearch({ onSearch }: { onSearch: (q: string) => void }) {
  const [q, setQ] = useState("");
  return (
    <section className="relative min-h-[520px] flex items-center overflow-hidden">
      <div className="absolute inset-0 bg-[#0D3B2E]">
        <img src="https://images.unsplash.com/photo-1639774275491-71d62502a4e0?w=1400&h=600&fit=crop&auto=format" alt="Nigerian city" className="w-full h-full object-cover opacity-20" />
      </div>
      <div className="relative z-10 max-w-5xl mx-auto px-6 py-16 w-full">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-[#E8A020]/20 border border-[#E8A020]/40 text-[#E8A020] text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
            <span className="w-1.5 h-1.5 bg-[#E8A020] rounded-full animate-pulse" />
            OAU Student Housing Platform
          </div>
          <h1 className="font-display text-5xl font-bold text-white leading-tight mb-4">
            Find Your Perfect<br /><em className="text-[#E8A020] not-italic">Student Home</em>
          </h1>
          <p className="text-white/70 text-lg mb-8 leading-relaxed">
            Search verified off-campus accommodation near OAU. Compare prices, facilities, and distance — all in one place.
          </p>
          <div className="flex gap-3 flex-wrap sm:flex-nowrap">
            <input type="text" value={q} onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSearch(q)}
              placeholder="Search by location, e.g. Mayfair, Ile-Ife…"
              className="flex-1 px-4 py-3.5 rounded-lg text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#E8A020] min-w-0" />
            <button onClick={() => onSearch(q)} className="bg-[#E8A020] text-[#111111] font-bold px-6 py-3.5 rounded-lg hover:bg-[#d4911a] transition-colors whitespace-nowrap shrink-0">
              Search Rooms
            </button>
          </div>
          <div className="flex items-center gap-6 mt-6 text-white/50 text-xs flex-wrap">
            <span>Popular:</span>
            {["Mayfair", "Lagere", "Road 7", "Obafemi Close"].map((loc) => (
              <button key={loc} onClick={() => onSearch(loc)} className="text-white/80 hover:text-[#E8A020] underline">{loc}</button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function StatsStrip() {
  return (
    <div className="bg-[#E8A020] py-5">
      <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
        {[
          { value: "1,200+", label: "Listings" },
          { value: "3,800+", label: "Students Helped" },
          { value: "850+", label: "Verified Properties" },
          { value: "12", label: "Universities Covered" },
        ].map(({ value, label }) => (
          <div key={label}>
            <div className="font-display text-2xl font-bold text-[#111111]">{value}</div>
            <div className="text-xs font-medium text-[#111111]/60 mt-0.5">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function HowItWorks() {
  return (
    <section className="bg-white py-16 border-t border-[#D9D5CB]">
      <div className="max-w-5xl mx-auto px-6">
        <div className="mb-10">
          <h2 className="font-display text-4xl font-bold text-[#111111]">How It Works</h2>
          <p className="text-gray-500 mt-2">Find your accommodation in four simple steps.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { n: "01", title: "Search & Filter", body: "Enter your location, budget, and preferred facilities. Our system returns matching listings instantly." },
            { n: "02", title: "Compare Options", body: "Select up to 3 properties and compare them side by side — price, distance, facilities, and availability." },
            { n: "03", title: "Request Inspection", body: "Found something you like? Request a viewing directly through the platform before committing." },
            { n: "04", title: "Contact & Move In", body: "Contact the landlord or agent through the platform and arrange your move-in date." },
          ].map(({ n, title, body }) => (
            <div key={n} className="border-l-2 border-[#E8A020] pl-4">
              <div className="font-display text-4xl font-bold text-[#D9D5CB] mb-2">{n}</div>
              <h3 className="font-display font-semibold text-lg text-[#0D3B2E] mb-2">{title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ListPropertyCTA({ onClick }: { onClick: () => void }) {
  return (
    <section className="bg-[#0D3B2E] py-14">
      <div className="max-w-5xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="text-white">
          <h2 className="font-display text-3xl font-bold mb-2">Are you a property owner?</h2>
          <p className="text-white/60 text-sm">List your property and reach thousands of students actively searching for accommodation near your area.</p>
        </div>
        <button onClick={onClick} className="shrink-0 bg-[#E8A020] text-[#111111] font-bold px-8 py-4 rounded-lg hover:bg-[#d4911a] transition-colors">
          List Your Property
        </button>
      </div>
    </section>
  );
}

// ── List Property Form ────────────────────────────────────────────────────────

function ListPropertyForm({ onBack, user, onRequireAuth }: {
  onBack: () => void;
  user: User | null;
  onRequireAuth: () => void;
}) {
  const [form, setForm] = useState({
    name: "", location: "", area: "Ile-Ife", price: "", distance_km: "",
    room_type: "Self-contained" as RoomType, gender: "Mixed",
    spaces: "", agent_name: "", agent_phone: "", description: "",
    facilities: [] as Facility[],
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center">
        <div className="text-5xl mb-4">🔒</div>
        <h2 className="font-display text-2xl font-bold mb-2">Sign in required</h2>
        <p className="text-gray-500 mb-6">You need to be signed in to list a property.</p>
        <button onClick={onRequireAuth} className="bg-[#0D3B2E] text-white font-semibold px-8 py-3 rounded-lg hover:bg-[#1a5c44] transition-colors">
          Sign In / Register
        </button>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-16 text-center">
        <div className="text-6xl mb-4">🏠</div>
        <h2 className="font-display text-3xl font-bold text-[#0D3B2E] mb-4">Listing Submitted!</h2>
        <p className="text-gray-500 mb-8">Your property has been submitted for review. Our team will verify and publish it within 24 hours.</p>
        <button onClick={onBack} className="bg-[#0D3B2E] text-white font-semibold px-8 py-3 rounded-lg hover:bg-[#1a5c44] transition-colors">
          Back to Home
        </button>
      </div>
    );
  }

  function toggleFacility(f: Facility) {
    setForm((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(f)
        ? prev.facilities.filter((x) => x !== f)
        : [...prev.facilities, f],
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.name || !form.location || !form.price || !form.agent_name || !form.agent_phone) {
      setError("Please fill in all required fields.");
      return;
    }
    setLoading(true);
    const { error: insertErr } = await supabase.from("properties").insert({
      ...form,
      price: parseInt(form.price),
      distance_km: parseFloat(form.distance_km) || 1,
      spaces: parseInt(form.spaces) || 1,
      owner_id: user.id,
      verified: false,
      available: true,
      rating: 0,
      reviews_count: 0,
      image_url: "https://images.unsplash.com/photo-1768077712695-25e3a69b4dc7?w=600&h=400&fit=crop&auto=format",
    });
    setLoading(false);
    if (insertErr) { setError(insertErr.message); return; }
    setSubmitted(true);
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-gray-500 hover:text-[#0D3B2E] mb-6 transition-colors">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
        Back
      </button>
      <h1 className="font-display text-4xl font-bold mb-2">List Your Property</h1>
      <p className="text-gray-500 mb-8">Our admin team will review and publish your listing within 24 hours.</p>
      <form onSubmit={handleSubmit} className="bg-white border border-[#D9D5CB] rounded-xl p-6 space-y-5">
        {[
          { label: "Property Name *", key: "name", placeholder: "e.g. Mayfair Lodge A" },
          { label: "Location / Street *", key: "location", placeholder: "e.g. Mayfair, Road 7" },
          { label: "Area / City", key: "area", placeholder: "e.g. Ile-Ife" },
          { label: "Annual Rent (₦) *", key: "price", placeholder: "e.g. 250000", type: "number" },
          { label: "Distance from Campus (km)", key: "distance_km", placeholder: "e.g. 1.8", type: "number" },
          { label: "Available Spaces", key: "spaces", placeholder: "e.g. 3", type: "number" },
          { label: "Agent / Owner Name *", key: "agent_name", placeholder: "Your full name" },
          { label: "Phone / WhatsApp *", key: "agent_phone", placeholder: "e.g. 0803 456 7890" },
        ].map(({ label, key, placeholder, type }) => (
          <div key={key}>
            <label className="block text-sm font-semibold mb-1.5">{label}</label>
            <input type={type ?? "text"} placeholder={placeholder}
              value={(form as any)[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              className="w-full border border-[#D9D5CB] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D3B2E]" />
          </div>
        ))}

        <div>
          <label className="block text-sm font-semibold mb-1.5">Room Type</label>
          <select value={form.room_type} onChange={(e) => setForm((f) => ({ ...f, room_type: e.target.value as RoomType }))}
            className="w-full border border-[#D9D5CB] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D3B2E] bg-white">
            {ROOM_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1.5">Gender Preference</label>
          <select value={form.gender} onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
            className="w-full border border-[#D9D5CB] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D3B2E] bg-white">
            {["Mixed", "Male", "Female"].map((g) => <option key={g}>{g}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2">Available Facilities</label>
          <div className="grid grid-cols-2 gap-2">
            {FACILITIES_LIST.map((f) => (
              <label key={f} className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.facilities.includes(f)} onChange={() => toggleFacility(f)} className="accent-[#0D3B2E] w-4 h-4" />
                <span className="text-sm">{f}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1.5">Description</label>
          <textarea rows={4} placeholder="Describe the property, environment, and any additional details…"
            value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="w-full border border-[#D9D5CB] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D3B2E] resize-none" />
        </div>

        {error && <p className="text-red-500 text-sm bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

        <button type="submit" disabled={loading}
          className="w-full bg-[#0D3B2E] text-white font-bold py-3.5 rounded-lg hover:bg-[#1a5c44] transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
          {loading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
          Submit for Review
        </button>
      </form>
    </div>
  );
}

// ── Saved Properties View ─────────────────────────────────────────────────────

function SavedView({ properties, savedIds, onSave, onView, compareIds, onCompare, user, onRequireAuth }: {
  properties: Property[];
  savedIds: Set<number>;
  onSave: (id: number) => void;
  onView: (p: Property) => void;
  compareIds: Set<number>;
  onCompare: (id: number) => void;
  user: User | null;
  onRequireAuth: () => void;
}) {
  if (!user) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-20 text-center">
        <div className="text-5xl mb-4">🔒</div>
        <h2 className="font-display text-2xl font-bold mb-2">Sign in to view saved properties</h2>
        <p className="text-gray-500 mb-6">Create an account to save and manage your favourite listings.</p>
        <button onClick={onRequireAuth} className="bg-[#0D3B2E] text-white font-semibold px-8 py-3 rounded-lg hover:bg-[#1a5c44] transition-colors">
          Sign In / Register
        </button>
      </div>
    );
  }

  const saved = properties.filter((p) => savedIds.has(p.id));
  if (saved.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-20 text-center">
        <div className="text-6xl mb-4">❤️</div>
        <h2 className="font-display text-3xl font-bold mb-2">No saved properties yet</h2>
        <p className="text-gray-500">Click the heart icon on any listing to save it here.</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <h1 className="font-display text-3xl font-bold mb-6">Saved Properties</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {saved.map((p) => (
          <PropertyCard key={p.id} property={p} saved={savedIds.has(p.id)}
            onSave={() => onSave(p.id)} onView={() => onView(p)}
            onCompare={() => onCompare(p.id)} inCompare={compareIds.has(p.id)} requireAuth={onRequireAuth} />
        ))}
      </div>
    </div>
  );
}

// ── Navbar ────────────────────────────────────────────────────────────────────

function Navbar({ view, onNav, savedCount, user, profile, onSignIn, onSignOut }: {
  view: View;
  onNav: (v: View) => void;
  savedCount: number;
  user: User | null;
  profile: { full_name?: string } | null;
  onSignIn: () => void;
  onSignOut: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Account";
  const links: { label: string; v: View }[] = [
    { label: "Browse", v: "listings" },
    { label: "Saved", v: "saved" },
    { label: "List Property", v: "list-property" },
  ];

  return (
    <nav className="bg-white border-b border-[#D9D5CB] sticky top-0 z-40">
      <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
        <button onClick={() => onNav("home")} className="font-display font-bold text-xl text-[#0D3B2E]">
          OAU-<span className="text-[#E8A020]">HAST</span>
        </button>
        <div className="hidden sm:flex items-center gap-6">
          {links.map(({ label, v }) => (
            <button key={v} onClick={() => onNav(v)}
              className={`text-sm font-medium transition-colors relative ${view === v ? "text-[#0D3B2E]" : "text-gray-500 hover:text-[#0D3B2E]"}`}>
              {label}
              {v === "saved" && savedCount > 0 && (
                <span className="absolute -top-2 -right-3 bg-[#E8A020] text-[#111111] text-xs font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {savedCount}
                </span>
              )}
            </button>
          ))}
          {user ? (
            <div className="relative">
              <button onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 bg-[#E8F5EE] text-[#0D3B2E] text-sm font-semibold px-4 py-2 rounded-lg hover:bg-[#d4eddf] transition-colors">
                <div className="w-6 h-6 bg-[#0D3B2E] text-white rounded-full flex items-center justify-center text-xs font-bold">
                  {displayName[0].toUpperCase()}
                </div>
                {displayName}
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 top-11 bg-white border border-[#D9D5CB] rounded-lg shadow-lg py-1 w-44 z-50">
                  <div className="px-4 py-2 text-xs text-gray-400 border-b border-[#EAE8E3]">{user.email}</div>
                  <button onClick={() => { onNav("saved"); setUserMenuOpen(false); }} className="block w-full text-left px-4 py-2 text-sm hover:bg-[#F5F3EE]">Saved Properties</button>
                  <button onClick={() => { onNav("list-property"); setUserMenuOpen(false); }} className="block w-full text-left px-4 py-2 text-sm hover:bg-[#F5F3EE]">List a Property</button>
                  <button onClick={() => { onSignOut(); setUserMenuOpen(false); }} className="block w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-[#F5F3EE]">Sign Out</button>
                </div>
              )}
            </div>
          ) : (
            <button onClick={onSignIn} className="bg-[#0D3B2E] text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-[#1a5c44] transition-colors">
              Sign In
            </button>
          )}
        </div>
        <button className="sm:hidden" onClick={() => setMobileOpen(!mobileOpen)}>
          <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d={mobileOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
          </svg>
        </button>
      </div>
      {mobileOpen && (
        <div className="sm:hidden bg-white border-t border-[#D9D5CB] px-6 py-4 space-y-3">
          {links.map(({ label, v }) => (
            <button key={v} onClick={() => { onNav(v); setMobileOpen(false); }} className="block w-full text-left text-sm font-medium text-gray-700">
              {label}{v === "saved" && savedCount > 0 ? ` (${savedCount})` : ""}
            </button>
          ))}
          {user
            ? <button onClick={() => { onSignOut(); setMobileOpen(false); }} className="block w-full text-left text-sm font-medium text-red-500">Sign Out</button>
            : <button onClick={() => { onSignIn(); setMobileOpen(false); }} className="block w-full text-left text-sm font-semibold text-[#0D3B2E]">Sign In</button>
          }
        </div>
      )}
    </nav>
  );
}

// ── Footer ────────────────────────────────────────────────────────────────────

function Footer() {
  return (
    <footer className="bg-[#0D3B2E] text-white/60 py-10 mt-auto">
      <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 sm:grid-cols-4 gap-6 text-sm mb-8">
        <div>
          <div className="font-display font-bold text-white text-lg mb-3">OAU-<span className="text-[#E8A020]">HAST</span></div>
          <p className="text-xs leading-relaxed">Nigeria's dedicated student accommodation marketplace. Built for OAU, expanding across Nigeria.</p>
        </div>
        {[
          { heading: "For Students", items: ["Browse Listings", "Compare Properties", "Request Inspection", "Saved Properties"] },
          { heading: "For Owners", items: ["List a Property", "Manage Listings", "Respond to Enquiries"] },
          { heading: "Platform", items: ["About Us", "How It Works", "Contact", "Report a Listing"] },
        ].map(({ heading, items }) => (
          <div key={heading}>
            <div className="font-semibold text-white text-xs uppercase tracking-wide mb-3">{heading}</div>
            <ul className="space-y-2">
              {items.map((i) => <li key={i}><a href="#" className="hover:text-white transition-colors">{i}</a></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="max-w-5xl mx-auto px-6 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
        <span>© 2026 OAU-HAST. Built for Nigerian university students.</span>
        <span>OAU · UNILORIN · UNILAG · UI · FUTA</span>
      </div>
    </footer>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────

export default function App() {
  const [view, setView] = useState<View>("home");
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState<"price-asc" | "price-desc" | "distance" | "rating">("distance");
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [compareIds, setCompareIds] = useState<Set<number>>(new Set());
  const [showCompare, setShowCompare] = useState(false);
  const [detailProperty, setDetailProperty] = useState<Property | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<{ full_name?: string } | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loadingProps, setLoadingProps] = useState(true);

  // Load properties from Supabase
  useEffect(() => {
    supabase.from("properties").select("*").order("distance_km").then(({ data }) => {
      if (data) setProperties(data as Property[]);
      setLoadingProps(false);
    });
  }, []);

  // Listen for auth state
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // Load profile + saved IDs when user changes
  useEffect(() => {
    if (!user) { setProfile(null); setSavedIds(new Set()); return; }
    supabase.from("profiles").select("*").eq("id", user.id).single().then(({ data }) => {
      if (data) setProfile(data);
    });
    supabase.from("saved_properties").select("property_id").eq("user_id", user.id).then(({ data }) => {
      if (data) setSavedIds(new Set(data.map((r: any) => r.property_id)));
    });
  }, [user]);

  const toggleSave = useCallback(async (id: number) => {
    if (!user) { setShowAuth(true); return; }
    const isSaved = savedIds.has(id);
    setSavedIds((s) => {
      const next = new Set(s);
      isSaved ? next.delete(id) : next.add(id);
      return next;
    });
    if (isSaved) {
      await supabase.from("saved_properties").delete().eq("user_id", user.id).eq("property_id", id);
    } else {
      await supabase.from("saved_properties").insert({ user_id: user.id, property_id: id });
    }
  }, [user, savedIds]);

  function toggleCompare(id: number) {
    setCompareIds((s) => {
      const next = new Set(s);
      if (next.has(id)) { next.delete(id); return next; }
      if (next.size >= 3) return s;
      next.add(id);
      return next;
    });
  }

  function viewProperty(p: Property) {
    setDetailProperty(p);
    setView("detail");
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setSavedIds(new Set());
  }

  const filtered = useMemo(() => {
    return properties.filter((p) => {
      if (filters.location && !`${p.location} ${p.area}`.toLowerCase().includes(filters.location.toLowerCase())) return false;
      if (p.price < filters.minPrice || p.price > filters.maxPrice) return false;
      if (filters.roomType && p.room_type !== filters.roomType) return false;
      if (p.distance_km > filters.maxDistance) return false;
      if (filters.availableOnly && !p.available) return false;
      if (filters.verifiedOnly && !p.verified) return false;
      if (filters.facilities.length > 0 && !filters.facilities.every((f) => p.facilities.includes(f))) return false;
      return true;
    }).sort((a, b) => {
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      if (sortBy === "distance") return a.distance_km - b.distance_km;
      return b.rating - a.rating;
    });
  }, [properties, filters, sortBy]);

  const compareProperties = properties.filter((p) => compareIds.has(p.id));

  return (
    <div className="min-h-full flex flex-col bg-[#F5F3EE]">
      {showAuth && (
        <AuthModal onClose={() => setShowAuth(false)} />
      )}

      {showCompare && compareProperties.length >= 2 && (
        <ComparePanel properties={compareProperties} onClose={() => setShowCompare(false)} onRemove={toggleCompare} />
      )}

      <Navbar view={view} onNav={(v) => { setView(v); setDetailProperty(null); }}
        savedCount={savedIds.size} user={user} profile={profile}
        onSignIn={() => setShowAuth(true)} onSignOut={handleSignOut} />

      <main className="flex-1">
        {view === "home" && (
          <>
            <HeroSearch onSearch={(q) => { setFilters((f) => ({ ...f, location: q })); setView("listings"); }} />
            <StatsStrip />
            <section className="max-w-5xl mx-auto px-6 py-12">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-3xl font-bold">Featured Listings</h2>
                <button onClick={() => setView("listings")} className="text-sm text-[#0D3B2E] font-semibold hover:underline">View all →</button>
              </div>
              {loadingProps ? <Spinner /> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {properties.filter((p) => p.verified).slice(0, 3).map((p) => (
                    <PropertyCard key={p.id} property={p} saved={savedIds.has(p.id)}
                      onSave={() => toggleSave(p.id)} onView={() => viewProperty(p)}
                      onCompare={() => toggleCompare(p.id)} inCompare={compareIds.has(p.id)}
                      requireAuth={() => setShowAuth(true)} />
                  ))}
                </div>
              )}
            </section>
            <HowItWorks />
            <ListPropertyCTA onClick={() => setView("list-property")} />
          </>
        )}

        {view === "listings" && (
          <div className="max-w-5xl mx-auto px-6 py-8">
            <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
              <div>
                <h1 className="font-display text-3xl font-bold">Browse Accommodation</h1>
                <p className="text-gray-500 text-sm mt-1">{filtered.length} listings found near OAU, Ile-Ife</p>
              </div>
              <div className="flex items-center gap-3">
                {compareIds.size >= 2 && (
                  <button onClick={() => setShowCompare(true)} className="bg-[#E8A020] text-[#111111] text-sm font-bold px-4 py-2 rounded-lg hover:bg-[#d4911a] transition-colors">
                    Compare ({compareIds.size})
                  </button>
                )}
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="border border-[#D9D5CB] rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3B2E]">
                  <option value="distance">Nearest first</option>
                  <option value="price-asc">Price: low to high</option>
                  <option value="price-desc">Price: high to low</option>
                  <option value="rating">Top rated</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6">
              <FilterSidebar filters={filters} onChange={setFilters} />
              <div>
                {loadingProps ? <Spinner /> : filtered.length === 0 ? (
                  <div className="text-center py-20 text-gray-400">
                    <div className="text-5xl mb-4">🔍</div>
                    <div className="font-display text-xl font-semibold mb-2">No listings match your filters</div>
                    <div className="text-sm">Try adjusting your search criteria.</div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {filtered.map((p) => (
                      <PropertyCard key={p.id} property={p} saved={savedIds.has(p.id)}
                        onSave={() => toggleSave(p.id)} onView={() => viewProperty(p)}
                        onCompare={() => toggleCompare(p.id)} inCompare={compareIds.has(p.id)}
                        requireAuth={() => setShowAuth(true)} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {view === "detail" && detailProperty && (
          <PropertyDetail property={detailProperty} saved={savedIds.has(detailProperty.id)}
            onSave={() => toggleSave(detailProperty.id)} onBack={() => setView("listings")}
            user={user} onRequireAuth={() => setShowAuth(true)} />
        )}

        {view === "saved" && (
          <SavedView properties={properties} savedIds={savedIds} onSave={toggleSave}
            onView={viewProperty} compareIds={compareIds} onCompare={toggleCompare}
            user={user} onRequireAuth={() => setShowAuth(true)} />
        )}

        {view === "list-property" && (
          <ListPropertyForm onBack={() => setView("home")} user={user} onRequireAuth={() => setShowAuth(true)} />
        )}
      </main>

      <Footer />
    </div>
  );
}
