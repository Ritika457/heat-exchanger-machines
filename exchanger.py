"""Compare heat-transfer performance using fictional operating readings."""

from dataclasses import dataclass
from math import isclose, log1p


@dataclass(frozen=True)
class Reading:
    hot_in_c: float
    hot_out_c: float
    cold_in_c: float
    cold_out_c: float

    def lmtd(self) -> float:
        inlet_difference = self.hot_in_c - self.cold_out_c
        outlet_difference = self.hot_out_c - self.cold_in_c
        if min(inlet_difference, outlet_difference) <= 0:
            raise ValueError("Both terminal temperature differences must be positive.")
        if isclose(inlet_difference, outlet_difference, rel_tol=1e-9):
            return (inlet_difference + outlet_difference) / 2
        difference = inlet_difference - outlet_difference
        return difference / log1p(difference / outlet_difference)

    def heat_duty_kw(self, cold_flow_kg_s: float, cold_cp_kj_kg_k: float) -> float:
        if min(cold_flow_kg_s, cold_cp_kj_kg_k) <= 0:
            raise ValueError("Mass flow and specific heat must be positive.")
        if self.cold_out_c <= self.cold_in_c:
            raise ValueError("Cold-side outlet temperature must exceed its inlet temperature.")
        return cold_flow_kg_s * cold_cp_kj_kg_k * (self.cold_out_c - self.cold_in_c)

    def overall_u(self, area_m2: float, cold_flow_kg_s: float, cold_cp_kj_kg_k: float) -> float:
        if area_m2 <= 0:
            raise ValueError("Heat-transfer area must be positive.")
        return 1000 * self.heat_duty_kw(cold_flow_kg_s, cold_cp_kj_kg_k) / (area_m2 * self.lmtd())


def main() -> None:
    baseline = Reading(90, 66, 25, 49)
    later = Reading(90, 72, 25, 43)
    area_m2, cold_flow_kg_s, cold_cp_kj_kg_k = 8.0, 1.0, 4.18

    coefficients = []
    for label, reading in (("Baseline", baseline), ("Later", later)):
        duty = reading.heat_duty_kw(cold_flow_kg_s, cold_cp_kj_kg_k)
        coefficient = reading.overall_u(area_m2, cold_flow_kg_s, cold_cp_kj_kg_k)
        coefficients.append(coefficient)
        print(f"{label:8} | Duty {duty:6.2f} kW | LMTD {reading.lmtd():5.2f} K | U {coefficient:6.2f} W/(m2 K)")

    baseline_u, later_u = coefficients
    print(f"Change in U: {(later_u / baseline_u - 1):+.1%}")


if __name__ == "__main__":
    main()
