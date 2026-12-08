"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Calendar,
  Check,
  History,
  LayoutDashboard,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";

export interface ProfileData {
  name: string;
  email: string;
  image: string | null;
  role: string;
  status: string;
  isDemo: boolean;
  assignedZone: string;
  address: string;
  phone: string;
  createdAt: string | null;
  stats: {
    binsCount: number;
    criticalBins: number;
    activeReports: number;
  };
}

export default function ProfileView({ initial }: { initial: ProfileData }) {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData>(initial);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone);
  const [address, setAddress] = useState(initial.address);

  const roleLabel =
    profile.role === "super_admin"
      ? "Super Admin"
      : profile.role === "admin"
      ? "System Admin"
      : profile.role === "moderator"
      ? "Area Moderator"
      : "Pending";

  const roleBadgeClass =
    profile.role === "super_admin"
      ? "bg-purple-100 text-purple-800 border-purple-200"
      : profile.role === "admin"
      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
      : "bg-amber-100 text-amber-800 border-amber-200";

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/dashboard/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update profile");
        return;
      }
      setProfile((prev) => ({
        ...prev,
        name: data.name,
        phone: data.phone,
        address: data.address || prev.address,
      }));
      setEditing(false);
      toast.success("Profile updated");
      router.refresh();
    } catch {
      toast.error("Network error updating profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 mb-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Overview</span>
          </Link>
          <h1 className="text-2xl font-black text-emerald-950">My Profile</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Account details, assigned role, zone scope, and contact preferences.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {!editing && (
            <button
              type="button"
              onClick={() => {
                setName(profile.name);
                setPhone(profile.phone);
                setAddress(profile.address);
                setEditing(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-white hover:bg-emerald-50 text-emerald-900 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          )}
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </Link>
        </div>
      </div>

      {/* Main Profile Card */}
      <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700" />
        <div className="px-5 sm:px-6 pb-6 -mt-10 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              {profile.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.image}
                  alt={profile.name || "User"}
                  className="w-20 h-20 rounded-2xl object-cover border-4 border-white shadow-md bg-white"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl border-4 border-white shadow-md bg-emerald-600 text-white flex items-center justify-center text-2xl font-black shrink-0">
                  {(profile.name || profile.email || "U").charAt(0).toUpperCase()}
                </div>
              )}

              <div className="pb-1 min-w-0">
                <h2 className="text-xl font-black text-emerald-950 truncate">
                  {profile.name}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold uppercase border ${roleBadgeClass}`}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    {roleLabel}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize bg-zinc-100 text-zinc-700">
                    {profile.status}
                  </span>
                  {profile.isDemo && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                      Demo Account
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {editing ? (
            <form
              onSubmit={handleSave}
              className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-emerald-950 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm text-emerald-950 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-emerald-950 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+880 1XXX-XXXXXX"
                    className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm text-emerald-950 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-emerald-950 mb-1">
                  Address / Area
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Dhanmondi 27, Dhaka"
                  className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm text-emerald-950 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  disabled={saving}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-bold text-zinc-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>{saving ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl border border-emerald-50 bg-emerald-50/35 p-3.5 flex items-start gap-3">
                <Mail className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Email
                  </div>
                  <div className="text-sm font-semibold text-emerald-950 break-all">
                    {profile.email}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-50 bg-emerald-50/35 p-3.5 flex items-start gap-3">
                <Phone className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Phone
                  </div>
                  <div className="text-sm font-semibold text-emerald-950">
                    {profile.phone || "Not set"}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-50 bg-emerald-50/35 p-3.5 flex items-start gap-3">
                <MapPin className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Assigned Zone & Address
                  </div>
                  <div className="text-sm font-semibold text-emerald-950">
                    {profile.assignedZone ||
                      (profile.role === "super_admin"
                        ? "All Zones (Global)"
                        : "Unassigned")}
                  </div>
                  {profile.address && (
                    <div className="text-xs text-zinc-500 mt-0.5">
                      {profile.address}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-50 bg-emerald-50/35 p-3.5 flex items-start gap-3">
                <Calendar className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Member Since
                  </div>
                  <div className="text-sm font-semibold text-emerald-950">
                    {profile.createdAt || "—"}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Role Scope Stats & Quick Links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link
          href="/dashboard/bins"
          className="bg-white rounded-2xl border border-emerald-100 hover:border-emerald-300 p-4 shadow-xs transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">
              Bins in Scope
            </span>
            <Trash2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-950 mt-1 font-mono">
            {profile.stats.binsCount}
          </div>
          <div className="text-[11px] text-red-600 font-semibold mt-0.5">
            {profile.stats.criticalBins} critical
          </div>
        </Link>

        <Link
          href="/dashboard/reports"
          className="bg-white rounded-2xl border border-emerald-100 hover:border-emerald-300 p-4 shadow-xs transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">
              Active Reports
            </span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-emerald-950 mt-1 font-mono">
            {profile.stats.activeReports}
          </div>
          <div className="text-[11px] text-zinc-500 mt-0.5">
            Pending / In Progress
          </div>
        </Link>

        <Link
          href="/dashboard/event-log"
          className="bg-white rounded-2xl border border-emerald-100 hover:border-emerald-300 p-4 shadow-xs transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">
              Activity Stream
            </span>
            <History className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-sm font-black text-emerald-950 mt-2">
            Open Event Log →
          </div>
          <div className="text-[11px] text-zinc-500 mt-0.5">
            Telemetry & report history
          </div>
        </Link>
      </div>
    </div>
  );
}
