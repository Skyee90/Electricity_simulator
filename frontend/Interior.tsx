import { useState, type CSSProperties, type ReactNode } from "react";
import "./Workshop.css";

export const kinds: Record<string, string> = {
  fan: "Ceiling fan",
  light: "LED bulb",
  tv: "Television",
  fridge: "Refrigerator",
  ac: "Air conditioner",
  washer: "Washing machine",
  heater: "Electric heater",
  computer: "Computer",
  pump: "Water pump",
  kettle: "Electric kettle",
  custom: "Custom device",
};

/** Original pixel sprites, drawn on a shared 32-unit grid. */
export function ApplianceSprite({
  kind,
  color = "#74a78e",
  active = false,
}: {
  kind: string;
  color?: string;
  active?: boolean;
}) {
  const ink = "#334340",
    shade = "#536962",
    ice = "#d9ede1",
    glow = active ? "#ffce57" : "#9eb8a3";
  const r = (x: number, y: number, w: number, h: number, fill: string) => (
    <rect x={x} y={y} width={w} height={h} fill={fill} />
  );
  const box = (x: number, y: number, w: number, h: number, fill: string) => (
    <g>
      {r(x, y, w, h, ink)}
      {r(x + 1, y + 1, w - 2, h - 2, fill)}
    </g>
  );
  const art: Record<string, ReactNode> = {
    fan: (
      <>
        {r(15, 2, 2, 10, ink)}
        <g className={active ? "ws-fan-spin" : undefined}>
          <path d="M14 14h5v3h10v4h-9v-2h-5v-2H5v-4h9z" fill={ink} />
          <path d="M6 14h8v2H6zm13 4h9v2h-9z" fill={color} />
          <path
            d="M15 14v-5h2V5h5v5h-2v4zM14 18h4v5h-2v5h-5v-6h3z"
            fill={ink}
          />
          <path d="M17 10h2V7h2v2h-2v4h-2zm-4 13h3v3h-3z" fill={color} />
          {r(14, 14, 5, 5, glow)}
        </g>
      </>
    ),
    light: (
      <>
        {r(15, 2, 2, 6, ink)}
        {box(12, 7, 8, 4, shade)}
        <path d="M12 11h8v2h3v8h-3v4h-8v-4H9v-8h3z" fill={ink} />
        <path
          d="M13 12h6v2h3v6h-3v4h-6v-4h-3v-6h3z"
          fill={active ? "#ffe89a" : "#ccdbca"}
        />
        {r(12, 15, 2, 5, "#fff9ce")}
        {active && (
          <path d="M5 15h3m16 0h3M9 7l2 3m11-3-2 3" stroke="#f3c84e" />
        )}
      </>
    ),
    tv: (
      <>
        {box(2, 6, 28, 18, shade)}
        {r(4, 8, 24, 13, active ? "#8ec3b8" : "#415b60")}
        <path
          d="M5 19l7-6 5 4 4-5 6 6v2H5z"
          fill={active ? "#53846c" : "#47646a"}
        />
        {r(6, 9, 6, 1, ice)}
        {r(24, 22, 3, 1, glow)}
        {r(14, 24, 4, 2, ink)}
        {r(10, 26, 12, 2, ink)}
      </>
    ),
    fridge: (
      <>
        {box(7, 2, 18, 28, color)}
        {r(9, 4, 13, 1, ice)}
        {r(8, 13, 16, 2, ink)}
        {r(10, 8, 2, 4, shade)}
        {r(10, 16, 2, 6, shade)}
        {r(19, 6, 3, 4, ice)}
        {r(19, 6, 2, 1, "#d07154")}
        {r(9, 29, 3, 2, ink)}
        {r(20, 29, 3, 2, ink)}
        {r(22, 16, 1, 11, shade)}
      </>
    ),
    ac: (
      <>
        {box(1, 9, 30, 13, color)}
        {r(3, 11, 26, 2, ice)}
        {r(4, 17, 24, 3, shade)}
        {r(5, 18, 22, 1, ink)}
        {r(24, 14, 3, 1, glow)}
        {active && (
          <path
            className="ws-breeze"
            d="M7 23v3h-2m10-3v5m8-5v3h2"
            stroke="#72b2ba"
            fill="none"
          />
        )}
      </>
    ),
    washer: (
      <>
        {box(5, 3, 22, 26, color)}
        {r(7, 5, 18, 4, ice)}
        {r(8, 6, 5, 2, shade)}
        {r(21, 6, 2, 2, glow)}
        <path d="M12 11h8v2h3v9h-3v3h-8v-3H9v-9h3z" fill={ink} />
        {r(12, 14, 8, 8, "#7fa9ad")}
        {r(12, 18, 8, 3, "#4c7780")}
        <path
          className={active ? "ws-breeze" : undefined}
          d="M13 18h3v-2h3"
          stroke={ice}
          fill="none"
        />
      </>
    ),
    heater: (
      <>
        {box(4, 8, 24, 17, color)}
        {r(6, 10, 15, 12, shade)}
        <path
          d="M8 12v8h3v-8h3v8h3v-8h2"
          fill="none"
          stroke={active ? "#ff995c" : "#ad8e7a"}
          strokeWidth="1.6"
        />
        {r(23, 11, 3, 3, glow)}
        {r(6, 25, 3, 3, ink)}
        {r(23, 25, 3, 3, ink)}
      </>
    ),
    computer: (
      <>
        {box(1, 5, 21, 16, color)}
        {r(3, 7, 17, 11, active ? "#81b6b0" : "#456267")}
        {r(5, 9, 8, 1, ice)}
        {r(5, 12, 5, 1, ice)}
        {r(10, 21, 3, 3, shade)}
        {r(6, 24, 11, 2, ink)}
        {box(24, 8, 7, 18, shade)}
        {r(26, 11, 3, 2, ice)}
        {r(26, 20, 2, 2, glow)}
        {r(2, 27, 20, 2, shade)}
      </>
    ),
    pump: (
      <>
        {box(4, 15, 22, 10, color)}
        {r(7, 12, 12, 4, ink)}
        {r(9, 13, 8, 3, color)}
        {r(1, 17, 4, 5, shade)}
        {box(23, 7, 5, 11, ice)}
        {r(23, 7, 8, 3, shade)}
        {r(8, 25, 3, 3, ink)}
        {r(21, 25, 3, 3, ink)}
        <path d="M9 17v5m3-5v5m3-5v5" stroke={shade} />
      </>
    ),
    kettle: (
      <>
        {box(20, 11, 9, 11, ink)}
        {r(22, 13, 5, 7, "#d8c9a3")}
        <path d="M9 10h12v5h2v9h-2v2H7v-2H5v-7H3v-5h5z" fill={ink} />
        <path d="M10 12h10v5h2v6h-2v2H8v-2H7v-7H5v-2h4z" fill={color} />
        {r(11, 8, 8, 2, shade)}
        {r(10, 16, 2, 6, ice)}
        {r(6, 27, 17, 2, ink)}
        {r(18, 22, 2, 1, glow)}
      </>
    ),
    custom: (
      <>
        {box(4, 9, 24, 16, color)}
        {r(7, 12, 10, 6, shade)}
        {r(8, 13, 8, 3, glow)}
        {r(20, 12, 4, 4, ice)}
        {r(8, 21, 15, 1, shade)}
        {r(6, 25, 3, 3, ink)}
        {r(22, 25, 3, 3, ink)}
        {r(13, 6, 6, 3, shade)}
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      className="ws-sprite"
    >
      {art[kind] ?? art.custom}
    </svg>
  );
}

type RoomAppliance = {
  name: string;
  kind: string;
  color?: string;
  on: boolean;
  failure?: string;
  temperature: number;
  max_temp?: number;
};
export default function Interior({
  house,
  onSelect,
}: {
  house: { appliances: RoomAppliance[] };
  onSelect: (index: number) => void;
}) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(house.appliances.length / 6));
  const current = Math.min(page, pages - 1);
  return (
    <div className="ws-room-wrap">
      <div className="ws-room">
        <svg
          aria-hidden="true"
          className="ws-room-bg"
          viewBox="0 0 480 164"
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
        >
          <defs>
            <pattern
              id="ws-wallpaper"
              width="14"
              height="14"
              patternUnits="userSpaceOnUse"
            >
              <rect width="14" height="14" fill="#e5d8ac" />
              <path d="M6 4h2v2H6zm6 7h1v1h-1" fill="#d8ca9f" />
            </pattern>
            <pattern
              id="ws-planks"
              width="46"
              height="12"
              patternUnits="userSpaceOnUse"
            >
              <rect width="46" height="12" fill="#bd9068" />
              <path d="M0 0h46M0 6h46M9 0v6m24 0v6" stroke="#a77d59" />
              <path d="M12 2h11m12 6h5" stroke="#ce9f72" />
            </pattern>
          </defs>
          <rect width="480" height="164" fill="url(#ws-wallpaper)" />
          <rect y="96" width="480" height="8" fill="#81795b" />
          <rect y="104" width="480" height="60" fill="url(#ws-planks)" />
          <g transform="translate(12 12)">
            <rect width="44" height="34" fill="#7c6b51" />
            <rect x="3" y="3" width="38" height="26" fill="#aad7cf" />
            <path d="M3 25l11-10 10 7 8-9 9 8v8H3z" fill="#83a976" />
            <path d="M21 3h3v27h-3zm-18 11h38v2H3" fill="#fbefd2" />
            <rect x="-2" y="31" width="48" height="3" fill="#846b51" />
          </g>
          <g fill="#74976a">
            <path d="M458 93h5V68h-5v13l-9-9v7l9 8zm5-12 8-8v-9l-8 8z" />
            <path fill="#b96d4e" d="M452 91h18l-3 13h-12z" />
          </g>
          <rect x="110" y="115" width="250" height="35" rx="3" fill="#9a7662" />
          <rect x="113" y="117" width="244" height="30" fill="#94a791" />
          <rect
            x="118"
            y="120"
            width="234"
            height="24"
            fill="none"
            stroke="#c2cba8"
            strokeWidth="2"
          />
        </svg>
        <div className="ws-room-devices">
          {house.appliances.slice(current * 6, current * 6 + 6).map((a, i) => (
            <button
              key={i}
              type="button"
              title={a.name}
              aria-label={"Inspect " + a.name}
              onClick={() => onSelect(current * 6 + i)}
              style={{ "--device-delay": i * 0.13 + "s" } as CSSProperties}
              className={
                "ws-room-device" +
                (a.failure || a.temperature > (a.max_temp ?? 100) * 0.9
                  ? " ws-hot"
                  : "")
              }
            >
              <ApplianceSprite
                kind={a.kind}
                color={a.color}
                active={a.on && !a.failure}
              />
              <span>{a.name}</span>
            </button>
          ))}
        </div>
      </div>
      {pages > 1 && (
        <nav className="ws-room-pager" aria-label="Interior rooms">
          <button
            type="button"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          >
            Previous
          </button>
          <span>
            Room {current + 1} of {pages}
          </span>
          <button
            type="button"
            disabled={current === pages - 1}
            onClick={() => setPage(current + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
