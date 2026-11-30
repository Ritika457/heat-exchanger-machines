# Heat Exchanger Machines

A standalone Python portfolio demo that compares two fictional operating snapshots of a counterflow heat exchanger.

Run it with Python 3.10 or newer.

```sh
python exchanger.py
```

The script calculates cold-side heat duty, log mean temperature difference (LMTD), and the overall heat-transfer coefficient (U). It then reports the percentage change in U from the baseline. The example uses synthetic temperatures and assumes steady operation, constant specific heat, and constant heat-transfer area. The demo runs with the Python standard library.

Open `index.html` in a browser to view a 30-day performance trend and a simulated cleaning event. The dashboard reuses the project's line chart and generates all readings locally. The cleaning event is illustrative.
