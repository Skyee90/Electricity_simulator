const symbols: Record<string, string> = {
  bolt: "m13 2-9 12h7l-1 8 10-13h-8z",
  city: "M2 21h20M4 21V10h6v11m1-15h8v15M6 13h2m-2 3h2m5-7h4m-4 4h4m-4 4h4",
  chart: "M3 3v18h18M6 15l5-5 4 3 6-8",
  tool: "m3 20 9-9a6 6 0 0 1 8-8l-4 4 2 2 4-4a6 6 0 0 1-8 8l-9 9z",
  home: "m2 11 10-8 10 8M5 10v11h14V10m-10 11v-7h6v7",
  clock: "M12 3a9 9 0 1 0 .01 0M12 7v5l4 2",
  leaf: "M3 20c2-7 6-11 14-15M5 16C1 7 11 3 21 3c0 10-5 18-14 15",
  wallet: "M3 6h16v3H3v11h18V9H5M16 13h5v4h-5z",
  sun: "M12 7a5 5 0 1 0 .01 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  pause: "M7 4h3v16H7zM15 4h3v16h-3z",
  play: "m7 4 13 8-13 8z",
  step: "m4 6 8 6-8 6zm9 0 8 6-8 6z",
  settings: "M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6m-7 0v6",
  plus: "M12 4v16M4 12h16",
  pin: "M12 22s7-8 7-13a7 7 0 0 0-14 0c0 5 7 13 7 13zm0-16a3 3 0 1 0 .01 0",
  user: "M12 3a4 4 0 1 0 .01 0M4 21v-3c0-7 16-7 16 0v3",
  x: "m5 5 14 14M5 19 19 5",
  grid: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  info: "M12 3a9 9 0 1 0 .01 0M12 11v6m0-10v1",
  menu: "M4 7h16M4 12h16M4 17h16",
  moon: "M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z",
};
export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={
        ["bolt", "pause", "play", "step"].includes(name)
          ? "currentColor"
          : "none"
      }
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={symbols[name]} />
    </svg>
  );
}
