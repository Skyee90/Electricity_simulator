"""Deterministic teaching models. All time is simulated seconds from Jan 1, 2026."""

from __future__ import annotations
from dataclasses import asdict, dataclass, field
from abc import ABC, abstractmethod
from datetime import datetime, timedelta
from calendar import monthrange
from math import exp, isfinite, pi, sin
from typing import Any

START = datetime(2026, 1, 1)
CATALOG = {
    "fan": ("Ceiling fan", 75),
    "light": ("LED bulb", 10),
    "tv": ("Television", 100),
    "fridge": ("Refrigerator", 150),
    "ac": ("Air conditioner", 1400),
    "washer": ("Washing machine", 500),
    "heater": ("Electric heater", 1200),
    "computer": ("Computer", 200),
    "pump": ("Water pump", 750),
    "kettle": ("Electric kettle", 1500),
}
COMPONENTS = {
    "motor",
    "heater",
    "switch",
    "thermostat",
    "sensor",
    "cooling",
    "timer",
    "load",
    "control",
}


def number(value: Any, low: float, high: float) -> float:
    if (
        type(value) not in (int, float)
        or not isfinite(value)
        or not low <= value <= high
    ):
        raise ValueError(f"Expected a number between {low:g} and {high:g}")
    return value


def label(value: Any, length: int = 60) -> str:
    if not isinstance(value, str) or not value.strip() or len(value) > length:
        raise ValueError("Enter a short, non-empty name")
    return value.strip()


@dataclass
class BehaviourRule:
    field: str
    op: str
    value: float
    action: str

    def __post_init__(self):
        if (
            self.field not in ("temperature", "ambient", "current", "minutes")
            or self.op not in (">", "<")
            or self.action not in ("off", "on", "trip", "heat_off", "heat_on")
        ):
            raise ValueError("Unsupported rule")
        number(self.value, -1000, 1e8)

    def matches(self, readings: dict) -> bool:
        reading = readings[self.field]
        return reading > self.value if self.op == ">" else reading < self.value


class ElectricalComponent(ABC):
    @abstractmethod
    def power(self, appliance: Appliance) -> float:
        """Return real input watts when energized."""


class Motor(ElectricalComponent):
    def power(self, appliance: Appliance) -> float:
        return appliance.watts * appliance.modes[appliance.mode] ** 3


class HeatingElement(ElectricalComponent):
    def power(self, appliance: Appliance) -> float:
        watts = (
            appliance.voltage**2 / appliance.resistance
            if appliance.resistance
            else appliance.watts
        )
        return watts * appliance.modes[appliance.mode] if appliance.heating else 0


class Load(ElectricalComponent):
    def power(self, appliance: Appliance) -> float:
        return appliance.watts * appliance.modes[appliance.mode]


@dataclass
class Appliance:
    name: str
    kind: str
    watts: float
    voltage: float = 230
    power_factor: float = 1
    efficiency: float = 0.85
    capacity: float = 4000
    conductance: float = 6
    max_temp: float = 95
    current_limit: float = 16
    resistance: float | None = None
    standby: float = 0
    components: list[str] = field(default_factory=lambda: ["load", "switch"])
    rules: list = field(default_factory=list)
    modes: list = field(default_factory=lambda: [1.0])
    mode: int = 0
    color: str = "#40a17c"
    on: bool = False
    temperature: float = 26
    energy: float = 0
    month_energy: float = 0
    seconds_on: float = 0
    run_seconds: float = 0
    wear: float = 0
    failure: str = ""
    heating: bool = True
    cycling: bool = True
    chamber: float = 6

    def __post_init__(self):
        import re

        self.name = label(self.name)
        if self.kind not in {*CATALOG, "custom"} or not re.fullmatch(
            r"#[a-fA-F0-9]{6}", self.color
        ):
            raise ValueError("Unsupported type or colour")
        for key, limits in {
            "watts": (0.1, 20000),
            "voltage": (1, 480),
            "power_factor": (0.01, 1),
            "efficiency": (0.01, 1),
            "capacity": (1, 1e8),
            "conductance": (0.01, 10000),
            "max_temp": (1, 500),
            "current_limit": (0.01, 200),
            "standby": (0, 1000),
            "temperature": (-100, 1e9),
            "wear": (0, 1),
            "chamber": (-100, 100),
            **{
                key: (0, 1e15)
                for key in ("energy", "month_energy", "run_seconds", "seconds_on")
            },
        }.items():
            number(getattr(self, key), *limits)
        if self.resistance is not None:
            number(self.resistance, 0.1, 1e8)
            if "heater" not in self.components:
                raise ValueError("Resistance requires a heating element")
        if (
            not isinstance(self.modes, list)
            or not 1 <= len(self.modes) <= 12
            or type(self.mode) is not int
            or not 0 <= self.mode < len(self.modes)
        ):
            raise ValueError("Choose a valid operating mode")
        for fraction in self.modes:
            number(fraction, 0.01, 1)
        if (
            not isinstance(self.components, list)
            or not self.components
            or len(self.components) > 9
            or not set(self.components) <= COMPONENTS
            or not set(self.components) & {"heater", "motor", "load"}
            or len(set(self.components)) != len(self.components)
        ):
            raise ValueError(
                "Choose supported components and at least one electrical load"
            )
        if not isinstance(self.rules, list) or len(self.rules) > 16:
            raise ValueError("Use up to 16 rules")
        self.rules = [
            BehaviourRule(**r) if isinstance(r, dict) else r for r in self.rules
        ]
        if any(not isinstance(r, BehaviourRule) for r in self.rules):
            raise ValueError("Invalid rule")
        if (
            any(type(v) is not bool for v in (self.on, self.heating, self.cycling))
            or not isinstance(self.failure, str)
            or len(self.failure) > 100
        ):
            raise ValueError("Invalid operating state")
        parts = {"motor": Motor, "heater": HeatingElement, "load": Load}
        self._loads = [parts[key]() for key in self.components if key in parts]

    @property
    def power(self) -> float:
        if self.failure:
            return 0
        if not self.on or not self.cycling:
            return self.standby
        return sum(part.power(self) for part in self._loads) / len(self._loads)

    @property
    def current(self) -> float:
        return self.power / (self.voltage * self.power_factor)

    def advance(self, seconds: int, ambient: float) -> float:
        if self.kind in ("fridge", "ac"):
            target, span = (4, 2) if self.kind == "fridge" else (23, 1)
            if self.chamber >= target + span:
                self.cycling = True
            if self.chamber <= target - span:
                self.cycling = False
        readings = dict(
            temperature=self.temperature,
            ambient=ambient,
            current=self.current,
            minutes=self.run_seconds / 60,
        )
        for rule in self.rules:
            if rule.matches(readings):
                if rule.action in ("on", "off"):
                    self.on = rule.action == "on"
                elif rule.action == "trip":
                    self.failure = "Control rule tripped"
                else:
                    self.heating = rule.action == "heat_on"
        if self.current > self.current_limit:
            self.failure = "Overcurrent protection tripped"
        power = self.power
        active = self.on and not self.failure and power > 0 and self.cycling
        if self.kind in ("fridge", "ac"):
            target = ambient - (45 if self.kind == "fridge" else 15) * (
                power / self.watts if active else 0
            )
            self.chamber = target + (self.chamber - target) * exp(-seconds / 1800)
        conductance = (
            self.conductance
            * (1.5 if "cooling" in self.components else 1)
            * (1 - 0.35 * self.wear)
        )
        heat = power * (0.9 if "heater" in self.components else 1 - self.efficiency)
        equilibrium = ambient + heat / conductance
        self.temperature = equilibrium + (self.temperature - equilibrium) * exp(
            -conductance * seconds / self.capacity
        )
        if active:
            self.seconds_on += seconds
            self.run_seconds += seconds
            self.wear = min(
                1,
                self.wear
                + seconds / (3600 * 60000) * (1 + max(0, self.temperature - 65) / 10),
            )
        elif not self.on or self.failure:
            self.run_seconds = 0
        if self.temperature > self.max_temp and not self.failure:
            self.failure = "Thermal limit exceeded"
        if self.wear >= 1 and not self.failure:
            self.failure = "Component worn out"
        if self.failure:
            self.on = False
        energy = power * seconds / 3600000
        self.energy += energy
        self.month_energy += energy
        return energy


def make_appliance(kind: str) -> Appliance:
    name, watts = CATALOG[kind]
    motor = kind in ("fan", "pump", "ac", "fridge", "washer")
    heater = kind in ("kettle", "heater")
    return Appliance(
        name,
        kind,
        watts,
        components=["switch", "motor" if motor else "heater" if heater else "load"]
        + (["thermostat", "cooling"] if kind in ("ac", "fridge") else []),
        modes=[0.5, 0.75, 1] if kind == "fan" else [1],
        mode=2 if kind == "fan" else 0,
        power_factor=0.85 if motor else 1,
        conductance=35 if heater else 6,
        chamber=24 if kind == "ac" else 6,
    )


@dataclass
class Tariff:
    rate: float = 7
    fixed: float = 25
    extra: float = 0
    slabs: list = field(default_factory=list)

    def __post_init__(self):
        for value in (self.rate, self.fixed, self.extra):
            number(value, 0, 100000)
        last = 0
        if not isinstance(self.slabs, list) or len(self.slabs) > 10:
            raise ValueError("Use up to ten tariff bands")
        for limit, rate in self.slabs:
            number(limit, last + 0.001, 1e9)
            number(rate, 0, 100000)
            last = limit

    def cost(self, energy: float) -> float:
        total = self.fixed + self.extra
        previous = 0
        for limit, rate in self.slabs:
            total += max(0, min(energy, limit) - previous) * rate
            previous = limit
        return total + max(0, energy - previous) * self.rate


@dataclass
class Resident:
    name: str
    leave: int = 9
    return_hour: int = 17
    sleep: int = 23
    wake: int = 7
    budget: float = 800

    def __post_init__(self):
        label(self.name)
        for hour in (self.leave, self.return_hour, self.sleep, self.wake):
            if type(hour) is not int:
                raise ValueError("Hours must be integers")
            number(hour, 0, 23)
        if not self.wake <= self.leave < self.return_hour <= self.sleep:
            raise ValueError("Use wake ≤ leave < return ≤ sleep")
        number(self.budget, 1, 1e7)

    def uses(self, kind: str, hour: int) -> bool:
        home = self.wake <= hour < self.leave or self.return_hour <= hour < self.sleep
        if kind == "fridge":
            return True
        if kind in ("kettle", "washer", "pump"):
            return hour == self.wake
        if kind in ("tv", "light", "heater"):
            return home and hour >= 18
        return home


@dataclass
class Household:
    name: str
    resident: Resident
    appliances: list[Appliance]
    daily: float = 0
    monthly: float = 0
    bills: list = field(default_factory=list)
    history: list = field(default_factory=list)
    hour_energy: float = 0

    @property
    def power(self) -> float:
        return sum(a.power for a in self.appliances)

    def advance(self, seconds: int, ambient: float, hour: int, auto: bool) -> None:
        for a in self.appliances:
            if auto and not a.failure:
                a.on = self.resident.uses(a.kind, hour)
            energy = a.advance(seconds, ambient)
            self.daily += energy
            self.monthly += energy
            self.hour_energy += energy

    def savings(self, tariff: Tariff, index: int, reduction: float) -> dict:
        number(reduction, 0, 1)
        saved = self.appliances[index].month_energy * reduction
        return {
            "energy": saved,
            "cost": tariff.cost(self.monthly)
            - tariff.cost(max(0, self.monthly - saved)),
        }


@dataclass
class City:
    houses: list[Household]
    time: int = 8 * 3600
    auto: bool = False
    tariff: Tariff = field(default_factory=Tariff)
    anchor: dict | None = None

    @classmethod
    def default(cls) -> City:
        homes = [
            "Maple Cottage",
            "Willow House",
            "Cedar Lodge",
            "Fern Cottage",
            "Birch House",
            "Pine Hollow",
            "Amber House",
            "Brook Cottage",
            "Elm Terrace",
            "Aspen House",
        ]
        people = [
            "Asha",
            "Rohan",
            "Mira",
            "Arjun",
            "Anika",
            "Dev",
            "Isha",
            "Kabir",
            "Tara",
            "Neel",
        ]
        others = ["tv", "computer", "ac", "heater", "pump", "washer", "kettle"]
        houses = []
        for i, name in enumerate(homes):
            kinds = ["fan", "light", "fridge", others[i % 7]]
            devices = [make_appliance(k) for k in kinds]
            for j, a in enumerate(devices):
                a.on = j == 2 or j == 0 and i % 3 != 2 or j == 3 and i in (1, 2, 5)
            houses.append(
                Household(
                    name,
                    Resident(people[i], leave=9 + i % 2, return_hour=17 + i % 3),
                    devices,
                )
            )
        return cls(houses)

    @property
    def date(self) -> datetime:
        return START + timedelta(seconds=self.time)

    @property
    def ambient(self) -> float:
        return 26 + 4 * sin(2 * pi * ((self.time % 86400) / 86400 - 0.375))

    def advance(self, seconds: int) -> None:
        if type(seconds) is not int:
            raise ValueError("Time must be whole seconds")
        number(seconds, 0, 31 * 86400)
        number(self.time + seconds, 0, 3155760000)
        if seconds and self.anchor:
            # Recompute a partially observed minute from its original state.
            # Rendering intermediate seconds therefore cannot move a thermostat event.
            base = City.restore(self.anchor)
            seconds += self.time - base.time
            self.__dict__.update(base.__dict__)
        while seconds:
            step = min(seconds, 60 - self.time % 60)
            if (self.time + step) % 60:
                self.anchor = self.snapshot()
            hour = self.time // 3600 % 24
            ambient = self.ambient
            for h in self.houses:
                h.advance(step, ambient, hour, self.auto)
            self.time += step
            seconds -= step
            if self.time % 3600 == 0:
                for h in self.houses:
                    h.history = (h.history + [[self.time, h.hour_energy]])[-168:]
                    h.hour_energy = 0
                    if self.time % 86400 == 0:
                        h.daily = 0
                        if self.date.day == 1:
                            month = (self.date - timedelta(days=1)).strftime("%Y-%m")
                            h.bills = (
                                h.bills
                                + [
                                    dict(
                                        month=month,
                                        energy=h.monthly,
                                        cost=self.tariff.cost(h.monthly),
                                    )
                                ]
                            )[-120:]
                            h.monthly = 0
                            for a in h.appliances:
                                a.month_energy = 0

    def snapshot(self) -> dict:
        return {"version": 1, **asdict(self)}

    def view(self) -> dict:
        data = self.snapshot()
        for h, out in zip(self.houses, data["houses"]):
            elapsed = (self.date.day - 1) * 86400 + self.time % 86400
            projected = (
                h.monthly
                * monthrange(self.date.year, self.date.month)[1]
                * 86400
                / max(1, elapsed)
            )
            out.update(
                power=h.power,
                cost=self.tariff.cost(h.monthly),
                estimate=self.tariff.cost(projected),
            )
            for a, item in zip(h.appliances, out["appliances"]):
                item.update(power=a.power, current=a.current)
        data.pop("anchor", None)
        return {
            **data,
            "date": self.date.isoformat(),
            "ambient": self.ambient,
            "catalog": {k: asdict(make_appliance(k)) for k in CATALOG},
        }

    @classmethod
    def restore(cls, data: dict) -> City:
        if (
            data["version"] != 1
            or len(data["houses"]) != 10
            or type(data["auto"]) is not bool
            or type(data["time"]) is not int
        ):
            raise ValueError("Invalid world")
        number(data["time"], 0, 3155760000)
        houses = []
        for entry in data["houses"]:
            fields = dict(entry)
            label(fields["name"])
            if len(fields["appliances"]) > 24:
                raise ValueError("Maximum 24 appliances per house")
            fields["resident"] = Resident(**fields["resident"])
            fields["appliances"] = [Appliance(**a) for a in fields["appliances"]]
            for key in ("daily", "monthly", "hour_energy"):
                number(fields[key], 0, 1e15)
            if len(fields["bills"]) > 120 or len(fields["history"]) > 168:
                raise ValueError("History too long")
            for stamp, kwh in fields["history"]:
                number(stamp, 0, data["time"])
                number(kwh, 0, 1e15)
            for bill in fields["bills"]:
                datetime.strptime(bill["month"], "%Y-%m")
                number(bill["cost"], 0, 1e20)
                number(bill["energy"], 0, 1e15)
            houses.append(Household(**fields))
        city = cls(houses, data["time"], data["auto"], Tariff(**data["tariff"]))
        anchor = data.get("anchor")
        if anchor is not None:
            if (
                anchor.get("anchor") is not None
                or not 0 < city.time - anchor["time"] < 60
            ):
                raise ValueError("Invalid step anchor")
            city.anchor = cls.restore(anchor).snapshot()
        return city
