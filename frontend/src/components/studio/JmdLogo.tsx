import { useId } from "react";

interface JmdLogoProps {
  className?: string;
  onDark?: boolean;
  decorative?: boolean;
}

export function JmdLogo({ className = "h-8 w-auto", onDark = false, decorative = false }: JmdLogoProps) {
  const maskId = `jmd-d-mask-${useId().replace(/:/g, "")}`;
  const redFill = onDark ? "#ff313c" : "var(--jmd-red, #ec1c24)";
  const darkFill = onDark ? "#c93c43" : "var(--jmd-dark, #9b2328)";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 373 144"
      fill="none"
      className={className}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "JMD Décor"}
      aria-hidden={decorative ? true : undefined}
    >
      <defs>
        <mask id={maskId}>
          <rect x="238.3" y="0" width="90.7" height="143" fill="#fff" />
          <rect x="329" y="96" width="44" height="47" fill="#fff" />
          <ellipse cx="305.5" cy="81.2" rx="68.5" ry="63.4" fill="#000" />
          <rect x="320.5" y="0" width="8.5" height="82" fill="#fff" />
          <ellipse cx="304.6" cy="81.2" rx="24.4" ry="22.5" fill="#fff" />
        </mask>
      </defs>
      <path
        fill={redFill}
        d="M16.7 0H50.4V94.5C50.4 123.5 36.2 143 13 143C8.1 143 3.7 142.3 0 140.9V108.5C2.1 109.2 4.1 109.6 6.2 109.6C12.7 109.6 16.7 103.8 16.7 95V0Z"
      />
      <path
        fill={redFill}
        d="M68.4 143V53C68.4 22.4 89.2 0 116.5 0C127.8 0 137.4 3.4 144 9.4C150.6 3.4 160.2 0 171.5 0C198.8 0 219.6 22.4 219.6 53V143H186.5V50.6A13 13 0 0 0 160.6 50.6V143H127.5V50.6A13 13 0 0 0 101.6 50.6V143H68.4Z"
      />
      <rect x="238.3" y="0" width="134.7" height="143" fill={darkFill} mask={`url(#${maskId})`} />
    </svg>
  );
}
