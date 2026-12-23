export function AmbientBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[var(--bg)] transition-colors duration-300">
      {/* Subtle architectural red studio glow matching portfolio hero-surface */}
      <div
        className="absolute inset-0 opacity-25"
        style={{
          background:
            "radial-gradient(52% 48% at 76% 18%, var(--glow), transparent 72%), radial-gradient(36% 32% at 14% 88%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 75%)",
        }}
      />
      {/* Architectural 80px drafting grid */}
      <div className="studio-grid absolute inset-0" />
    </div>
  );
}
