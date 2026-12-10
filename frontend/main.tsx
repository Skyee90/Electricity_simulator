import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import CityMap from "./CityMap";
import Workshop from "./Workshop";
import Interior, { ApplianceSprite } from "./Interior";
import { Icon } from "./Icons";
import "./style.css";

type Data = Record<string, any>;
const fmt = (n: number, d = 2) =>
  n.toLocaleString("en-IN", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
const specs = (a: Data) =>
  Object.fromEntries(
    Object.entries(a).filter(
      ([k]) =>
        ![
          "on",
          "temperature",
          "energy",
          "month_energy",
          "seconds_on",
          "run_seconds",
          "wear",
          "failure",
          "heating",
          "cycling",
          "chamber",
          "power",
          "current",
        ].includes(k),
    ),
  );
async function request(cmd?: Data, path = "/api/world") {
  const response = await fetch(
    path,
    cmd
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cmd),
        }
      : {},
  );
  if (!response.ok) {
    const error = await response.json();
    throw Error(String(error.detail || "Request failed"));
  }
  return response.json();
}
function download(name: string, data: any) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={onClose} className="dialog">
      <div className="dialog-title">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={onClose}>
          <Icon name="x" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Metric({
  icon,
  title,
  value,
  unit,
  tone,
}: {
  icon: string;
  title: string;
  value: string;
  unit: string;
  tone: string;
}) {
  return (
    <div className={"metric " + tone}>
      <div className="metric-icon">
        <Icon name={icon} size={23} />
      </div>
      <div>
        <span>{title}</span>
        <strong>
          {value} <small>{unit}</small>
        </strong>
      </div>
    </div>
  );
}
function App() {
  const [world, setWorld] = useState<Data | null>(null),
    [house, setHouse] = useState(0),
    [tab, setTab] = useState("City overview"),
    [panel, setPanel] = useState(""),
    [device, setDevice] = useState(0),
    [template, setTemplate] = useState<Data>(),
    [edit, setEdit] = useState(false),
    [speed, setSpeed] = useState(1),
    [play, setPlay] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [jump, setJump] = useState("3600"),
    [reduction, setReduction] = useState(0.25);
  const locked = useRef(false),
    upload = useRef<HTMLInputElement>(null);
  async function run(cmd?: Data) {
    if (locked.current) return false;
    locked.current = true;
    setBusy(true);
    try {
      setWorld(await request(cmd));
      setError("");
      return true;
    } catch (e) {
      setError(String((e as Error).message));
      setPlay(false);
      return false;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    void run();
  }, []);
  useEffect(() => {
    if (!play) return;
    let last = performance.now();
    const timer = setInterval(() => {
      if (locked.current) return;
      const now = performance.now(),
        seconds = Math.min(
          86400 * 31,
          Math.floor(((now - last) * speed) / 1000),
        );
      if (seconds) {
        last += (seconds * 1000) / speed;
        void run({ action: "advance", seconds });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [play, speed]);
  if (!world)
    return (
      <main className="loading">
        <h1>Gridgrove</h1>
        <p>{error || "Opening your city…"}</p>
        {error && <button onClick={() => run()}>Reconnect</button>}
      </main>
    );
  const homes = world.houses as Data[],
    h = homes[house],
    devices = h.appliances as Data[],
    a = devices[device],
    hour = Math.floor(world.time / 3600) % 24,
    date = new Date(world.date + "Z"),
    sum = (key: string) => homes.reduce((n, v) => n + v[key], 0),
    night = hour < 6 || hour >= 18;
  const open = (p: string) => {
    setPlay(false);
    setPanel(p);
  };
  function workshop(data?: Data, editing = false) {
    setTemplate(data ? specs(data) : undefined);
    setEdit(editing);
    open("workshop");
  }
  function inspect(i: number) {
    setDevice(i);
    open("device");
  }
  const change = (action: string, rest: Data = {}) =>
    run({ action, house, device, ...rest });
  const houseSelect = (i: number) => {
    setHouse(i);
    setDevice(0);
  };
  const tariff = world.tariff;
  const cost = (e: number) => {
    let total = tariff.fixed + tariff.extra,
      last = 0;
    for (const [limit, rate] of tariff.slabs) {
      total += Math.max(0, Math.min(e, limit) - last) * rate;
      last = limit;
    }
    return total + Math.max(0, e - last) * tariff.rate;
  };
  const top = [...devices].sort((a, b) => b.month_energy - a.month_energy)[0],
    save = (a?.month_energy || 0) * reduction;
  return (
    <>
      <header>
        <div className="header-wrap">
          <div className="brand">
            <b className="brand-icon">ϟ</b>
            <div>
              Gridgrove<small>ELECTRICITY SANDBOX</small>
            </div>
          </div>
          <nav>
            {["City overview", "Energy lab", "Workshop"].map((name, i) => (
              <button
                key={name}
                className={tab === name ? "active" : ""}
                onClick={() =>
                  name === "Workshop"
                    ? workshop()
                    : (setTab(name), setPanel(""))
                }
              >
                <Icon name={["city", "chart", "tool"][i]} />
                {name}
              </button>
            ))}
          </nav>
          <button
            aria-label="World settings"
            className="world-settings"
            onClick={() => open("settings")}
          >
            <Icon name="settings" />
            <span>World settings</span>
          </button>
        </div>
      </header>
      <main>
        <div className="intro">
          <div>
            <div className="eyebrow">
              <i /> VIRTUAL CITY SIMULATOR
            </div>
            <h1>{tab}</h1>
            <p>
              {tab === "City overview"
                ? "Explore the neighborhood and experiment with household electricity."
                : "Compare household demand, electricity bills and energy-saving experiments."}
            </p>
          </div>
          <div className="date">
            <Icon name={night ? "moon" : "sun"} size={27} />
            <div>
              <b>
                {date.toLocaleTimeString("en-GB", {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "UTC",
                })}
              </b>
              <small>
                {date.toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  timeZone: "UTC",
                })}
              </small>
            </div>
          </div>
        </div>
        {error && (
          <div role="alert" className="alert">
            {error} <button onClick={() => setError("")}>Dismiss</button>
          </div>
        )}
        <div className="metrics">
          <Metric
            title="Live city demand"
            icon="bolt"
            tone="yellow"
            value={fmt(sum("power") / 1000)}
            unit="kW"
          />
          <Metric
            title="Energy used today"
            icon="chart"
            tone="mint"
            value={fmt(sum("daily"))}
            unit="kWh"
          />
          <Metric
            title="Month-to-date bill"
            icon="wallet"
            tone="lilac"
            value={"₹" + fmt(sum("cost"), 0)}
            unit=""
          />
          <Metric
            title="Households"
            icon="home"
            tone="peach"
            value="10"
            unit="homes"
          />
        </div>
        {tab === "City overview" ? (
          <div className="dashboard">
            <section className="card map-card">
              <div className="card-title">
                <div>
                  <div className="eyebrow">CITY MAP</div>
                  <h2>Grove District</h2>
                </div>
                <span className="badge">
                  <i />
                  {world.auto ? "Autonomous" : "Manual mode"}
                </span>
              </div>
              <div className="map-wrap">
                <CityMap
                  powers={homes.map((h) => h.power)}
                  selected={house}
                  hour={hour}
                  onSelect={houseSelect}
                />
                <span className="weather">
                  <Icon name={night ? "moon" : "sun"} size={15} />
                  {fmt(world.ambient, 0)}°C
                </span>
              </div>
              <div className="legend">
                <span>
                  <i /> Drawing power
                </span>
                <span>
                  <i /> Idle
                </span>
                <small>Select a house to inspect</small>
              </div>
              <div className="playback">
                <div className="section-title">
                  <Icon name="clock" />
                  <h3>Simulation controls</h3>
                  <small>
                    {busy ? "Updating" : play ? "Running" : "Paused"}
                  </small>
                </div>
                <div className="play-row">
                  <button className="primary" onClick={() => setPlay(!play)}>
                    <Icon name={play ? "pause" : "play"} size={14} />
                    {play ? "Pause" : "Play"}
                  </button>
                  <div className="speeds">
                    {[1, 10, 60, 3600].map((n) => (
                      <button
                        key={n}
                        aria-pressed={speed === n}
                        className={speed === n ? "chosen" : ""}
                        onClick={() => setSpeed(n)}
                      >
                        {n}×
                      </button>
                    ))}
                  </div>
                  <div className="advance">
                    <select
                      aria-label="Advance interval"
                      value={jump}
                      onChange={(e) => setJump(e.target.value)}
                    >
                      {[
                        ["3600", "1 hour"],
                        ["86400", "1 day"],
                        ["604800", "1 week"],
                        ["month", "1 month"],
                      ].map(([v, s]) => (
                        <option key={v} value={v}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button
                      aria-label="Advance simulation"
                      disabled={busy}
                      onClick={() => {
                        setPlay(false);
                        void change("advance", {
                          seconds: jump === "month" ? jump : Number(jump),
                        });
                      }}
                    >
                      <Icon name="step" size={15} /> Advance
                    </button>
                  </div>
                </div>
              </div>
            </section>
            <section className="card inspector">
              <div className="card-title">
                <div>
                  <div className="eyebrow">HOUSEHOLD INSPECTOR</div>
                  <h2>{h.name}</h2>
                </div>
                <span className="house-num">
                  H{String(house + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="resident">
                <span>
                  <Icon name="user" size={15} />
                  {h.resident.name}
                </span>
                <b>
                  <Icon name="bolt" size={13} />
                  {fmt(h.power, 0)} W
                </b>
              </div>
              <div className="room">
                <Interior
                  house={{ appliances: h.appliances }}
                  onSelect={inspect}
                />
              </div>
              <div className="appliance-title">
                <h3>
                  Appliances <small>{devices.length}</small>
                </h3>
                <button onClick={() => open("add")}>
                  <Icon name="plus" size={13} /> Add
                </button>
              </div>
              <div className="devices">
                {devices.map((v, i) => (
                  <div className="device" key={i}>
                    <button className="device-name" onClick={() => inspect(i)}>
                      <div className="sprite">
                        <ApplianceSprite
                          kind={v.kind}
                          active={v.on}
                          color={v.color}
                        />
                      </div>
                      <div>
                        <b>{v.name}</b>
                        <small>{v.failure || v.watts + " W rated"}</small>
                      </div>
                    </button>
                    <button
                      className={"switch " + (v.on ? "on" : "")}
                      role="switch"
                      aria-checked={v.on}
                      aria-label={"Switch " + v.name}
                      disabled={busy || !!v.failure}
                      onClick={() => change("toggle", { device: i })}
                    >
                      <i />
                    </button>
                  </div>
                ))}
              </div>
              <button className="details" onClick={() => setTab("Energy lab")}>
                <Icon name="chart" size={15} /> Household energy details
              </button>
            </section>
          </div>
        ) : (
          <div className="lab">
            <section className="card lab-card">
              <h2>Household comparison</h2>
              <p>Current month · select a home</p>
              {homes.map((v, i) => (
                <button
                  key={i}
                  className={"bar-row " + (house === i ? "picked" : "")}
                  onClick={() => houseSelect(i)}
                >
                  <span>{v.name}</span>
                  <i>
                    <b
                      style={{
                        width:
                          (100 * v.monthly) /
                            Math.max(...homes.map((h) => h.monthly), 0.001) +
                          "%",
                      }}
                    />
                  </i>
                  <strong>{fmt(v.monthly)} kWh</strong>
                </button>
              ))}
            </section>
            <section className="card lab-card">
              <div className="eyebrow">HOUSEHOLD ENERGY</div>
              <h2>{h.name}</h2>
              <div className="readings">
                {[
                  ["Today", fmt(h.daily) + " kWh"],
                  ["This month", fmt(h.monthly) + " kWh"],
                  ["Bill so far", "₹" + fmt(h.cost)],
                  ["Projected bill", "₹" + fmt(h.estimate)],
                  ["Monthly budget", "₹" + fmt(h.resident.budget)],
                ].map(([k, v]) => (
                  <div key={k}>
                    <small>{k}</small>
                    <b>{v}</b>
                  </div>
                ))}
              </div>
              <h3>Hourly consumption</h3>
              {h.history.length > 0 && (
                <p>
                  Last {Math.min(24, h.history.length)} completed hours · peak{" "}
                  {fmt(
                    Math.max(
                      ...h.history.slice(-24).map((p: number[]) => p[1]),
                    ),
                    3,
                  )}{" "}
                  kWh
                </p>
              )}
              {h.history.length ? (
                <div className="hist">
                  {h.history.slice(-24).map(([t, e]: number[]) => (
                    <div
                      key={t}
                      style={{
                        height:
                          Math.max(
                            2,
                            (100 * e) /
                              Math.max(
                                0.001,
                                ...h.history
                                  .slice(-24)
                                  .map((p: number[]) => p[1]),
                              ),
                          ) + "%",
                      }}
                      title={
                        new Date(Date.UTC(2026, 0, 1) + t * 1000)
                          .toISOString()
                          .slice(0, 16) +
                        " · " +
                        fmt(e) +
                        " kWh"
                      }
                    />
                  ))}
                </div>
              ) : (
                <p>Advance one hour to record the first reading.</p>
              )}
              <h3>Energy-saving experiment</h3>
              {h.estimate > h.resident.budget && (
                <p>
                  The projected bill exceeds the monthly budget by ₹
                  {fmt(h.estimate - h.resident.budget)}.
                </p>
              )}
              {devices
                .filter((v) => !v.on && v.standby > 0 && !v.failure)
                .map((v, i) => (
                  <p key={i}>
                    {v.name} draws {fmt(v.standby, 1)} W in standby.
                    Disconnecting it for eight hours saves{" "}
                    {fmt((v.standby * 8) / 1000, 3)} kWh.
                  </p>
                ))}
              <p>
                {top?.month_energy > 0
                  ? top.name +
                    " leads this home at " +
                    fmt(top.month_energy) +
                    " kWh this month."
                  : "Run the city to measure appliance use."}
              </p>
              {a && (
                <>
                  <select
                    aria-label="Experiment appliance"
                    value={device}
                    onChange={(e) => setDevice(+e.target.value)}
                  >
                    {devices.map((v, i) => (
                      <option key={i} value={i}>
                        {v.name} · {fmt(v.month_energy)} kWh
                      </option>
                    ))}
                  </select>
                  <label className="range">
                    Reduce operating energy by {Math.round(reduction * 100)}%
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step=".05"
                      value={reduction}
                      onChange={(e) => setReduction(+e.target.value)}
                    />
                  </label>
                  <div className="saving">
                    Alternative household · {fmt(h.monthly - save)} kWh
                    <br />
                    <b>
                      Save {fmt(save)} kWh and ₹
                      {fmt(cost(h.monthly) - cost(h.monthly - save))}
                    </b>
                  </div>
                </>
              )}
              <h3>Monthly billing history</h3>
              {h.bills.length ? (
                h.bills
                  .slice()
                  .reverse()
                  .map((v: Data) => (
                    <p key={v.month}>
                      {v.month} · {fmt(v.energy)} kWh · ₹{fmt(v.cost)}
                    </p>
                  ))
              ) : (
                <p>Your first bill closes on 1 February.</p>
              )}
            </section>
          </div>
        )}
        <footer>
          <span>
            <i /> Local simulation
          </span>
          <span>Illustrative electricity tariff · INR</span>
        </footer>
      </main>
      {panel === "workshop" && (
        <Workshop
          initial={template}
          onClose={() => setPanel("")}
          onSave={async (spec) => {
            if (await change(edit ? "edit" : "add", { spec })) setPanel("");
          }}
        />
      )}
      {panel === "add" && (
        <Dialog title="Add an appliance" onClose={() => setPanel("")}>
          <div className="catalog">
            {Object.entries(world.catalog).map(([key, v]: [string, any]) => (
              <button
                key={key}
                disabled={busy}
                onClick={async () => {
                  if (await change("add", { spec: specs(v) })) setPanel("");
                }}
              >
                <ApplianceSprite kind={key} />
                <b>{v.name}</b>
                <small>{v.watts} W</small>
              </button>
            ))}
          </div>
          <button className="primary" onClick={() => workshop()}>
            Build a custom appliance
          </button>
        </Dialog>
      )}
      {panel === "device" && a && (
        <Dialog title={a.name} onClose={() => setPanel("")}>
          <p>
            {a.failure || (a.on ? "Switched on" : "Switched off")} · {h.name}
          </p>
          <div className="readings">
            {[
              ["Real power", fmt(a.power) + " W"],
              ["Current", fmt(a.current) + " A"],
              ["Temperature", fmt(a.temperature, 1) + " °C"],
              ["Condition", fmt((1 - a.wear) * 100, 1) + "%"],
              ["Operating time", fmt(a.seconds_on / 3600) + " h"],
              ["Total energy", fmt(a.energy) + " kWh"],
            ].map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <b>{v}</b>
              </div>
            ))}
          </div>
          <div className="actions">
            <button onClick={() => workshop(a, true)}>Configure</button>
            <button onClick={() => workshop(a)}>Duplicate</button>
            {a.failure && (
              <button onClick={() => change("repair")}>Repair</button>
            )}
            <button
              onClick={async () => {
                if (
                  confirm("Remove " + a.name + " from this home?") &&
                  (await change("remove"))
                ) {
                  setDevice(0);
                  setPanel("");
                }
              }}
            >
              Remove
            </button>
          </div>
        </Dialog>
      )}
      {panel === "settings" && (
        <Dialog title="World settings" onClose={() => setPanel("")}>
          <Settings world={world} house={house} change={change} />
          <hr />
          <div className="actions">
            <button
              onClick={async () => {
                try {
                  download(
                    "gridgrove-world.json",
                    await request(undefined, "/api/world?export=true"),
                  );
                } catch (e) {
                  setError(String(e));
                }
              }}
            >
              Export world
            </button>
            <button onClick={() => upload.current?.click()}>
              Import world
            </button>
            <button
              onClick={async () => {
                if (
                  confirm("Reset all ten homes, meters and bills?") &&
                  (await change("reset"))
                ) {
                  houseSelect(0);
                  setPanel("");
                }
              }}
            >
              Reset world
            </button>
          </div>
          <input
            hidden
            ref={upload}
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                if (file.size > 3000000) throw Error("File exceeds 3 MB");
                const data = JSON.parse(await file.text());
                if (
                  confirm("Replace this world with the imported world?") &&
                  (await change("import", { world: data }))
                ) {
                  houseSelect(0);
                  setPanel("");
                }
              } catch (err) {
                setError(String(err));
              }
              e.target.value = "";
            }}
          />
        </Dialog>
      )}
      {panel && error && (
        <div className="toast" role="alert">
          {error}
        </div>
      )}
    </>
  );
}
function Settings({
  world,
  house,
  change,
}: {
  world: Data;
  house: number;
  change: (a: string, r?: Data) => Promise<boolean>;
}) {
  const r = world.houses[house].resident,
    t = world.tariff,
    [note, setNote] = useState("");
  return (
    <>
      <label className="check">
        <input
          type="checkbox"
          checked={world.auto}
          onChange={(e) => change("auto", { value: e.target.checked })}
        />{" "}
        Residents follow their schedules
      </label>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const slabs = String(f.get("slabs")).trim();
          if (
            await change("tariff", {
              tariff: {
                rate: Number(f.get("rate")),
                fixed: Number(f.get("fixed")),
                extra: Number(f.get("extra")),
                slabs: slabs
                  ? slabs.split(",").map((s) => s.split("@").map(Number))
                  : [],
              },
            })
          )
            setNote("Tariff saved.");
        }}
      >
        <h3>Illustrative monthly tariff</h3>
        <div className="formgrid">
          {[
            ["rate", "Base / overflow ₹ per kWh"],
            ["fixed", "Fixed charge ₹"],
            ["extra", "Additional charge ₹"],
          ].map(([k, v]) => (
            <label key={k}>
              {v}
              <input
                name={k}
                type="number"
                min="0"
                step=".01"
                required
                defaultValue={t[k]}
              />
            </label>
          ))}
        </div>
        <label>
          Progressive slabs (upper kWh @ rate, separated by commas)
          <input
            name="slabs"
            placeholder="100@4, 250@6"
            defaultValue={t.slabs.map((s: number[]) => s.join("@")).join(", ")}
          />
        </label>
        <button>Save tariff</button>
      </form>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          if (
            await change("resident", {
              resident: {
                ...r,
                ...Object.fromEntries(
                  ["wake", "leave", "return_hour", "sleep", "budget"].map(
                    (k) => [k, Number(f.get(k))],
                  ),
                ),
              },
            })
          )
            setNote("Routine saved.");
        }}
      >
        <h3>{r.name}’s routine</h3>
        <div className="formgrid">
          {[
            ["wake", "Wake hour"],
            ["leave", "Leave hour"],
            ["return_hour", "Return hour"],
            ["sleep", "Sleep hour"],
            ["budget", "Budget ₹"],
          ].map(([k, v]) => (
            <label key={k}>
              {v}
              <input
                name={k}
                type="number"
                min={k === "budget" ? 1 : 0}
                max={k === "budget" ? 10000000 : 23}
                required
                defaultValue={r[k]}
              />
            </label>
          ))}
        </div>
        <button>Save routine</button>
      </form>
      <span role="status">{note}</span>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
