# Virtual City

## College project report

**Research question.** How do household appliance choices and operating schedules affect electricity use and the monthly bill?

**Aim.** Build a small interactive city in which a learner can change one input, advance simulated time and measure the result. Ten independent homes allow comparisons under the same clock and tariff. The Python engine demonstrates object-oriented programming through the relationship between residents, appliances and households.

## Method

A house is the unit of accounting. It owns appliance instances that carry their own operating state. At each simulation step the engine determines the electrical load, integrates energy over the elapsed interval and updates the thermal state. The meter assigns the resulting energy to the relevant billing period. Applying the configured tariff gives a cost in rupees.

The map links graphical buildings to household records. A learner can pause before making a change. A whole-hour advance gives a reproducible experiment without waiting an hour in real time. World export makes it possible to keep the same starting conditions for two trials.

## Controlled experiment for the demonstration

1. Pause in manual mode. Choose a home and record its meter reading. Switch off other loads, including configured standby consumption. Create a constant 100 W appliance with adequate cooling and no timer. Keep its supply voltage at its rated voltage.
2. Export this starting world. Run the appliance for ten simulated hours. Record the final meter reading, the appliance's energy and the household's energy increase.
3. Restore the starting world. Run the same appliance for five hours, switch it off, then advance the remaining five hours. Compare results after the same total elapsed time.
4. Repeat with the same starting world and a different playback speed. Keep the elapsed **simulated** time equal.

| Trial | On-time | Elapsed time | Expected energy increase |
| --- | ---: | ---: | ---: |
| Baseline | 10 h | 10 h | 1.000 kWh |
| Shorter schedule | 5 h | 10 h | 0.500 kWh |
| Difference | 5 h | 0 h | 0.500 kWh saved |

At an illustrative flat tariff of ₹6/kWh, the avoided energy charge is ₹3. Fixed monthly charges are the same in both trials. With slab pricing, calculate both bills before subtracting them because the two configurations may end in different slabs. These are analytical reference values for checking the observed readings.

**Engine results.** With the default city in manual mode and its first household equipped with a single 100 W constant load, independent five-hour and ten-hour advances returned 0.500000 and 1.000000 kWh to six decimal places. In a separate tariff check, 125 kWh with the first 100 units at ₹4, remaining units at ₹6 and a ₹30 fixed charge produced ₹580.

## Interpretation

A meter accumulates electrical energy even when a useful output is motion, light or cooling. A running appliance's temperature can level off while its energy meter continues to advance. A thermostatic load can remain enabled while its power cycles. Consequently, rated watts multiplied by the entire observation period can overestimate its energy. To investigate a bill, inspect each load's measured kWh and operating time, then change one controllable factor.

## Validation and limits

Use the repository's automated tests for repeatable checks and the ten-hour experiment to verify the user-facing path. Further checks include switching a device in only one house, comparing power before and after a fault, and measuring consumption on both sides of a billing boundary. Read the physics notes for model assumptions. Illustrative tariffs, simplified heat transfer, idealized schedules and component thresholds limit comparisons with measured household bills.

## Presentation outline

| Time | Demonstration | Point to explain |
| --- | --- | --- |
| 0–1 min | Show the city and open two homes. | One clock coordinates ten independent households. |
| 1–2 min | Switch a load and inspect its watts. | Watts measure the rate of energy use. |
| 2–4 min | Run the controlled experiment. | kWh integrates power over time. |
| 4–5 min | Show a household bill and change the tariff. | A nonlinear tariff requires pricing energy in blocks. |
| 5–6 min | Inspect a motor or thermostatic appliance. | Components give different appliances different behavior. |
| 6–7 min | Show the class diagram and a mathematical test. | Object ownership and numerical assumptions can both be verified. |
