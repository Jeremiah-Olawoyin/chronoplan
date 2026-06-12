"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { signIn, signOut } from "next-auth/react";
import { AppShell } from "@/components/app-shell";
import { MaterialIcon } from "@/components/material-icon";
import { cn } from "@/lib/utils";

interface SettingsClientProps {
  user: { name: string; email: string };
  googleConnected: boolean;
  googleTokenExpired: boolean;
}

function PillToggle({ defaultOn = false }: { defaultOn?: boolean }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <button
      type="button"
      onClick={() => setOn((v) => !v)}
      className={cn("pill-toggle-container", on && "pill-toggle-active")}
      aria-pressed={on}
    >
      <div className="pill-thumb" />
    </button>
  );
}

export function SettingsClient({ user, googleConnected, googleTokenExpired }: SettingsClientProps) {
  const [syncing, setSyncing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("active");
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -50px 0px" }
    );
    document.querySelectorAll(".reveal-on-scroll-settings").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  async function handleGoogleSync() {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/google-sync", { method: "POST" });
      const data = await res.json();
      setSyncMessage({ type: res.ok ? "success" : "error", text: res.ok ? data.message : data.error ?? "Sync failed." });
    } catch {
      setSyncMessage({ type: "error", text: "Network error." });
    } finally {
      setSyncing(false);
    }
  }

  async function handleGoogleExport() {
    setExporting(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/google-sync", { method: "PUT" });
      const data = await res.json();
      setSyncMessage({ type: res.ok ? "success" : "error", text: res.ok ? data.message : data.error ?? "Export failed." });
    } catch {
      setSyncMessage({ type: "error", text: "Network error." });
    } finally {
      setExporting(false);
    }
  }

  const initials = user.name.charAt(0).toUpperCase() || "?";

  const topBar = (
    <header className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 md:px-container-padding py-4 max-w-7xl mx-auto bg-surface/10 backdrop-blur-3xl rounded-full mt-4 mx-4 border border-white/20 shadow-2xl shadow-black/40 md:left-72">
      <div className="font-display-lg text-headline-lg-mobile md:text-headline-lg tracking-tighter text-primary">ChronoPlan</div>
      <nav className="hidden md:flex items-center gap-8">
        <Link href="/dashboard" className="text-on-surface-variant font-label-sm uppercase tracking-widest px-4 py-2 rounded-full hover:bg-white/5">
          Planner
        </Link>
        <Link href="/tasks" className="text-on-surface-variant font-label-sm uppercase tracking-widest px-4 py-2 rounded-full hover:bg-white/5">
          Tasks
        </Link>
        <span className="text-primary font-bold font-label-sm uppercase tracking-widest px-4 py-2 rounded-full bg-white/5">Settings</span>
      </nav>
      <div className="flex items-center gap-4">
        <button type="button" onClick={handleGoogleSync} disabled={syncing} className={cn("material-symbols-outlined text-primary p-2 rounded-full hover:bg-white/5", syncing && "sync-spin")}>
          sync
        </button>
        <div className="w-10 h-10 rounded-full overflow-hidden border border-white/20 bg-tertiary-container flex items-center justify-center">
          <span className="text-on-tertiary-container font-bold">{initials}</span>
        </div>
      </div>
    </header>
  );

  return (
    <AppShell activePage="settings" userName={user.name} topBar={topBar}>
      <main className="pt-32 pb-32 px-6 md:px-glass-padding max-w-6xl mx-auto">
        <section className="flex flex-col md:flex-row items-center gap-12 mb-section-margin reveal-on-scroll-settings">
          <div className="relative group">
            <div className="avatar-hub w-48 h-48 md:w-64 md:h-64 rounded-full p-2 border border-white/20 bg-gradient-to-tr from-white/10 to-transparent overflow-hidden flex items-center justify-center">
              <span className="text-6xl font-display-lg text-primary">{initials}</span>
            </div>
          </div>
          <div className="text-center md:text-left">
            <h1 className="font-display-lg text-headline-xl text-primary mb-2">{user.name}</h1>
            <p className="font-body-lg text-on-surface-variant mb-6">{user.email}</p>
            <div className="flex flex-wrap justify-center md:justify-start gap-4">
              <button type="button" className="bg-primary text-on-primary font-bold px-8 py-3 rounded-full hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] active:scale-95">
                Edit Profile
              </button>
              <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="neo-glass px-8 py-3 rounded-full hover:bg-white/10 active:scale-95 font-bold">
                Sign Out
              </button>
            </div>
          </div>
        </section>

        {syncMessage && (
          <div
            className={cn(
              "mb-8 px-6 py-4 rounded-full text-sm font-body-md",
              syncMessage.type === "success"
                ? "bg-tertiary-container/20 text-tertiary-fixed-dim border border-tertiary-fixed-dim/30"
                : "bg-error-container/30 text-error border border-error/30"
            )}
          >
            {syncMessage.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="neo-glass p-10 rounded-xl col-span-1 md:col-span-2 reveal-on-scroll-settings">
            <div className="flex justify-between items-start mb-8">
              <div>
                <h3 className="font-headline-lg text-primary mb-2">Appearance</h3>
                <p className="text-on-surface-variant font-body-md">Refine your workspace appearance</p>
              </div>
              <MaterialIcon name="palette" className="text-4xl text-primary opacity-20" />
            </div>
            <div className="space-y-8">
              {[
                { title: "Clear Style", desc: "High-clarity transparency effects", on: true },
                { title: "Animations", desc: "Smooth interface transitions", on: true },
                { title: "Quiet Mode", desc: "Simplify views for deep concentration", on: false },
              ].map((item) => (
                <div key={item.title} className="flex items-center justify-between border-t border-white/5 pt-8 first:border-0 first:pt-0">
                  <div>
                    <p className="font-body-lg font-bold text-primary">{item.title}</p>
                    <p className="text-on-surface-variant text-label-sm">{item.desc}</p>
                  </div>
                  <PillToggle defaultOn={item.on} />
                </div>
              ))}
            </div>
          </div>

          <div className="neo-glass p-10 rounded-xl bg-gradient-to-br from-tertiary-container/10 to-transparent flex flex-col reveal-on-scroll-settings">
            <MaterialIcon name="shield" className="text-5xl text-tertiary-fixed-dim mb-8" />
            <h3 className="font-headline-lg text-primary mb-4 leading-tight">Google Calendar</h3>
            <p className="text-on-surface-variant font-body-md mb-4 flex-grow">
              {googleConnected
                ? googleTokenExpired
                  ? "Token expired — re-authenticate to resume syncing."
                  : "Import events and export scheduled tasks."
                : "Connect Google Calendar to sync events."}
            </p>
            {!googleConnected ? (
              <button
                type="button"
                onClick={() => signIn("google", { callbackUrl: "/settings" })}
                className="w-full bg-tertiary-container text-on-tertiary-container font-bold py-4 rounded-full hover:scale-[1.02] active:scale-95 shadow-xl shadow-tertiary/10"
              >
                Connect Google
              </button>
            ) : (
              <div className="space-y-3">
                {googleTokenExpired && (
                  <button
                    type="button"
                    onClick={() => signIn("google", { callbackUrl: "/settings" })}
                    className="w-full text-left text-error text-label-sm underline"
                  >
                    Re-authenticate →
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleGoogleSync}
                  disabled={syncing || googleTokenExpired}
                  className="w-full bg-tertiary-fixed-dim text-on-tertiary-fixed font-bold py-3 rounded-full disabled:opacity-50"
                >
                  {syncing ? "Importing…" : "Import Events"}
                </button>
                <button
                  type="button"
                  onClick={handleGoogleExport}
                  disabled={exporting || googleTokenExpired}
                  className="w-full neo-glass font-bold py-3 rounded-full disabled:opacity-50"
                >
                  {exporting ? "Exporting…" : "Export Scheduled Tasks"}
                </button>
              </div>
            )}
          </div>

          <div className="neo-glass p-10 rounded-xl flex flex-col justify-between reveal-on-scroll-settings">
            <div>
              <h3 className="font-headline-lg text-primary mb-8">Notifications</h3>
              <div className="space-y-6">
                {["Smart Planner", "Daily Summary", "Network Updates"].map((label, i) => (
                  <label key={label} className="flex items-center gap-4 cursor-pointer group">
                    <input defaultChecked={i < 2} type="checkbox" className="w-6 h-6 rounded-md bg-white/5 border-white/20 text-primary focus:ring-primary cursor-pointer" />
                    <span className="font-body-md text-on-surface-variant group-hover:text-primary transition-colors">{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="neo-glass p-10 rounded-xl col-span-1 md:col-span-2 reveal-on-scroll-settings">
            <div className="flex items-center gap-6 mb-6">
              <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center">
                <MaterialIcon name="auto_awesome" className="text-primary text-3xl" />
              </div>
              <div>
                <h3 className="font-headline-lg text-primary">Scheduling Engine</h3>
                <p className="text-on-surface-variant font-body-md">Greedy first-fit · 4 priority tiers · 7-day window</p>
              </div>
            </div>
            <p className="text-on-surface-variant text-body-md leading-relaxed">
              The deterministic scheduling engine scans your calendar for free time blocks, ranks tasks by composite score, and fits them into available slots.
            </p>
          </div>
        </div>

        <section className="mt-section-margin reveal-on-scroll-settings">
          <div className="neo-glass p-10 rounded-xl border-error/20 bg-error/5">
            <h3 className="font-headline-lg text-error mb-4">Account Actions</h3>
            <p className="text-on-surface-variant font-body-lg mb-8 max-w-2xl">
              Permanently erase your account data and custom settings. This action is irreversible.
            </p>
            <div className="flex flex-wrap gap-4">
              <button type="button" className="px-8 py-3 rounded-full border border-error/50 text-error font-bold hover:bg-error hover:text-on-error active:scale-95 transition-all">
                Deactivate Account
              </button>
              <button type="button" className="px-8 py-3 rounded-full bg-white/5 text-on-surface-variant font-bold hover:bg-white/10 active:scale-95">
                Export Data
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="w-full py-16 px-6 md:px-container-padding flex flex-col md:flex-row justify-between items-center bg-surface-container-highest/30 backdrop-blur-lg border-t border-white/5">
        <div className="mb-8 md:mb-0">
          <div className="font-headline-lg text-primary mb-2">ChronoPlan</div>
          <p className="font-label-sm text-on-surface-variant uppercase tracking-widest">© 2024 ChronoPlan. Precision redefined.</p>
        </div>
      </footer>
    </AppShell>
  );
}
