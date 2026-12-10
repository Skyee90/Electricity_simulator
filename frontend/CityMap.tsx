import React from "react";

type MapProps = {
  powers: number[];
  hour: number;
  selected: number;
  onSelect: (index: number) => void;
};

// Ground coordinates are projected onto two isometric axes. Sprite heights
// are screen pixels, so a tall tree still has a vertical trunk.
const sx = (a: number, b: number) => 396 + a - b;
const sy = (a: number, b: number) => 193 + (a + b) / 2;
const pt = (a: number, b: number, h = 0) => `${sx(a, b)},${sy(a, b) - h}`;
function ground(a: number, b: number, w: number, d: number, color: string) {
  return (
    <polygon
      fill={color}
      points={[pt(a, b), pt(a + w, b), pt(a + w, b + d), pt(a, b + d)].join(
        " ",
      )}
    />
  );
}
function seeded(n: number) {
  const f = Math.sin(n * 12.9898 + 4.4) * 43758.5453;
  return f - Math.floor(f);
}
// Wall, shaded wall, sunlit roof, shaded roof, trim.
const palettes = [
  ["#f4dba1", "#bd956c", "#db8053", "#a8503b", "#f9c08a"],
  ["#eef0c3", "#a7baa2", "#75aaa0", "#466e70", "#a5c9b5"],
  ["#f0d8ae", "#bd9d86", "#b38aa2", "#805f7a", "#d8afc1"],
  ["#e5cf9c", "#b09363", "#e8ab5e", "#b17a42", "#ffcf85"],
  ["#ede2b9", "#adbaa4", "#709bb0", "#4a6d85", "#acc4ca"],
];
const lots = [
  [-2, -1, 0],
  [-1, -2, 4],
  [-2, 0, 1],
  [-1, -1, 3],
  [0, -2, 0],
  [-1, 0, 4],
  [0, -1, 2],
  [-1, 1, 3],
  [1, -1, 1],
  [0, 1, 0],
];
function House({
  i,
  night,
  active,
  selected,
  onSelect,
}: {
  i: number;
  night: boolean;
  active: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const [u, v, c] = lots[i];
  const a = u * 138 + 68,
    b = v * 138 + 64;
  const [wall, side, roof, shade, trim] = palettes[c];
  const glass = night && active ? "#fff0a2" : "#839da0";
  const tall = i === 3 || i === 6 || i === 9;
  const h = tall ? 43 : 34,
    w = i % 3 === 0 ? 44 : 39,
    d = i % 2 === 0 ? 33 : 39;
  const local = (a: number, b: number, z: number) =>
    `${a - b},${(a + b) * 0.5 - z}`;
  const face = (points: number[][], fill: string) => (
    <polygon
      fill={fill}
      points={points.map(([a, b, z]) => local(a, b, z)).join(" ")}
    />
  );
  function frontWindow(x: number, z: number) {
    return (
      <g key={x + z}>
        {face(
          [
            [x, d, z],
            [x + 10, d, z],
            [x + 10, d, z + 11],
            [x, d, z + 11],
          ],
          "#786c57",
        )}
        {face(
          [
            [x + 1, d, z + 1],
            [x + 9, d, z + 1],
            [x + 9, d, z + 10],
            [x + 1, d, z + 10],
          ],
          glass,
        )}
        {face(
          [
            [x + 5, d, z + 1],
            [x + 6, d, z + 1],
            [x + 6, d, z + 10],
            [x + 5, d, z + 10],
          ],
          wall,
        )}
        {face(
          [
            [x - 1, d, z],
            [x + 11, d, z],
            [x + 11, d, z + 2],
            [x - 1, d, z + 2],
          ],
          "#fcdfb3",
        )}
      </g>
    );
  }
  return (
    <g
      transform={`translate(${sx(a, b)} ${sy(a, b) - 12})`}
      className="vc-house"
      role="button"
      tabIndex={0}
      aria-label={`Inspect household ${i + 1}`}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
    >
      <title>{`House ${String(i + 1).padStart(2, "0")} · ${active ? "Drawing power" : "Idle"}`}</title>
      <path d="M-51 8 L-8 -18 59 9 6 46Z" fill="#546e44" opacity=".38" />
      <polygon
        className="vc-house-ring"
        points="-48,14 0,-11 57,17 9,42"
        fill="none"
        stroke={selected ? "#fff4a7" : "transparent"}
        strokeWidth="2"
        strokeDasharray="5 3"
      />
      {face(
        [
          [0, d, 0],
          [w, d, 0],
          [w, d, h],
          [0, d, h],
        ],
        wall,
      )}
      {face(
        [
          [w, 0, 0],
          [w, d, 0],
          [w, d, h],
          [w, 0, h],
        ],
        side,
      )}
      {face(
        [
          [0, d, 0],
          [w, d, 0],
          [w, d, 4],
          [0, d, 4],
        ],
        "#ab9272",
      )}
      {face(
        [
          [w, 0, 0],
          [w, d, 0],
          [w, d, 4],
          [w, 0, 4],
        ],
        "#867c66",
      )}
      {frontWindow(4, 10)}
      {frontWindow(w - 13, 10)}
      {tall && frontWindow(4, 27)}
      {tall && frontWindow(w - 13, 27)}
      {face(
        [
          [17, d, 2],
          [26, d, 2],
          [26, d, 20],
          [17, d, 20],
        ],
        "#806348",
      )}
      {face(
        [
          [19, d, 3],
          [25, d, 3],
          [25, d, 18],
          [19, d, 18],
        ],
        "#aa8059",
      )}
      {face(
        [
          [18, d, 1],
          [27, d, 1],
          [27, d + 4, 1],
          [18, d + 4, 1],
        ],
        "#d5c4a4",
      )}
      {[6, 21].map((x) => (
        <g key={x}>
          {face(
            [
              [w, x, 11],
              [w, x + 8, 11],
              [w, x + 8, 22],
              [w, x, 22],
            ],
            "#706a55",
          )}
          {face(
            [
              [w, x + 1, 12],
              [w, x + 7, 12],
              [w, x + 7, 21],
              [w, x + 1, 21],
            ],
            glass,
          )}
        </g>
      ))}
      {face(
        [
          [w + 3, -3, h],
          [w + 3, d + 3, h],
          [w + 3, d / 2, h + 19],
        ],
        wall,
      )}
      {face(
        [
          [-4, -4, h],
          [w + 4, -4, h],
          [w + 4, d / 2, h + 21],
          [-4, d / 2, h + 21],
        ],
        shade,
      )}
      {face(
        [
          [-4, d / 2, h + 21],
          [w + 4, d / 2, h + 21],
          [w + 4, d + 5, h],
          [-4, d + 5, h],
        ],
        roof,
      )}
      {[0.28, 0.6, 0.88].map((r, row) => (
        <g key={r}>
          {face(
            [
              [-4, d / 2 + (d / 2 + 5) * r, h + 21 * (1 - r)],
              [w + 4, d / 2 + (d / 2 + 5) * r, h + 21 * (1 - r)],
              [w + 4, d / 2 + (d / 2 + 5) * r + 1, h + 21 * (1 - r) - 1],
              [-4, d / 2 + (d / 2 + 5) * r + 1, h + 21 * (1 - r) - 1],
            ],
            shade,
          )}
          {[0, 1, 2, 3].map((k) => (
            <path
              key={k}
              stroke={trim}
              strokeWidth="1.2"
              d={`M${local(k * 10 + (row % 2) * 4, d / 2 + (d / 2 + 5) * r, h + 21 * (1 - r) + 2)}l4 2`}
            />
          ))}
        </g>
      ))}
      <path
        d={`M${local(-4, d / 2, h + 21)} L${local(w + 4, d / 2, h + 21)}`}
        stroke={trim}
        strokeWidth="2.5"
      />
      {face(
        [
          [7, 10, h + 14],
          [13, 10, h + 14],
          [13, 10, h + 28],
          [7, 10, h + 28],
        ],
        "#b37659",
      )}
      {face(
        [
          [13, 5, h + 16],
          [13, 10, h + 14],
          [13, 10, h + 28],
          [13, 5, h + 28],
        ],
        "#865d4e",
      )}
      {face(
        [
          [6, 4, h + 29],
          [14, 4, h + 29],
          [14, 11, h + 29],
          [6, 11, h + 29],
        ],
        "#ead5b5",
      )}
      <g transform={`translate(7,${(w + d) * 0.5 + 5})`}>
        <rect
          x="-14"
          y="-2"
          width="30"
          height="14"
          rx="3"
          fill={selected ? "#323e37" : "#344d41"}
          stroke={selected ? "#ffeb8b" : "#aab98a"}
          strokeWidth="1.2"
        />
        <circle cx="-7" cy="5" r="2" fill={active ? "#b8eb87" : "#8b9c91"} />
        <text
          x="4"
          y="8.4"
          textAnchor="middle"
          fontFamily="monospace"
          fontSize="10"
          fontWeight="bold"
          fill="#fffbdc"
        >
          {String(i + 1).padStart(2, "0")}
        </text>
      </g>
    </g>
  );
}

function Tree({
  x,
  y,
  kind,
  scale = 1,
}: {
  x: number;
  y: number;
  kind: number;
  scale?: number;
}) {
  const pine = kind % 4 === 0;
  const colors = [
    ["#416d55", "#619269", "#86ac79"],
    ["#51784c", "#75a25d", "#a5bd70"],
    ["#436e50", "#679357", "#92b66c"],
    ["#627a49", "#90a75d", "#bbbf74"],
  ][kind % 4];
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        d="M-16 -2l8 -4 24 2 6 4 -14 5 -22 -2Z"
        fill="#637d4d"
        opacity=".42"
      />
      <path d="M-3 0v-24h6v25h-3v2h-4z" fill="#866a4d" />
      <path d="M0 -1v-20h2v20z" fill="#b59963" />
      {pine ? (
        <>
          <path
            d="M-18 -10v-5h4v-6h4v-5h-3v-4h4v-6h4v-7h3v-7h4v7h3v7h4v6h4v4h-3v5h4v6h4v5h-7v4h-20v-4z"
            fill={colors[0]}
          />
          <path
            d="M-17 -12l9 -15h-3l9 -18 3 -4 -2 17h4l-8 12h6l-7 9z"
            fill={colors[1]}
          />
        </>
      ) : (
        <>
          <path
            d="M-19 -18v-12h4v-8h6v-6h16v3h8v6h5v17h-5v7H8v4H-5v-2h-9v-5h-5z"
            fill={colors[0]}
          />
          <path
            d="M-18 -21v-9h4v-8h6v-5H6v3h6v5h4v9h-4v7H5v4H-7v-4h-8v-2z"
            fill={colors[1]}
          />
          <path
            d="M-15 -28v-5h4v-5h7v-4h9v4h4v4H2v4h-7v4h-7v-2z"
            fill={colors[2]}
          />
          <path d="M3 -22h6v-3h5v4h-4v3H3z" fill={colors[2]} opacity=".7" />
        </>
      )}
    </g>
  );
}
function Fence({
  a,
  b,
  w,
  axis = "a",
}: {
  a: number;
  b: number;
  w: number;
  axis?: string;
}) {
  const q = (t: number, h: number) =>
    axis === "a" ? pt(a + t, b, h) : pt(a, b + t, h);
  return (
    <g>
      <path
        d={`M${q(0, 5)}L${q(w, 5)} M${q(0, 10)}L${q(w, 10)}`}
        stroke="#c5aa79"
        strokeWidth="3"
      />
      {Array.from({ length: Math.floor(w / 11) + 1 }, (_, i) => (
        <path
          key={i}
          d={`M${q(i * 11, 0)}v-13`}
          stroke="#efdab0"
          strokeWidth="3.5"
        />
      ))}
    </g>
  );
}
function Lamp({ x, y, night }: { x: number; y: number; night: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-2 0h5v-3H1v-22h-2v23h-1z" fill="#516859" />
      {night && <circle cy="-29" r="13" fill="#ffe18e" opacity=".2" />}
      <path d="M-4 -32h8v7H2v2h-4v-2h-2z" fill="#687563" />
      <path d="M-3 -31h5v5h-5z" fill={night ? "#ffdf7b" : "#f2dda4"} />
      <path d="M-5 -32v-2h3v-2h3v2h4v2z" fill="#495c53" />
    </g>
  );
}
function Citizen({ x, y, i }: { x: number; y: number; i: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="vc-walker" style={{ animationDelay: `${-i * 1.4}s` }}>
        <path d="M-3 0h8v2h-8z" fill="#72835a" />
        <path d="M-2 -4h2v5h-2zm3 0h2v5H1z" fill="#455b60" />
        <path
          d="M-3 -10h7v7h-7z"
          fill={["#bd695a", "#668bb0", "#c99841", "#876887"][i % 4]}
        />
        <path
          d="M-2 -15h5v5h-5zm-2 7h2v4h-2z"
          fill={i % 2 ? "#ba8764" : "#e1b48e"}
        />
        <path d="M-3 -15v-2h6v2h1v2H1v-1h-2v2h-2z" fill="#544a40" />
      </g>
    </g>
  );
}
function ParkPond({ a, b }: { a: number; b: number }) {
  const x = sx(a, b),
    y = sy(a, b);
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d="M-70 0l10 -10 16 -2 13 -13 24 -4 14 4 18 -2 20 5 8 9 13 3 6 7 -3 8 -15 6 -16 0 -14 9 -21 1 -19 -6 -17 0 -17 -6z"
        fill="#a7b77b"
      />
      <path
        d="M-65 0l9 -7 15 -2 14 -13 20 -3 14 5 18 -3 17 5 8 10 13 3 4 7 -12 8 -19 1 -15 8 -20 1 -18 -6 -16 0 -16 -6z"
        fill="#6fa797"
      />
      <path
        d="M-52 0l12 -5 14 -13 17 -3 16 5 18 -2 15 6 8 8 12 4 -17 9 -16 1 -13 8 -15 -2 -15 -5 -20 0z"
        fill="#83b9a8"
      />
      {Array.from({ length: 18 }, (_, i) => (
        <path
          key={i}
          d={`M${(seeded(i + 2) - 0.5) * 70} ${(seeded(i + 62) - 0.5) * 21}h${3 + seeded(i + 75) * 7}`}
          stroke="#bde1c4"
          strokeWidth="1.5"
        />
      ))}
      {[
        [-37, 10],
        [-46, 7],
        [40, -9],
        [45, -7],
        [-20, -18],
      ].map(([u, v]) => (
        <path
          key={u}
          d={`M${u} ${v}v-10m2 10 2 -7m-5 6 -2 -5`}
          stroke="#71894e"
          strokeWidth="2"
        />
      ))}
    </g>
  );
}
function Car({
  x,
  y,
  reverse,
  color,
}: {
  x: number;
  y: number;
  reverse: boolean;
  color: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${reverse ? -1 : 1} 1)`}>
      <path d="M-18 -2l9 -5 27 13 -10 6 -26 -12z" fill="#59655a" />
      <path d="M-18 -7l10 -5 26 13 -10 6 -26 -13z" fill={color} />
      <path d="M-18 -7l26 13v5L-18 -2z" fill={color} />
      <path d="M8 6l10 -5v5l-10 5z" fill="#66786b" />
      <path d="M-12 -7l7 -4 13 6 3 6 -9 4z" fill="#c8d2bf" />
      <path d="M-8 -7l6 3 5 6 -7 -3zM0 -3l7 3 2 3 -5 -1z" fill="#547477" />
      <path d="M-13 -5l4 2v5l-4 -2zM1 2l4 2v5l-4 -2z" fill="#3f514b" />
    </g>
  );
}
export default function CityMap({
  powers,
  hour,
  selected,
  onSelect,
}: MapProps) {
  const night = hour < 6 || hour >= 19;
  const scene: { y: number; el: React.ReactNode }[] = [];
  function sprite(y: number, el: React.ReactNode) {
    scene.push({ y, el });
  }
  const base: React.ReactNode[] = [];
  for (let i = -4; i <= 3; i++)
    for (let j = -4; j <= 3; j++) {
      const a = i * 138,
        b = j * 138,
        x = sx(a + 69, b + 69),
        y = sy(a + 69, b + 69);
      if (x < -145 || x > 945 || y < -80 || y > 540) continue;
      const n = (i + 5) * 130 + (j + 5) * 87;
      base.push(
        <g key={n}>
          {ground(a + 13, b + 13, 112, 112, "#cece9e")}
          {ground(
            a + 16,
            b + 16,
            106,
            106,
            ["#a6bf79", "#b1c47e", "#a7be79"][Math.floor(seeded(n) * 3)],
          )}
        </g>,
      );
      const idx = lots.findIndex(([u, v]) => u === i && v === j);
      if (idx >= 0) {
        base.push(
          <g key={"path" + n}>
            {ground(a + 57, b + 76, 15, 49, "#d9caa2")}
            {ground(a + 44, b + 44, 58, 57, "#bbba88")}
          </g>,
        );
        sprite(sy(a + 22, b + 26), <Fence a={a + 22} b={b + 26} w={74} />);
        sprite(
          sy(a + 22, b + 85),
          <Fence a={a + 22} b={b + 26} w={56} axis="b" />,
        );
        sprite(
          y + 9,
          <House
            i={idx}
            night={night}
            active={(powers[idx] ?? 0) > 0}
            selected={idx === selected}
            onSelect={() => onSelect(idx)}
          />,
        );
        sprite(
          sy(a + 103, b + 38),
          <Tree
            x={sx(a + 103, b + 38)}
            y={sy(a + 103, b + 38)}
            kind={n % 4}
            scale={0.67}
          />,
        );
        sprite(
          sy(a + 94, b + 103),
          <Citizen x={sx(a + 94, b + 103)} y={sy(a + 94, b + 103)} i={idx} />,
        );
      } else if ((i === 0 && j === 0) || (i === 0 && j === 2)) {
        base.push(<ParkPond a={a + 67} b={b + 67} key={"pond" + n} />);
        sprite(y + 28, <Tree x={x + 43} y={y + 28} kind={2} scale={0.82} />);
        sprite(y - 13, <Tree x={x - 57} y={y - 13} kind={0} scale={0.86} />);
      } else {
        for (let k = 0; k < 8; k++) {
          const ta = a + 20 + seeded(n + k * 9) * 99,
            tb = b + 20 + seeded(n + k * 9 + 34) * 97;
          sprite(
            sy(ta, tb),
            <Tree
              x={sx(ta, tb)}
              y={sy(ta, tb)}
              kind={(n + k) % 4}
              scale={0.6 + seeded(n + k + 8) * 0.49}
            />,
          );
        }
      }
      for (let k = 0; k < 21; k++) {
        const ta = a + 18 + seeded(n + k + 17) * 100,
          tb = b + 18 + seeded(n + k + 72) * 100;
        base.push(
          <path
            key={n + "grass" + k}
            d={`M${sx(ta, tb)} ${sy(ta, tb)}h3v-2h2`}
            fill="none"
            stroke={k % 8 === 0 ? "#e7db92" : "#91ab6d"}
            strokeWidth="1.5"
          />,
        );
      }
      sprite(
        sy(a + 11, b + 28),
        <Lamp x={sx(a + 11, b + 28)} y={sy(a + 11, b + 28)} night={night} />,
      );
    }
  const roads = Array.from({ length: 9 }, (_, i) => (i - 4) * 138);
  return (
    <svg
      viewBox="0 0 800 420"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      role="group"
      aria-label="Interactive neighborhood map"
      style={{ display: "block", background: "#a5bf7d" }}
    >
      <style>{`.vc-house{cursor:pointer;outline:none}.vc-house:hover .vc-house-ring,.vc-house:focus-visible .vc-house-ring{stroke:#fff8a8;stroke-width:4}.vc-walker{animation:vc-stroll 9s ease-in-out infinite alternate}@keyframes vc-stroll{0%,12%{transform:translate(0,0)}85%,100%{transform:translate(8px,4px)}}@media(prefers-reduced-motion:reduce){.vc-walker{animation:none}}`}</style>
      <g shapeRendering="crispEdges">
        <rect width="800" height="420" fill="#a4bf79" />
        {roads.map((t) => (
          <g key={t}>
            {ground(t - 14, -980, 28, 1960, "#c6c7a4")}
            {ground(-980, t - 14, 1960, 28, "#c6c7a4")}
          </g>
        ))}
        {roads.map((t) => (
          <g key={t}>
            {ground(t - 10, -980, 20, 1960, "#888e83")}
            {ground(-980, t - 10, 1960, 20, "#888e83")}
          </g>
        ))}
        {roads.flatMap((a) =>
          roads.map((b) => (
            <g key={a + "," + b}>
              <path
                d={`M${pt(a + 21, b)}L${pt(a + 119, b)} M${pt(a, b + 21)}L${pt(a, b + 119)}`}
                stroke="#d4cda8"
                strokeWidth="1.5"
                strokeDasharray="9 10"
              />
              {a % 276 === 0 &&
                [0, 1, 2, 3].map((k) => (
                  <g key={k}>
                    {ground(a + 16, b - 8 + 4 * k, 6, 2, "#d5d3b6")}
                    {ground(a - 8 + k * 4, b + 16, 2, 6, "#d5d3b6")}
                  </g>
                ))}
            </g>
          )),
        )}
        {base}
        <Car x={324} y={159} reverse={false} color="#d49b57" />
        <Car x={614} y={219} reverse={true} color="#83aeb7" />
        <Car x={168} y={345} reverse={true} color="#be795e" />
        {scene
          .sort((a, b) => a.y - b.y)
          .map(({ el }, i) => (
            <React.Fragment key={i}>{el}</React.Fragment>
          ))}
        {night && (
          <rect
            width="800"
            height="420"
            fill="#222853"
            opacity=".30"
            pointerEvents="none"
          />
        )}
      </g>
    </svg>
  );
}
