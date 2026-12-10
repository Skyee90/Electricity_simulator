# Electricity, temperature and bills

## Power and current

Use voltage in volts, current in amperes, resistance in ohms and **real input power** in watts. For a single-phase appliance with RMS voltage (V), RMS current (I) and power factor (f), the real electrical power is (P = V I f). A 460 W motor at 230 V with a power factor of 0.8 draws 2.50 A. Power factor and efficiency describe different quantities. Efficiency is useful output power divided by electrical input power.

For an ideal fixed resistor, (I = V/R) and (P = I²R = V²/R). A 52.9 Ω heating element at 230 V draws about 4.35 A and uses 1,000 W. This treatment assumes constant resistance. For a motor or regulated electronic load the operating mode or load model determines power.

## Energy integration

For each interval during which power is constant, add `power_W × seconds / 3,600,000` to the meter. Sum intervals to handle cycling, standby and switching. For example, a 75 W fan running for eight hours uses 0.600 kWh. A 1 kW kettle running for six minutes uses 0.100 kWh.

The fan example assumes 75 W of electrical input throughout. Applying the motor efficiency a second time to those watts would undercount the bill. The appliance's conversion of electrical input to useful output affects its heat budget.

## Temperature

The lumped-capacity model treats each simulated thermal mass as a single temperature (T). Let (C) be heat capacity in joules per kelvin, (G) heat conductance to the surroundings in watts per kelvin, (Q) net heat input in watts and (A) ambient temperature. The governing equation is `C dT/dt = Q − G(T − A)`. If these quantities stay constant during one step of length Δt seconds, the exact end temperature for positive conductance is

```text
equilibrium = A + Q/G
T_end = equilibrium + (T_start − equilibrium) × exp(−G × Δt / C)
```

A mass at 25 °C receiving 20 W with (G = 2) W/K tends to 35 °C. With (C = 1,200) J/K the time constant is 600 seconds and it reaches approximately 31.32 °C after ten minutes. Setting heat input to zero produces gradual cooling toward ambient temperature.

A motor with adequate airflow can settle below its temperature limit even over long runs. Changing conductance changes the eventual temperature and the rate of approach. Changing capacity alone changes the response time. Impaired ventilation and increased load therefore have distinguishable effects.

## Billing and savings

Flat pricing multiplies period kWh by the per-unit rate. A progressive slab tariff prices only the energy inside each bracket at that bracket's rate. For example, with the first 100 kWh at ₹4 and further units at ₹6, a 125 kWh period incurs ₹550 in energy charges. A ₹30 fixed fee brings this example to ₹580 before additional charges. These are teaching rates.

For a fair experiment, keep the home, simulated interval and tariff the same across both runs. Saved electricity is baseline kWh minus experimental kWh. Saved money is the difference between the two independently priced bills. The price of the final kWh can differ from the average price paid.

## Limits of interpretation

### Default model parameters

| Quantity | Assumption in the supplied world |
| --- | --- |
| Starting clock | 08:00 on 1 January 2026. The outdoor/room ambient temperature cycles between 22 and 30 °C, peaking at 15:00. |
| Supply and input | Default 230 V. Motor loads use a power factor of 0.85. Other catalogue loads use 1. The efficiency default is 85%. |
| Motor mode | Input power is rated watts times the **cube** of mode fraction. This fan affinity-law approximation is shared by motor components. Fan mode fractions are 0.5, 0.75 and 1. |
| Other load modes | Ordinary electrical loads and heating elements scale linearly with mode fraction. A heater with a specified resistance derives its full-mode watts from voltage squared divided by resistance. |
| Compound appliance | Active motor, element and generic load branches share the rated power budget equally. Their modeled watts are averaged. A switched-off heating branch contributes zero within its share. |
| Default thermal mass | 4,000 J/K; initial body temperature 26 °C. Base heat conductance is 6 W/K, or 35 W/K for catalogue heating appliances. |
| Heat input | Heater-equipped devices put 90% of input watts into the modeled body. Other devices put the fraction `1 − efficiency` into that body. |
| Cooling and wear | A cooling component multiplies conductance by 1.5. Accumulated wear progressively reduces conductance by up to 35%. |
| Refrigerator and AC | A refrigerator's compressor starts at 6 °C and stops at 2 °C. AC starts at 24 °C and stops at 22 °C. Chamber temperature approaches its target with a 1,800-second time constant. At full input the target is ambient minus 45 °C for the refrigerator or 15 °C for AC. The chamber and the appliance body have distinct temperatures. |
| Failure | Default body limit 95 °C, current limit 16 A. Wear increases by 1/60,000 per active hour at or below 65 °C, faster above that temperature. A trip, thermal fault or worn-out component stops consumption. |
| Tariff | Illustrative ₹7/kWh plus ₹25 fixed monthly and ₹0 additional charge. Configurable slab bounds are cumulative kWh. The base rate applies above the last slab. |

The engine advances through minute boundaries, evaluating readings and rules on each step and holding the chosen heat and ambient inputs constant within that step. When a request ends partway through a minute, the city saves its state at the start of that interval. The next advance recalculates the interval from that state. This keeps a playback-speed change from shifting thermostat events. An explicit user edit begins a fresh interval. Threshold detection is discrete and can lag a physical crossing by up to one minute. Electrical energy is integrated from the power used during each interval.

The seven-day history contains up to 168 completed hourly kWh readings. Monthly archives retain up to 120 bills. A projected monthly bill extrapolates the observed average since the beginning of the calendar month. Early projections can change substantially with another hour of data.

### Interpreting controls and recommendations

Rules compare a beginning-of-step reading against a threshold using strict greater-than or less-than. They run in list order. An elapsed-time comparison uses minutes of the current appliance run. A trip latches a fault. Thermostatic room control can be built by pairing separate on/off thresholds through rules. Taking the thresholds several degrees apart avoids switching repeatedly near one value.

Savings use the selected appliance's measured month-to-date kWh times an assumed reduction fraction, then reprice the household at both energy totals. For a 20% reduction of a 10 kWh appliance, the proposed saving is 2 kWh. This estimate assumes unchanged use by all other appliances. A separate controlled world run can test how a specific schedule affects demand over time.

### Physical scope

A household installation has wiring impedances, protective devices and component-specific dynamics. This sandbox represents everyday loads with aggregate parameters. Motor startup transients, harmonic spectra, network voltage drop, humidity, physical insulation breakdown and measured manufacturer lifetimes are outside the model. A simulated fault indicates that a model threshold was crossed. Real equipment selection, electrical protection and installation require appropriate engineering data.
