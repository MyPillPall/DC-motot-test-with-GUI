# Motor Control GUI

This is a small local web GUI that talks to the ESP32 over Serial using the Web Serial API (Chrome/Edge).

## Quick Start

1. Flash the ESP32 firmware as you normally do.
2. Connect the ESP32 to your PC over USB.
3. Open `tools/motor-control/index.html` in Chrome or Edge.
4. Click **Connect** and choose the ESP32 COM port.
5. Use the sliders and toggles to control the motor.

## Serial Protocol (MOTORCTL)

The GUI sends one-line commands like:

```
MOTORCTL motor.enable=1 motor.dir=1 motor.pwm=120 motor.brake=0
MOTORCTL motor.stop=1
```

### Available Keys

- `motor.enable` (0/1) - STBY control
- `motor.dir` (1/-1 or `fwd`/`rev`)
- `motor.pwm` (0..255)
- `motor.brake` (0/1)
- `motor.stop` (1) - convenience to coast stop

## Wiring Notes (TB6612)

- VCC to 3.3V logic, VM to motor supply, and GND common.
- TB6612 wants motor supply between 4.5V and 13.5V (per Adafruit guide).
- If you are testing a 3V motor, start with low PWM and verify temperature/current.
