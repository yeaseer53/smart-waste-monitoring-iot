"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  MapPin,
  QrCode,
  Menu,
  X,
  LogOut,
  FlaskConical,
  Home,
  LayoutDashboard,
  UserPlus,
  User,
  ChevronDown,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const NAV_LINKS = [
  { href: "/", label: "Home", icon: Home, accent: "text-emerald-600" },
  { href: "/map", label: "Live Map", icon: MapPin, accent: "text-emerald-600" },
  { href: "/report", label: "Report Issue", icon: QrCode, accent: "text-teal-600" },
  { href: "/simulation", label: "Simulation", icon: FlaskConical, accent: "text-blue-600" },
] as const;

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: session } = authClient.useSession();
  const user = session?.user;

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleSignOut = async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          setMobileMenuOpen(false);
          router.refresh();
        },
      },
    });
  };

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname?.startsWith(href);

  const initial = (user?.name || user?.email || "U").charAt(0).toUpperCase();

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        isScrolled
          ? "bg-white/95 backdrop-blur-md shadow-sm border-b border-emerald-100"
          : "bg-white/90 backdrop-blur-sm border-b border-emerald-100/70"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 h-14 sm:h-16">
          {/* Left Zone: Brand Logo */}
          <Link
            href="/"
            className="flex items-center shrink-0 group focus:outline-none"
            title="DustbinTracker"
          >
            <Image
              src="/DustbinTracker%20Smart%20Waste%20Logo.png"
              alt="DustbinTracker Logo"
              width={240}
              height={102}
              className="h-9 sm:h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]"
              priority
            />
          </Link>

          {/* Center Zone: Primary Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1"
          >
            {NAV_LINKS.map(({ href, label, icon: Icon, accent }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs lg:text-sm font-semibold transition-colors ${
                    active
                      ? "text-emerald-700 bg-emerald-50/90"
                      : "text-emerald-950/70 hover:text-emerald-950 hover:bg-emerald-50/50"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? "text-emerald-600" : accent}`} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Zone: Auth / Profile Avatar Dropdown */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Open account menu"
                    className="flex items-center gap-2 pl-1 pr-2.5 py-0.5 rounded-full bg-white hover:bg-emerald-50/80 border border-emerald-200 shadow-xs transition-all cursor-pointer"
                  >
                    {user.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.image}
                        alt={user.name || "Account"}
                        className="w-7 h-7 rounded-full object-cover border border-emerald-200"
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                        {initial}
                      </div>
                    )}
                    <span className="text-xs font-bold text-emerald-950 max-w-[100px] truncate">
                      {user.name || user.email}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <div className="px-3 py-2 border-b border-emerald-100 mb-1">
                    <p className="text-xs font-bold text-emerald-950 truncate">
                      {user.name}
                    </p>
                    <p className="text-[11px] font-mono text-zinc-500 truncate">
                      {user.email}
                    </p>
                  </div>
                  <DropdownMenuItem onSelect={() => router.push("/dashboard")}>
                    <LayoutDashboard className="w-4 h-4 text-emerald-600" />
                    <span>Dashboard</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => router.push("/dashboard/profile")}
                  >
                    <User className="w-4 h-4 text-teal-600" />
                    <span>Profile</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={handleSignOut}
                    className="text-red-600 focus:text-red-700 focus:bg-red-50 mt-1 border-t border-emerald-50"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="rounded-xl">
                  <Link href="/register">
                    <UserPlus className="w-4 h-4 text-emerald-600" />
                    <span>Register</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm" className="rounded-xl">
                  <Link href="/login">
                    <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    <span>Login</span>
                  </Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 rounded-xl text-emerald-950 hover:bg-emerald-50 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-emerald-100 bg-white/98 px-4 pt-3 pb-6 shadow-lg"
        >
          <div className="flex flex-col space-y-1">
            {NAV_LINKS.map(({ href, label, icon: Icon, accent }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-base font-semibold transition-colors ${
                    active
                      ? "bg-emerald-50 text-emerald-950 border border-emerald-200"
                      : "text-emerald-950/80 hover:bg-emerald-50/70"
                  }`}
                >
                  <Icon className={`w-5 h-5 ${accent}`} />
                  <span>{label}</span>
                </Link>
              );
            })}

            <div className="pt-3 mt-2 border-t border-emerald-100 flex flex-col gap-2">
              {user ? (
                <>
                  <Button asChild className="w-full" onClick={() => setMobileMenuOpen(false)}>
                    <Link href="/dashboard">
                      <LayoutDashboard className="w-4 h-4" />
                      <span>Dashboard</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full" onClick={() => setMobileMenuOpen(false)}>
                    <Link href="/dashboard/profile">
                      <User className="w-4 h-4 text-teal-600" />
                      <span>Profile</span>
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSignOut}
                    className="w-full text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out ({user.name || user.email})</span>
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild variant="outline" className="w-full" onClick={() => setMobileMenuOpen(false)}>
                    <Link href="/register">
                      <UserPlus className="w-4 h-4 text-emerald-600" />
                      <span>Register Account</span>
                    </Link>
                  </Button>
                  <Button asChild className="w-full" onClick={() => setMobileMenuOpen(false)}>
                    <Link href="/login">
                      <span>Login with Google</span>
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
