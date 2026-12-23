export function AmbientBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-void">
      {/* Drifting champagne gold glow */}
      <div className="animate-drift-slow absolute -left-32 -top-32 h-[540px] w-[540px] rounded-full bg-gold/[0.075] blur-[130px]" />
      {/* Drifting midnight indigo depth glow */}
      <div className="animate-drift-rev absolute -bottom-40 -right-24 h-[620px] w-[620px] rounded-full bg-[#3b4cca]/[0.09] blur-[150px]" />
      {/* Architectural drafting grid */}
      <div className="studio-grid absolute inset-0" />
      {/* Subtle film grain */}
      <div className="studio-grain absolute inset-0" />
    </div>
  );
}
