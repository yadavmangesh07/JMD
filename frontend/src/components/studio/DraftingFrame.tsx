import { useLocation } from "react-router-dom";

const ROUTE_LABEL: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/clients": "Clients",
  "/estimates": "Estimates",
  "/challans": "Challans",
  "/invoices": "Invoices",
  "/credit-notes": "Credit Notes",
  "/wcc": "Certificates",
  "/purchases": "Purchases",
  "/files": "Project Vault",
  "/settings": "Settings",
};

export function DraftingFrame() {
  const { pathname } = useLocation();
  const matched = Object.entries(ROUTE_LABEL).find(([k]) => pathname === k || pathname.startsWith(`${k}/`));
  const label = matched ? matched[1] : "Studio";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-[40] hidden sm:block"
      style={{
        top: "var(--frame)",
        right: "var(--frame)",
        bottom: "var(--frame)",
        left: "var(--frame)",
      }}
    >
      <div className="absolute inset-0 border border-[var(--line)]" />
      {/* Corner registration brackets */}
      <i className="absolute -left-[2px] -top-[2px] h-5 w-5 border-l-[2.5px] border-t-[2.5px] border-[var(--fg)]" />
      <i className="absolute -right-[2px] -top-[2px] h-5 w-5 border-r-[2.5px] border-t-[2.5px] border-[var(--fg)]" />
      <i className="absolute -bottom-[2px] -left-[2px] h-5 w-5 border-b-[2.5px] border-l-[2.5px] border-[var(--fg)]" />
      <i className="absolute -bottom-[2px] -right-[2px] h-5 w-5 border-b-[2.5px] border-r-[2.5px] border-[var(--fg)]" />

      {/* Right vertical section telemetry */}
      <div
        className="font-mono-tech absolute right-2 top-1/2 hidden -translate-y-1/2 rotate-180 items-center whitespace-nowrap text-[0.62rem] uppercase tracking-[0.22em] text-[var(--fg-2)] xl:flex"
        style={{ writingMode: "vertical-rl" }}
      >
        <b className="font-medium text-[var(--accent)]">{label}</b>
        <span className="my-2 opacity-40">/</span>
        <span>JMD V2</span>
      </div>
    </div>
  );
}
