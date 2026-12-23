import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { authApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { AmbientBackdrop } from "@/components/studio/AmbientBackdrop";
import { Button } from "@/components/ui/primitives";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from?.pathname || "/dashboard";

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return toast.error("Enter username and password");
    setLoading(true);
    try {
      await authApi.login(username.trim(), password);
      toast.success("Welcome back to JMD Décor Studio");
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(getApiError(err, "Invalid credentials"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-void text-ivory">
      <AmbientBackdrop />

      {/* Left Architectural Visual Panel */}
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden border-r border-white/[0.06] p-12 lg:flex">
        {/* Rotating Blueprint Geometry */}
        <div className="pointer-events-none absolute -right-40 top-1/2 h-[640px] w-[640px] -translate-y-1/2 opacity-40">
          <svg viewBox="0 0 600 600" className="h-full w-full animate-spin-slow">
            <circle cx="300" cy="300" r="260" fill="none" stroke="rgba(226,185,111,0.22)" strokeWidth="0.7" strokeDasharray="6 10" />
            <circle cx="300" cy="300" r="195" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="0.7" />
            <polygon points="300,70 500,420 100,420" fill="none" stroke="rgba(226,185,111,0.18)" strokeWidth="0.7" />
            <rect x="170" y="170" width="260" height="260" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="0.7" transform="rotate(45 300 300)" />
          </svg>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 p-1.5">
            <img src="/logo.png" alt="JMD Décor" className="h-full w-full object-contain" />
          </div>
          <div>
            <p className="font-display text-base font-bold tracking-wider">JMD DÉCOR</p>
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-gold">Architectural Billing OS</p>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="relative z-10 max-w-xl space-y-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-gold-soft">
            <ShieldCheck className="h-3.5 w-3.5" /> v2 Precision GST Engine
          </div>
          <h1 className="font-display text-5xl font-bold leading-[1.05] tracking-tight text-ivory xl:text-6xl">
            Crafted control for every{" "}
            <span className="font-serif text-[1.12em] font-normal italic text-gold-gradient">
              estimate, dispatch &amp; invoice.
            </span>
          </h1>
          <p className="text-base leading-relaxed text-stone">
            One seamless pipeline from client proposal to delivery challan, tax invoice, credit note, and signed work completion certificate.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-4">
            {[
              { k: "AUTO GST", v: "CGST/SGST · IGST" },
              { k: "PIPELINE", v: "1-Click Convert" },
              { k: "PRECISION", v: "BigDecimal INR" },
            ].map((item) => (
              <div key={item.k} className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5">
                <div className="font-mono text-[10px] tracking-[0.18em] text-gold">{item.k}</div>
                <div className="mt-1 text-xs font-medium text-ivory">{item.v}</div>
              </div>
            ))}
          </div>
        </motion.div>

        <div className="relative z-10 font-mono text-[11px] text-muted">
          © {new Date().getFullYear()} JMD DÉCOR · Mumbai, Maharashtra
        </div>
      </div>

      {/* Right Glass Sign-In Form */}
      <div className="flex w-full items-center justify-center px-6 py-12 lg:w-[500px]">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="glass-panel w-full max-w-md rounded-3xl p-8 sm:p-10"
        >
          <div className="mb-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold">Studio Access</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-ivory">Sign in</h2>
            <p className="mt-1 text-sm text-stone">Enter your workspace credentials to continue.</p>
          </div>

          <form onSubmit={onSubmit} className="space-y-5">
            <div>
              <label className="studio-label">Username</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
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
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted transition hover:text-ivory"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" loading={loading} className="w-full py-3">
              Enter Studio <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
