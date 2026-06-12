"use client";

import { useState, FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Calendar, AlertCircle, CheckCircle } from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Registration failed. Please try again.");
        setLoading(false);
        return;
      }

      // Auto-login after registration
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        router.push("/login");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  const passwordStrength = password.length === 0 ? null : password.length < 8 ? "weak" : password.length < 12 ? "good" : "strong";

  return (
    <div className="min-h-screen bg-[#09090B] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(#a1a1aa 1px, transparent 1px), linear-gradient(90deg, #a1a1aa 1px, transparent 1px)`,
          backgroundSize: "40px 40px",
        }}
      />

      <div className="w-full max-w-sm relative z-10">
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-8 h-8 rounded-lg bg-[#6366F1] flex items-center justify-center">
            <Calendar className="w-4 h-4 text-white" />
          </div>
          <span className="text-[#FAFAFA] font-semibold text-lg tracking-tight">
            ChronoPlan
          </span>
        </div>

        <div className="bg-[#18181B] border border-[#27272A] rounded-lg p-6">
          <h1 className="text-[#FAFAFA] text-xl font-semibold tracking-tight mb-1">
            Create account
          </h1>
          <p className="text-[#A1A1AA] text-sm mb-6">
            Start planning your schedule intelligently.
          </p>

          {error && (
            <div className="flex items-center gap-2 bg-[#451A1A] border border-[#EF4444]/40 rounded-md px-3 py-2.5 mb-4">
              <AlertCircle className="w-4 h-4 text-[#EF4444] flex-shrink-0" />
              <span className="text-[#EF4444] text-sm">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[#A1A1AA] text-xs font-medium mb-1.5 uppercase tracking-wider">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Johnson"
                required
                className="w-full bg-[#09090B] border border-[#27272A] rounded-lg px-3 py-2.5 text-[#FAFAFA] text-sm placeholder-[#52525B] focus:outline-none focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1]/30 transition-colors"
              />
            </div>

            <div>
              <label className="block text-[#A1A1AA] text-xs font-medium mb-1.5 uppercase tracking-wider">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full bg-[#09090B] border border-[#27272A] rounded-lg px-3 py-2.5 text-[#FAFAFA] text-sm placeholder-[#52525B] focus:outline-none focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1]/30 transition-colors"
              />
            </div>

            <div>
              <label className="block text-[#A1A1AA] text-xs font-medium mb-1.5 uppercase tracking-wider">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
                className="w-full bg-[#09090B] border border-[#27272A] rounded-lg px-3 py-2.5 text-[#FAFAFA] text-sm placeholder-[#52525B] focus:outline-none focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1]/30 transition-colors"
              />
              {/* Password strength indicator */}
              {passwordStrength && (
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex gap-1">
                    {["weak", "good", "strong"].map((level, i) => (
                      <div
                        key={level}
                        className={`h-1 w-8 rounded-full transition-colors ${
                          i === 0 && passwordStrength
                            ? "bg-[#EF4444]"
                            : i === 1 && (passwordStrength === "good" || passwordStrength === "strong")
                            ? "bg-[#F97316]"
                            : i === 2 && passwordStrength === "strong"
                            ? "bg-[#22C55E]"
                            : "bg-[#27272A]"
                        }`}
                      />
                    ))}
                  </div>
                  <span className={`text-xs ${
                    passwordStrength === "weak" ? "text-[#EF4444]" :
                    passwordStrength === "good" ? "text-[#F97316]" : "text-[#22C55E]"
                  }`}>
                    {passwordStrength === "weak" ? "Too short" : passwordStrength === "good" ? "Good" : "Strong"}
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#6366F1] hover:bg-[#4F46E5] disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm rounded-lg px-4 py-2.5 flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating account…
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Create account
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-[#A1A1AA] text-sm mt-5">
          Already have an account?{" "}
          <Link href="/login" className="text-[#6366F1] hover:text-[#818CF8] transition-colors">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
