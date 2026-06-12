"use client";

import { useState, useEffect, FormEvent, useRef } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const WORKSPACE_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBcxh7BAcT8dnO992UqNs1q5Mxl3FqKN0lZOIfmshyvpk0o57l8ai81axviMd4HxSGHga9HumCDqU2nOymqpHcBS7WCdy7i23Uc9eNMikTnkpzwQp4mY5DvT-UfVynUNUhdiVVa83gtIvPKO0jww2pjtey9HTD0AGY3iIfCPMmabafa5wcl2Rz6aKy2X5RF2OUipWxCpcaCxc40erDN71okQz3DTggebKDFaGj7XUOFDAqrQfrAmBrWwaRfofT-gtdejvZOpWEQIJY";

export function WelcomePage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const portalRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const parallax1Ref = useRef<HTMLDivElement>(null);
  const parallax2Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("reveal-active");
        });
      },
      { threshold: 0.1 }
    );
    document.querySelectorAll("section.reveal-section").forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function onMouseMove(e: MouseEvent) {
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      const moveX = (e.clientX - centerX) / 50;
      const moveY = (e.clientY - centerY) / 50;
      if (cardRef.current) {
        cardRef.current.style.transform = `translate(${moveX}px, ${moveY}px) rotateY(${moveX / 2}deg) rotateX(${-moveY / 2}deg)`;
      }
      if (parallax1Ref.current) {
        parallax1Ref.current.style.transform = `translate(${moveX * 1.5}px, ${moveY * 1.5}px)`;
      }
      if (parallax2Ref.current) {
        parallax2Ref.current.style.transform = `translate(${moveX * -0.8}px, ${moveY * -0.8}px)`;
      }
    }
    window.addEventListener("mousemove", onMouseMove);
    return () => window.removeEventListener("mousemove", onMouseMove);
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    setLoading(false);
    if (result?.error) {
      setError("Invalid email or password.");
    } else {
      router.push("/dashboard");
      router.refresh();
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    await signIn("google", { callbackUrl: "/dashboard" });
  }

  function scrollToLogin() {
    portalRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <div className="font-body-md text-on-background selection:bg-tertiary-fixed-dim selection:text-on-tertiary-fixed min-h-screen">
      <header className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 md:px-container-padding py-4 max-w-7xl mx-auto bg-white/5 backdrop-blur-3xl rounded-full mt-4 mx-4 border border-white/10 shadow-2xl shadow-black/40">
        <div className="font-display-lg text-headline-lg-mobile md:text-headline-lg tracking-tighter text-primary">
          ChronoPlan
        </div>
        <nav className="hidden md:flex gap-8 items-center">
          <button type="button" onClick={scrollToLogin} className="text-primary font-bold font-body-md">
            Log In
          </button>
          <Link href="/signup" className="text-on-surface-variant font-body-md hover:text-primary transition-colors">
            Request Access
          </Link>
        </nav>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleGoogle}
            disabled={googleLoading}
            className="material-symbols-outlined text-primary p-2 rounded-full hover:bg-white/5 transition-colors"
            title="Sign in with Google"
          >
            sync
          </button>
          <button type="button" onClick={scrollToLogin} className="material-symbols-outlined text-primary p-2 rounded-full hover:bg-white/5 transition-colors">
            account_circle
          </button>
        </div>
      </header>

      <main className="relative pt-40 pb-20 overflow-hidden">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] ambient-glow -z-10 translate-x-1/3 -translate-y-1/3" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] ambient-glow -z-10 -translate-x-1/4 translate-y-1/4 opacity-40" />

        <div className="max-w-7xl mx-auto px-6 md:px-container-padding grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 z-10">
            <span className="font-label-sm text-label-sm uppercase tracking-[0.3em] text-tertiary-fixed-dim mb-6 block hero-title-entrance stagger-1">
              Welcome to ChronoPlan
            </span>
            <h1 className="font-display-lg text-[64px] md:text-[96px] leading-[0.9] mb-8 tracking-tighter">
              <span className="inline-block hero-title-entrance stagger-1">Organize</span>
              <br />
              <span className="text-tertiary-fixed-dim italic inline-block hero-title-entrance stagger-2">Your Day</span>
              <br />
              <span className="inline-block hero-title-entrance stagger-3">Easily.</span>
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant max-w-lg mb-12 hero-title-entrance stagger-3">
              A smart tool that plans your daily tasks automatically. Get more done with a clean, simple schedule.
            </p>
            <div className="flex flex-wrap gap-6 hero-title-entrance stagger-3">
              <button
                type="button"
                onClick={scrollToLogin}
                className="px-10 py-5 bg-primary text-on-primary rounded-full font-bold hover:scale-105 active:scale-95 transition-all shadow-xl shadow-white/10 btn-pulse"
              >
                Get Started
              </button>
              <button
                type="button"
                onClick={scrollToLogin}
                className="px-10 py-5 neo-glass text-primary rounded-full font-bold hover:bg-white/10 transition-all"
              >
                Learn More
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative" id="portal-container" ref={portalRef}>
            <div
              ref={cardRef}
              className="neo-glass p-10 rounded-xl shadow-[0_50px_100px_-20px_rgba(0,0,0,0.8)] border border-white/10 relative z-20 transition-transform duration-300 ease-out bg-white/[0.03] backdrop-blur-[40px]"
            >
              <h2 className="font-headline-lg text-headline-lg mb-2">Log In</h2>
              <p className="font-body-md text-on-surface-variant mb-8">Access your personalized timeline.</p>
              <form className="space-y-6" onSubmit={handleSubmit}>
                {error && (
                  <p className="text-error text-label-sm bg-error-container/30 px-4 py-2 rounded-full">{error}</p>
                )}
                <div className="space-y-2">
                  <label className="font-label-sm text-label-sm text-on-surface-variant uppercase">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full bg-white/5 border border-white/10 rounded-full px-6 py-4 focus:border-tertiary-fixed-dim focus:ring-0 transition-all outline-none text-body-md text-on-surface"
                    placeholder="name@domain.com"
                  />
                </div>
                <div className="space-y-2">
                  <label className="font-label-sm text-label-sm text-on-surface-variant uppercase">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full bg-white/5 border border-white/10 rounded-full px-6 py-4 focus:border-tertiary-fixed-dim focus:ring-0 transition-all outline-none text-body-md text-on-surface"
                    placeholder="••••••••"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-tertiary-fixed-dim text-on-tertiary-fixed font-bold rounded-full hover:shadow-lg hover:shadow-tertiary-fixed-dim/20 transition-all mt-4 btn-pulse-accent disabled:opacity-60"
                >
                  {loading ? "Signing in…" : "Access Now"}
                </button>
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={googleLoading}
                  className="w-full py-3 neo-glass text-primary font-bold rounded-full hover:bg-white/10 transition-all text-sm"
                >
                  {googleLoading ? "Connecting…" : "Continue with Google"}
                </button>
              </form>
              <div className="mt-8 pt-8 border-t border-white/5 flex justify-between items-center">
                <span className="text-label-sm text-on-surface-variant">Forgot Password?</span>
                <Link href="/signup" className="text-label-sm text-primary font-bold hover:underline">
                  Request Access
                </Link>
              </div>
            </div>
            <div
              ref={parallax1Ref}
              className="absolute -top-12 -right-12 w-64 h-64 rounded-full border border-tertiary-fixed-dim/20 floating-element -z-10 transition-transform duration-500 ease-out"
            />
            <div
              ref={parallax2Ref}
              className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full bg-tertiary-fixed-dim/5 blur-3xl -z-10 transition-transform duration-700 ease-out"
            />
          </div>
        </div>
      </main>

      <section className="reveal-section py-section-margin px-6 md:px-container-padding max-w-7xl mx-auto opacity-0 translate-y-10 transition-all duration-1000">
        <div className="relative rounded-xl overflow-hidden h-[400px] md:h-[600px] group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="Minimalist Workspace" className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" src={WORKSPACE_IMG} />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
          <div className="absolute bottom-12 left-12 right-12 flex justify-between items-end">
            <div className="max-w-md">
              <h3 className="font-headline-xl text-headline-xl mb-4">Focus Mode</h3>
              <p className="font-body-lg text-on-surface-variant">
                The workspace of the future is not a place, but a state of mind achieved through perfect organization.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="reveal-section py-section-margin px-6 md:px-container-padding max-w-7xl mx-auto opacity-0 translate-y-10 transition-all duration-1000">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-8 neo-glass p-12 rounded-xl border border-white/5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8">
              <span className="material-symbols-outlined text-[64px] text-tertiary-fixed-dim opacity-20">insights</span>
            </div>
            <h4 className="font-headline-lg text-headline-lg mb-6">Smart Planning</h4>
            <p className="font-body-lg text-on-surface-variant max-w-md mb-8">
              Smart Scheduling powered by our algorithm. We map your productivity peaks against your natural daily rhythms.
            </p>
            <div className="flex gap-4">
              <div className="h-1 w-24 bg-tertiary-fixed-dim rounded-full" />
              <div className="h-1 w-12 bg-white/10 rounded-full" />
              <div className="h-1 w-8 bg-white/10 rounded-full" />
            </div>
          </div>
          <div className="md:col-span-4 neo-glass p-8 rounded-xl border border-white/5 flex flex-col justify-between hover:bg-white/10 transition-all cursor-pointer group">
            <div className="w-16 h-16 rounded-full bg-tertiary-container flex items-center justify-center mb-12">
              <span className="material-symbols-outlined text-on-tertiary-container">calendar_today</span>
            </div>
            <div>
              <h4 className="font-headline-lg text-headline-lg mb-4">Easy Sync</h4>
              <p className="font-body-md text-on-surface-variant">Connect and update your schedule across all your devices instantly.</p>
            </div>
          </div>
        </div>
      </section>

      <footer className="w-full py-section-margin px-6 md:px-container-padding flex flex-col md:flex-row justify-between items-center bg-surface-container-highest/30 backdrop-blur-lg border-t border-white/5">
        <div className="mb-8 md:mb-0">
          <div className="font-headline-lg text-primary mb-2">ChronoPlan</div>
          <p className="font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant">
            © 2024 ChronoPlan. Precision in every second.
          </p>
        </div>
      </footer>
    </div>
  );
}
