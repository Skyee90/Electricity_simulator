import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApplianceSprite, kinds } from "./Interior";
import "./Workshop.css";

const componentNames: Record<string, string> = {
  motor: "Electric motor",
  heater: "Heating element",
  switch: "Switch",
  thermostat: "Thermostat",
  sensor: "Temperature sensor",
  cooling: "Cooling system",
  timer: "Timer",
  load: "Electrical load",
  control: "Control unit",
};
const fields = {
  temperature: "Device temperature (°C)",
  ambient: "Room temperature (°C)",
  current: "Current (A)",
  minutes: "Operating time (min)",
};
const actions = {
  off: "Switch off",
  on: "Switch on",
  trip: "Trip overload",
  heat_off: "Disable heating",
  heat_on: "Enable heating",
};
type Rule = {
  field: keyof typeof fields;
  op: ">" | "<";
  value: number;
  action: keyof typeof actions;
};
type Spec = {
  name: string;
  kind: string;
  color: string;
  watts: number;
  voltage: number;
  power_factor: number;
  efficiency: number;
  capacity: number;
  conductance: number;
  max_temp: number;
  current_limit: number;
  resistance?: number | null;
  standby: number;
  components: string[];
  rules: Rule[];
  modes: number[];
  mode: number;
};
const defaults: Spec = {
  name: "Workshop heater",
  kind: "custom",
  watts: 500,
  voltage: 230,
  power_factor: 1,
  efficiency: 0.92,
  capacity: 1500,
  conductance: 8,
  max_temp: 105,
  current_limit: 5,
  standby: 0,
  color: "#82ae92",
  components: ["heater", "sensor", "thermostat", "switch"],
  rules: [
    { field: "temperature", op: ">", value: 75, action: "heat_off" },
    { field: "temperature", op: "<", value: 55, action: "heat_on" },
  ],
  modes: [0.5, 1],
  mode: 1,
};
const numberFields = [
  ["watts", "Rated power", "W", 0.1, 20000],
  ["voltage", "Supply voltage", "V", 1, 480],
  ["power_factor", "Power factor", "", 0.01, 1],
  ["current_limit", "Current limit", "A", 0.01, 200],
  ["standby", "Standby power", "W", 0, 1000],
  ["efficiency", "Efficiency", "", 0.01, 1],
  ["capacity", "Thermal capacity", "J/K", 1, 1e8],
  ["conductance", "Heat conductance", "W/K", 0.01, 10000],
  ["max_temp", "Maximum temperature", "°C", 1, 500],
] as const;
const hasKey = (obj: object, key: PropertyKey) =>
  Object.prototype.hasOwnProperty.call(obj, key);
const libraryKey = "virtualcity.appliance-library.v1";
function normalize(input: Partial<Spec>): Spec {
  const spec = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof Spec)[]) {
    if (input[key] !== undefined) Object.assign(spec, { [key]: input[key] });
  }
  if (input.resistance != null) spec.resistance = input.resistance;
  return spec;
}
function validate(input: Spec): string {
  if (
    typeof input.name !== "string" ||
    !input.name.trim() ||
    input.name.trim().length > 60
  )
    return "Give the appliance a name of 1 to 60 characters.";
  if (
    !hasKey(kinds, input.kind) ||
    typeof input.color !== "string" ||
    !/^#[0-9a-f]{6}$/i.test(input.color)
  )
    return "Select a supported appliance type and colour.";
  for (const [key, label, , min, max] of numberFields) {
    if (!Number.isFinite(input[key]) || input[key] < min || input[key] > max)
      return label + " must be between " + min + " and " + max + ".";
  }
  if (
    input.resistance != null &&
    (!Number.isFinite(input.resistance) ||
      input.resistance < 0.1 ||
      input.resistance > 1e8 ||
      !input.components?.includes("heater"))
  )
    return "Resistance requires a heating element and a value of 0.1 to 100,000,000 Ω.";
  if (
    !Array.isArray(input.components) ||
    !input.components.some((c) => ["heater", "motor", "load"].includes(c)) ||
    input.components.some((c) => !hasKey(componentNames, c)) ||
    new Set(input.components).size !== input.components.length
  )
    return "Choose a motor, heating element or electrical load. Use each component once.";
  if (
    !Array.isArray(input.modes) ||
    !input.modes.length ||
    input.modes.length > 12 ||
    input.modes.some((n) => !Number.isFinite(n) || n < 0.01 || n > 1) ||
    !Number.isInteger(input.mode) ||
    input.mode < 0 ||
    input.mode >= input.modes.length
  )
    return "Choose one to twelve mode levels between 1% and 100%, then select a starting level.";
  if (
    !Array.isArray(input.rules) ||
    input.rules.length > 16 ||
    input.rules.some(
      (r) =>
        !r ||
        !hasKey(fields, r.field) ||
        !hasKey(actions, r.action) ||
        ![">", "<"].includes(r.op) ||
        r.value < -1000 ||
        r.value > 1e8 ||
        !Number.isFinite(r.value),
    )
  )
    return "Each rule needs a supported input, comparison, threshold and action.";
  if (
    input.rules.some((r) => r.action.startsWith("heat_")) &&
    !input.components.includes("heater")
  )
    return "Add a heating element to use heating actions.";
  return "";
}
function loadLibrary(): Spec[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(libraryKey) || "[]");
    return Array.isArray(data) ? data.filter((s) => !validate(s)) : [];
  } catch {
    return [];
  }
}
function exportSpec(spec: Spec) {
  const blob = new Blob([JSON.stringify(spec, null, 2)], {
    type: "application/json",
  });
  const href = URL.createObjectURL(blob),
    anchor = document.createElement("a");
  anchor.href = href;
  anchor.download =
    (spec.name.replace(/[^a-z0-9_-]+/gi, "-") || "appliance") + ".json";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export default function Workshop({
  initial,
  onSave,
  onClose,
}: {
  initial?: Partial<Spec>;
  onSave: (spec: Spec) => void;
  onClose: () => void;
}) {
  const [spec, setSpec] = useState(() => normalize(initial ?? {})),
    [tab, setTab] = useState(0);
  const [library, setLibrary] = useState(loadLibrary),
    [notice, setNotice] = useState(""),
    [error, setError] = useState("");
  const [modeText, setModeText] = useState(() =>
    spec.modes.map((n) => String(n * 100)).join(", "),
  );
  const file = useRef<HTMLInputElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current,
      previous = document.activeElement;
    el?.showModal();
    return () => {
      el?.close();
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);
  function change<K extends keyof Spec>(key: K, value: Spec[K]) {
    setSpec((s) => ({ ...s, [key]: value }));
    setError("");
    setNotice("");
  }
  function replace(s: Spec) {
    setSpec({ ...s });
    setModeText(s.modes.map((n) => String(n * 100)).join(", "));
    setError("");
  }
  function checked(): Spec | null {
    const s = { ...spec, name: spec.name.trim() };
    const problem = validate(s);
    if (problem) {
      setError(problem);
      return null;
    }
    return s;
  }
  async function importFile(f: File | undefined) {
    if (!f) return;
    try {
      if (f.size > 64000) throw Error("Choose a template smaller than 64 KB.");
      const raw: unknown = JSON.parse(await f.text());
      if (
        !raw ||
        typeof raw !== "object" ||
        Array.isArray(raw) ||
        !hasKey(raw, "name") ||
        !hasKey(raw, "watts")
      )
        throw Error(
          "Choose an appliance template with a name and rated power.",
        );
      const s = normalize(raw as Partial<Spec>),
        problem = validate(s);
      if (problem) throw Error(problem);
      replace(s);
      setNotice("Template imported. Review it before applying.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read template.");
    }
  }
  function saveTemplate() {
    const s = checked();
    if (!s) return;
    const next = [s, ...library.filter((a) => a.name !== s.name)].slice(0, 50);
    try {
      localStorage.setItem(libraryKey, JSON.stringify(next));
      setLibrary(next);
      setNotice("Template saved in this browser.");
    } catch {
      setError(
        "Browser storage is unavailable. Export the template to keep a copy.",
      );
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const s = checked();
    if (s) onSave(s);
  }
  const patchRule = (i: number, p: Partial<Rule>) =>
    change(
      "rules",
      spec.rules.map((r, j) => (i === j ? { ...r, ...p } : r)),
    );
  return (
    <dialog
      ref={dialog}
      className="ws-dialog"
      aria-labelledby="ws-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <form onSubmit={submit} noValidate>
        <header className="ws-header">
          <div>
            <span className="ws-kicker">Virtual City · Workshop</span>
            <h2 id="ws-title">
              {initial ? "Configure appliance" : "Appliance builder"}
            </h2>
          </div>
          <button
            type="button"
            className="ws-close"
            aria-label="Close appliance builder"
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <div className="ws-layout">
          <aside className="ws-preview">
            <div className="ws-preview-art">
              <ApplianceSprite kind={spec.kind} color={spec.color} active />
            </div>
            <strong>{spec.name || "Untitled appliance"}</strong>
            <span>
              {kinds[spec.kind]} · {spec.watts || 0} W
            </span>
            <hr />
            <label className="ws-field">
              Saved templates
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value !== "") {
                    replace(library[Number(e.target.value)]);
                    setNotice("Template loaded.");
                  }
                }}
              >
                <option value="">Choose a template</option>
                {library.map((s, i) => (
                  <option key={i} value={i}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="ws-tools">
              <button type="button" onClick={saveTemplate}>
                Save template
              </button>
              <button
                type="button"
                onClick={() => {
                  const s = checked();
                  if (s) {
                    replace({ ...s, name: s.name.slice(0, 53) + " (copy)" });
                    setNotice("Template duplicated in the editor.");
                  }
                }}
              >
                Duplicate template
              </button>
              <button type="button" onClick={() => file.current?.click()}>
                Import JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  const s = checked();
                  if (s) exportSpec(s);
                }}
              >
                Export JSON
              </button>
            </div>
            <input
              type="file"
              hidden
              accept=".json,application/json"
              ref={file}
              onChange={(e) => {
                void importFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </aside>
          <section className="ws-editor">
            <nav className="ws-tabs" aria-label="Workshop sections">
              {["Design", "Physics", "Rules"].map((t, i) => (
                <button
                  type="button"
                  aria-pressed={tab === i}
                  key={t}
                  onClick={() => setTab(i)}
                >
                  {t}
                </button>
              ))}
            </nav>
            {tab === 0 && (
              <>
                <div className="ws-field-grid">
                  <label className="ws-field ws-wide">
                    Appliance name
                    <input
                      maxLength={60}
                      value={spec.name}
                      onChange={(e) => change("name", e.target.value)}
                    />
                  </label>
                  <label className="ws-field">
                    Appliance type
                    <select
                      value={spec.kind}
                      onChange={(e) => change("kind", e.target.value)}
                    >
                      {Object.entries(kinds).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="ws-field">
                    Enclosure colour
                    <input
                      type="color"
                      value={spec.color}
                      onChange={(e) => change("color", e.target.value)}
                    />
                  </label>
                </div>
                <h3>Components</h3>
                <div className="ws-components">
                  {Object.entries(componentNames).map(([k, v]) => (
                    <label key={k}>
                      <input
                        type="checkbox"
                        checked={spec.components.includes(k)}
                        onChange={(e) =>
                          change(
                            "components",
                            e.target.checked
                              ? [...spec.components, k]
                              : spec.components.filter((c) => c !== k),
                          )
                        }
                      />
                      {v}
                    </label>
                  ))}
                </div>
                <h3>Operating modes</h3>
                <div className="ws-field-grid">
                  <label className="ws-field">
                    Mode levels (%)
                    <input
                      value={modeText}
                      placeholder="50, 100"
                      onChange={(e) => {
                        setModeText(e.target.value);
                        const modes = e.target.value
                          .split(",")
                          .map((s) => Number(s.trim()) / 100);
                        setSpec((s) => ({
                          ...s,
                          modes,
                          mode: Math.min(s.mode, modes.length - 1),
                        }));
                      }}
                    />
                  </label>
                  <label className="ws-field">
                    Selected mode
                    <select
                      value={spec.mode}
                      onChange={(e) => change("mode", Number(e.target.value))}
                    >
                      {spec.modes.map((n, i) => (
                        <option key={i} value={i}>
                          {Number.isFinite(n)
                            ? Number((n * 100).toFixed(2))
                            : "?"}
                          %
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </>
            )}
            {tab === 1 && (
              <>
                <h3>Electrical &amp; thermal properties</h3>
                <div className="ws-field-grid">
                  {numberFields.map(([key, label, unit, min, max]) => (
                    <label key={key} className="ws-field">
                      {label}
                      {unit && " (" + unit + ")"}
                      <input
                        type="number"
                        min={min}
                        max={max}
                        step="any"
                        value={Number.isFinite(spec[key]) ? spec[key] : ""}
                        onChange={(e) => change(key, e.target.valueAsNumber)}
                      />
                    </label>
                  ))}
                  {spec.components.includes("heater") && (
                    <label className="ws-field">
                      Element resistance (Ω)
                      <input
                        type="number"
                        min=".1"
                        max="100000000"
                        step="any"
                        placeholder="Optional"
                        value={spec.resistance ?? ""}
                        onChange={(e) =>
                          change(
                            "resistance",
                            e.target.value === ""
                              ? null
                              : e.target.valueAsNumber,
                          )
                        }
                      />
                    </label>
                  )}
                </div>
              </>
            )}
            {tab === 2 && (
              <>
                <h3>Behaviour rules</h3>
                <p className="ws-explain">
                  Choose a measurement, a threshold and the action it triggers.
                </p>
                {spec.rules.map((r, i) => (
                  <div className="ws-rule" key={i}>
                    <div className="ws-rule-heading">
                      <strong>Rule {i + 1}</strong>
                      <button
                        type="button"
                        onClick={() =>
                          change(
                            "rules",
                            spec.rules.filter((_, j) => i !== j),
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                    <div className="ws-field-grid">
                      <label className="ws-field">
                        Measurement
                        <select
                          value={r.field}
                          onChange={(e) =>
                            patchRule(i, {
                              field: e.target.value as Rule["field"],
                            })
                          }
                        >
                          {Object.entries(fields).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="ws-field">
                        Condition
                        <select
                          value={r.op}
                          onChange={(e) =>
                            patchRule(i, { op: e.target.value as Rule["op"] })
                          }
                        >
                          <option value=">">Above</option>
                          <option value="<">Below</option>
                        </select>
                      </label>
                      <label className="ws-field">
                        Threshold
                        <input
                          type="number"
                          step="any"
                          value={Number.isFinite(r.value) ? r.value : ""}
                          onChange={(e) =>
                            patchRule(i, { value: e.target.valueAsNumber })
                          }
                        />
                      </label>
                      <label className="ws-field">
                        Action
                        <select
                          value={r.action}
                          onChange={(e) =>
                            patchRule(i, {
                              action: e.target.value as Rule["action"],
                            })
                          }
                        >
                          {Object.entries(actions).map(([k, v]) => (
                            <option value={k} key={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="ws-add-rule"
                  disabled={spec.rules.length >= 16}
                  onClick={() =>
                    change("rules", [
                      ...spec.rules,
                      {
                        field: "temperature",
                        op: ">",
                        value: 80,
                        action: "off",
                      },
                    ])
                  }
                >
                  + Add rule
                </button>
              </>
            )}
          </section>
        </div>
        <footer className="ws-footer">
          <span
            className={error ? "ws-error" : "ws-notice"}
            role={error ? "alert" : "status"}
          >
            {error || notice}
          </span>
          <button type="submit" className="ws-primary">
            {initial ? "Apply changes" : "Add to household"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
