# Microwave Oven (2.45 GHz Cavity Magnetron & Dielectric Heating) — Engineering Specs

## 1. Core Electromagnetic & Thermal Specifications
- **Operating Frequency:** `2.45 GHz` (`2,450 MHz`, ISM band)
- **Free-Space Wavelength ($\lambda$):** `c / f = 2.998e8 / 2.45e9 = 12.24 cm`
- **Half-Wave Node Spacing ($\lambda / 2$):** `6.12 cm` (standing wave hot/cold spots inside cavity)
- **RF Output Power:** `1,000 W` (Input `~1,450 W`, magnetron efficiency `~69%`)
- **Penetration Depth in Water/Food:** `1.2 – 2.0 cm` at `2.45 GHz`

## 2. High-Voltage Power Supply (Half-Wave Voltage Doubler)
- **Mains Input:** `120 V / 240 V AC, 60 Hz`
- **HV Transformer:** Step-up secondary `2,100 V AC` RMS (`~2,970 V` peak) + `3.15 V AC` cathode filament winding
- **HV Capacitor & Diode:** `1.0 µF / 2,100 V` + `12 kV` HV diode -> `-4,000 V DC` pulsed cathode bias

## 3. Cavity Magnetron (`2M219` Class)
- **Cathode:** Thorium-tungsten filament at `~1,800 K` emitting thermionic electrons
- **Anode Block:** 8-vane OFHC copper resonant cavities (hole-and-slot LC tanks tuned to `2.45 GHz`)
- **Magnetic Field:** Dual axial ferrite ring magnets (`B = 0.18 T`)
- **Electron Dynamics:** Lorentz force `F = q(E + v × B)` curves electrons into 4 rotating space-charge spokes, transferring DC potential energy into `2.45 GHz` RF oscillations
- **Cooling:** Axial blower fan (`2,600 RPM`) across aluminum radiator fins (`~65°C`)

## 4. Waveguide, Turntable & Faraday Shield
- **Waveguide:** `WR-340` rectangular aluminum duct (`86 × 43 mm`, `TE10` dominant mode)
- **Mode Stirrer & Turntable:** `5.5 RPM` synchronous AC motor with `3-stage` reduction gear train (`Z1=12 -> Z2=36 -> Z3=14 -> Z4=42`, alternating `+ / - / +` shaft rotation)
- **Door Faraday Mesh:** Perforated steel screen with `1.5 mm` apertures (`<< 122.4 mm` wavelength) -> `> 50 dB` RF attenuation while passing visible light

## 5. Dielectric Heating (Scientific Process)
- **Polar Molecule:** Water (`H₂O`, permanent electric dipole `1.85 Debye`, `104.5°` bond angle)
- **Dipole Relaxation:** Alternating `2.45 GHz` electric field torques `H₂O` dipoles `4.9 × 10^9` reversals/sec, generating volumetric thermal energy via dielectric loss (`ε''`)

## 6. 10-Scene Beat-Locked Architecture (30.000s @ 128 BPM, 16 Bars)
1. `0.000–2.813s`: Hero Reveal — 2.45 GHz Machine
2. `2.813–5.625s`: Exploded Chassis Dismantle
3. `5.625–8.438s`: HV Transformer & 4 kV Voltage Doubler (Split)
4. `8.438–11.250s`: Cavity Magnetron Axial Dismantle (Split)
5. `11.250–15.000s`: Lorentz Force & 4-Spoke Electron Cloud (Split)
6. `15.000–17.813s`: RF Antenna & TE10 Waveguide Propagation
7. `17.813–20.625s`: Mode Stirrer & Turntable Gear Reduction (Split)
8. `20.625–23.438s`: Dielectric Heating — H₂O Dipole Oscillation (Split)
9. `23.438–26.250s`: Faraday Door Shield & 2,600 RPM Cooling Fan
10. `26.250–30.000s`: System Reassembly & Locked Finale
