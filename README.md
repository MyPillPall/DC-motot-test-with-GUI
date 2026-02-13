# TB6612 Motor Test with Web GUI

This project is a minimal ESP32-S3 firmware + Web Serial GUI to control a DC motor
using the Adafruit TB6612 motor driver breakout.

## What's Included

- `src/main.cpp` - motor driver control via serial commands
- `tools/motor-control/` - Web GUI for sliders/toggles (Chrome/Edge Web Serial)

## Quick Start

1. Flash the firmware with PlatformIO.
2. From `tools/motor-control/`, run:

   ```
   python -m http.server 8000
   ```

3. Open `http://localhost:8000/` in Chrome/Edge.
4. Click **Connect** and select the ESP32 COM port.

## Serial Protocol

Commands look like:

```
MOTORCTL motor.enable=1 motor.dir=1 motor.pwm=120 motor.brake=0
MOTORCTL motor.stop=1
```

## Wiring (Motor A)

- `GPIO42` → `STBY`
- `GPIO41` → `AIN1`
- `GPIO40` → `AIN2`
- `GPIO39` → `PWMA`
- Motor leads → `AO1/AO2`
- `VCC` → 3.3V logic, `VM` → motor supply, `GND` → common ground
