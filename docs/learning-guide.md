# How to read Virtual City

Start with an experiment before opening the source. Pause the city and record one house's watts and kWh. Turn on a lamp. Watts respond immediately. Advance an hour and the difference in kWh records the work done during that interval.

## System architecture

```mermaid
flowchart LR
    Person[Learner] --> UI[React city map and household controls]
    UI -->|JSON command| API[FastAPI]
    API -->|restore and advance world| Engine[Python simulation objects]
    Engine -->|updated world| API
    API <-->|snapshot| DB[(SQLite)]
    API -->|measurements and state| UI
    UI <-->|portable JSON| File[World file]
```

Follow a request from both ends. The browser knows which home the learner selected. The simulation engine knows how that home's appliances respond. Persistence lets the next request continue from the previous result. The framework belongs at the edges, so physical and billing calculations can be tested with ordinary Python objects.

## UML class diagram

```mermaid
classDiagram
    class City {
        +int time
        +bool auto
        +default() City
        +advance(seconds)
        +snapshot() dict
        +restore(data) City
    }
    class Household {
        +float daily
        +float monthly
        +advance(seconds, ambient, hour, auto)
        +savings(tariff, index, reduction) dict
    }
    class Resident {
        +str name
        +uses(kind, hour) bool
    }
    class Tariff {
        +float rate
        +cost(energy) float
    }
    class Appliance {
        +float watts
        +float energy
        +float temperature
        +bool on
        +advance(seconds, ambient) float
    }
    class BehaviourRule {
        +str field
        +str action
        +matches(readings) bool
    }
    class ElectricalComponent {
        <<abstract>>
        +power(appliance) float
    }
    City "1" *-- "10" Household
    City "1" *-- "1" Tariff
    Household "1" *-- "1" Resident
    Household "1" *-- "0..24" Appliance
    Household ..> Tariff : calculates savings
    Appliance "1" *-- "0..16" BehaviourRule
    Appliance "1" *-- "1..3" ElectricalComponent
    ElectricalComponent <|-- Motor
    ElectricalComponent <|-- HeatingElement
    ElectricalComponent <|-- Load
```

`City.default()` constructs independent homes and uses `make_appliance()` to create each physical device. A dataclass constructor assigns the instance fields. The appliance's `__post_init__` validates its configuration and creates its private list of load objects. The abstract `ElectricalComponent.power()` method describes what every load must provide. A `Motor`, `HeatingElement` and `Load` each implement that method using a different power law.

When `City.advance()` calls `Household.advance()`, the house optionally asks its resident whether a device should run. It passes the elapsed seconds and ambient temperature to each appliance, which applies its rules and returns a kWh increment. The house adds that increment to its meters. At a calendar-month boundary the city asks its tariff to price each household's completed month, archives the bill and starts a fresh monthly reading.

## Reading order

1. Open `backend/engine.py`. Locate the default world and identify the ten homes. Find the fields that distinguish two homes even when their residents own the same appliance model.
2. Follow the time-advance method into a single household. Identify where durations change from seconds to hours and energy changes from watt-hours to kilowatt-hours.
3. Trace one load's current, heat and temperature calculations. Compare a motor with a resistive element, then follow the off-state path. Use the example numbers in [the physics notes](physics.md) to check units.
4. Find the tariff calculation. Price 125 kWh using the two example brackets in the physics notes. Explain which units receive the higher rate.
5. Open `backend/main.py`. Follow a browser request from validation, through the world update, to the saved snapshot and response. The API's interactive schema is available at `/docs` when the server is running.
6. Open the React entry point under `frontend/`. Follow the map's house selection to its controls. Trace an appliance toggle back through the JSON request and identify the returned value used to redraw the power reading.
7. Read the automated tests. For each numerical assertion, write down its physical units and derive the expected value by hand before running it.

## Explaining OOP in the viva

| Concept | Question to answer using the code |
| --- | --- |
| Class and object | Which declaration describes all homes, and where are two separate homes created? |
| Construction | Which values are set when an appliance is created, before simulated time passes? |
| Instance state | Where do two copies of the same appliance store different temperatures and energy totals? |
| Encapsulation | Which operation owns the change from operating normally to reporting a fault? |
| Composition | Which object owns the list of appliances in a single home? |
| Abstraction | Which small interface lets the time integrator request component behavior? |
| Inheritance and polymorphism | Which component implementations respond differently to the same operation? |
| Object communication | How does a time advance reach a component and eventually change the displayed bill? |

Try adding a second copy of one appliance, warming it up, then examining both temperatures. Independent state should be visible without changing the UI. Follow up by tracing what is serializable configuration, what is evolving physical state, and what can be derived on demand.

## Follow one real command

Open the simulator, pause it and inspect the network requests in the browser's developer tools. The following command body advances by one simulated hour.

```json
{"action":"advance","seconds":3600}
```

1. The browser posts this JSON to `/api/world` with its session cookie.
2. In `backend/main.py`, `transact()` reads the matching SQLite row and restores the city's objects. A database transaction encloses the read, change and write.
3. `mutate()` dispatches the action to `City.advance()`. Each house reports the sum of its appliances' real watts and accounts separately for the energy used during the hour.
4. The server stores `City.snapshot()`. It returns `City.view()`, which adds calculated current, watts and estimated bills for the interface.
5. An export uses `GET /api/world?export=true` to retrieve the portable snapshot. Import reconstructs and validates the objects before committing the new state.
