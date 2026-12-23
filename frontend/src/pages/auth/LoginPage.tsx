import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, Lock, Moon, Sun, User } from "lucide-react";
import { toast } from "sonner";
import { authApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { useTheme } from "@/hooks/useTheme";
import { AmbientBackdrop } from "@/components/studio/AmbientBackdrop";
import { JmdLogo } from "@/components/studio/JmdLogo";
import { LaserPlate } from "@/components/studio/LaserPlate";
import { Button } from "@/components/ui/primitives";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from?.pathname || "/dashboard";

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return toast.error("Enter username and password");
    setLoading(true);
    try {
      await authApi.login(username.trim(), password);
      toast.success("Welcome to JMD Décor Studio");
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(getApiError(err, "Invalid credentials"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--bg)] text-[var(--fg)] lg:flex-row">
      <AmbientBackdrop />

      {/* Outer Blueprint Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed z-[40] hidden sm:block"
        style={{ top: "var(--frame)", right: "var(--frame)", bottom: "var(--frame)", left: "var(--frame)" }}
      >
        <div className="absolute inset-0 border border-[var(--line)]" />
        <i className="absolute -left-[2px] -top-[2px] h-6 w-6 border-l-[3px] border-t-[3px] border-[var(--fg)]" />
        <i className="absolute -right-[2px] -top-[2px] h-6 w-6 border-r-[3px] border-t-[3px] border-[var(--fg)]" />
        <i className="absolute -bottom-[2px] -left-[2px] h-6 w-6 border-b-[3px] border-l-[3px] border-[var(--fg)]" />
        <i className="absolute -bottom-[2px] -right-[2px] h-6 w-6 border-b-[3px] border-r-[3px] border-[var(--fg)]" />
      </div>

      {/* Top Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Toggle theme"
        className="fixed right-6 top-6 z-50 grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-[var(--line)] bg-[var(--surface)] shadow-sm transition-all duration-300 hover:rotate-12 hover:border-[var(--accent)]"
      >
        <AnimatePresence mode="wait" initial={false}>
          {theme === "dark" ? (
            <motion.span key="sun" initial={{ opacity: 0, rotate: -45 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 45 }}>
              <Sun className="h-4 w-4 text-amber-300" />
            </motion.span>
          ) : (
            <motion.span key="moon" initial={{ opacity: 0, rotate: 45 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: -45 }}>
              <Moon className="h-4 w-4 text-[var(--fg)]" />
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Left Showcase: Neon Sign Cabinet + Interactive LaserPlate */}
      <div className="relative hidden flex-1 flex-col justify-between p-12 lg:flex xl:p-16">
        <div className="flex items-center gap-3">
          <div className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 shadow-sm">
            <JmdLogo className="h-7 w-auto" decorative />
          </div>
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[var(--fg-2)]">
            Architectural Billing OS
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="grid max-w-4xl items-center gap-10 xl:grid-cols-12"
        >
          <div className="space-y-5 xl:col-span-6">
            <div className="font-mono-tech flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
              <span className="h-[2px] w-6 bg-[var(--accent)]" />
              Turnkey Billing Platform
            </div>
            <h1 className="font-display text-6xl font-black uppercase leading-[0.9] tracking-tight text-[var(--fg)] xl:text-7xl">
              We build{" "}
              <span className="sign-cabinet mt-2">
                {"BILLING".split("").map((ch, idx) => (
                  <span key={idx} className="sign-letter" style={{ "--k": idx } as React.CSSProperties}>
                    {ch}
                  </span>
                ))}
              </span>
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-[var(--fg-2)]">
              Seamless pipeline from Estimate to Delivery Challan, GST Tax Invoice, Credit Note, and Work Completion Certificate — matched to JMD Décor&apos;s design language.
            </p>
            <div className="font-mono-tech grid grid-cols-3 gap-3 pt-2 text-[10px] uppercase tracking-[0.12em]">
              {[
                ["GST ENGINE", "CGST/SGST · IGST"],
                ["PIPELINE", "1-Click Convert"],
                ["PRECISION", "BigDecimal INR"],
              ].map(([k, v]) => (
                <div key={k} className="border border-[var(--line)] bg-[var(--surface)] p-3">
                  <div className="text-[var(--accent)]">{k}</div>
                  <div className="mt-1 font-sans text-xs font-semibold normal-case tracking-normal text-[var(--fg)]">{v}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="xl:col-span-6">
            <LaserPlate />
          </div>
        </motion.div>

        <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[var(--fg-3)]">
          © {new Date().getFullYear()} JMD DÉCOR · Goregaon (W), Mumbai
        </div>
      </div>

      {/* Right Sign-In Card */}
      <div className="flex w-full items-center justify-center px-6 py-12 lg:w-[460px] lg:border-l lg:border-[var(--line)]">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="brk glass-panel w-full max-w-sm p-8 sm:p-10"
        >
          <div className="mb-8 space-y-2">
            <div className="mb-4 lg:hidden">
              <JmdLogo className="h-8 w-auto" decorative />
            </div>
            <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
              Studio Access
            </p>
            <h2 className="font-display text-4xl font-black uppercase leading-none text-[var(--fg)]">
              Sign In
            </h2>
            <p className="text-sm text-[var(--fg-2)]">Enter your credentials to open the workspace.</p>
          </div>

          <form onSubmit={onSubmit} className="space-y-5">
            <div>
              <label className="studio-label">Username</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-3)]" />
                <input
                  className="studio-input pl-10"
                  placeholder="admin"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="studio-label">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-3)]" />
                <input
                  type={showPwd ? "text" : "password"}
                  className="studio-input pl-10 pr-10"
                  placeholder="••••••••••"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--fg-3)] transition hover:text-[var(--accent)]"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" loading={loading} className="w-full py-3.5">
              Enter Studio <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
