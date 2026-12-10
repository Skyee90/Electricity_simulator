"""Known mathematical cases and normal API workflows. Run with unittest discovery."""

import math
import os
import tempfile
import unittest
from copy import deepcopy
from datetime import datetime
from unittest.mock import patch
from backend.engine import Appliance, BehaviourRule, City, START, Tariff, make_appliance
from backend.main import mutate, transact


class PhysicsTests(unittest.TestCase):
    def test_known_consumption(self):
        for watts, hours, expected in [(100, 10, 1), (1000, 2, 2), (75, 8, 0.6)]:
            a = Appliance("Load", "custom", watts, on=True)
            self.assertAlmostEqual(a.advance(hours * 3600, 25), expected)

    def test_switch_and_standby(self):
        a = make_appliance("tv")
        self.assertEqual(a.advance(3600, 26), 0)
        a.standby = 2
        self.assertEqual(a.advance(3600, 26), 0.002)
        a.on = True
        self.assertEqual(a.advance(3600, 26), 0.1)

    def test_closed_form_temperature(self):
        a = Appliance(
            "Load",
            "custom",
            100,
            on=True,
            efficiency=0.5,
            capacity=1000,
            conductance=5,
            temperature=20,
        )
        a.advance(100, 20)
        self.assertAlmostEqual(a.temperature, 30 - 10 * math.exp(-0.5))

    def test_resistance_motor_and_ac(self):
        a = make_appliance("heater")
        a.resistance = 46
        a.on = True
        self.assertEqual(a.current, 5)
        self.assertEqual(a.power, a.current**2 * a.resistance)
        a = make_appliance("fan")
        a.mode = 0
        a.on = True
        self.assertEqual(a.power, 75 * 0.5**3)
        self.assertAlmostEqual(a.power, 230 * a.current * 0.85)

    def test_thermal_trip_and_repair(self):
        c = City.default()
        a = c.houses[0].appliances[0]
        a.max_temp = 26
        a.capacity = 1
        a.advance(60, 35)
        self.assertIn("Thermal", a.failure)
        self.assertEqual(a.power, 0)
        mutate(c, dict(action="repair", house=0, device=0))
        self.assertFalse(a.failure)
        self.assertFalse(a.on)

    def test_overcurrent_and_rules(self):
        a = Appliance(
            "Timed",
            "custom",
            100,
            on=True,
            rules=[dict(field="minutes", op=">", value=0.5, action="off")],
        )
        a.advance(60, 26)
        self.assertEqual(a.advance(60, 26), 0)
        a.rules = []
        a.current_limit = 0.1
        a.on = True
        self.assertEqual(a.advance(60, 26), 0)
        self.assertIn("Overcurrent", a.failure)

    def test_invalid_specs(self):
        for changes in [
            dict(watts=-1),
            dict(efficiency=2),
            dict(rules=[dict(field="code", op=">", value=0, action="on")]),
            dict(components=["unknown"]),
            dict(mode=4),
            dict(watts=float("nan")),
        ]:
            spec = dict(name="Test", kind="custom", watts=5)
            with self.assertRaises(ValueError):
                Appliance(**{**spec, **changes})


class WorldTests(unittest.TestCase):
    def test_independence_and_savings(self):
        c = City.default()
        other = deepcopy(c.snapshot()["houses"][1])
        mutate(c, dict(action="toggle", house=0, device=0))
        self.assertEqual(c.snapshot()["houses"][1], other)
        c.advance(3600)
        h = c.houses[0]
        self.assertGreater(h.monthly, 0)
        result = h.savings(c.tariff, 2, 0.5)
        self.assertAlmostEqual(result["cost"], h.appliances[2].month_energy * 0.5 * 7)

    def test_playback_equivalence_and_roundtrip(self):
        a, b = City.default(), City.default()
        a.advance(3671)
        for seconds in [1, 19, 13, 29, 31, 1104, 211, 2263]:
            b.advance(seconds)
            b = City.restore(b.snapshot())
        self.assertEqual(a.snapshot(), b.snapshot())

    def test_bill_rollover(self):
        c = City.default()
        c.time = int((datetime(2026, 1, 31, 23, 59) - START).total_seconds())
        c.houses[0].appliances = [Appliance("Load", "custom", 1000, on=True)]
        c.advance(60)
        h = c.houses[0]
        self.assertEqual((h.daily, h.monthly, h.appliances[0].month_energy), (0, 0, 0))
        self.assertAlmostEqual(h.bills[-1]["cost"], 25 + 7 / 60)
        self.assertEqual(h.bills[-1]["month"], "2026-01")

    def test_slabs_and_fees(self):
        t = Tariff(rate=8, slabs=[[100, 4], [200, 6]], fixed=25, extra=5)
        for kwh, cost in [(0, 30), (100, 430), (125, 580), (225, 1230)]:
            self.assertEqual(t.cost(kwh), cost)
        with self.assertRaises(ValueError):
            Tariff(slabs=[[20, 4], [10, 5]])

    def test_resident_and_fridge(self):
        c = City.default()
        c.auto = True
        c.advance(7200)
        self.assertFalse(c.houses[0].appliances[0].on)
        fridge = c.houses[0].appliances[2]
        self.assertTrue(fridge.on)
        self.assertLess(fridge.energy, 2 * 0.15)
        self.assertGreater(fridge.energy, 0)

    def test_fan_remains_healthy(self):
        a = make_appliance("fan")
        a.on = True
        for _ in range(1440):
            a.advance(60, 30)
        self.assertFalse(a.failure)
        self.assertAlmostEqual(a.energy, 1.8)

    def test_private_sqlite_worlds_and_atomic_invalid_edit(self):
        with tempfile.TemporaryDirectory() as folder, patch(
            "backend.main.DATABASE", os.path.join(folder, "test.sqlite")
        ):
            original = transact("a", None, True)
            changed = transact("a", dict(action="advance", seconds=3660), True)
            self.assertNotEqual(original, changed)
            self.assertEqual(transact("b", None, True), original)
            with self.assertRaises(ValueError):
                transact("a", dict(action="advance", seconds=-2), True)
            self.assertEqual(transact("a", None, True), changed)
            self.assertEqual(
                transact("a", dict(action="import", world=original), True), original
            )


if __name__ == "__main__":
    unittest.main()
