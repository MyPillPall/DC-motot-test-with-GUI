#include <Arduino.h>

#ifndef MOTOR_PIN_STBY
#define MOTOR_PIN_STBY 42
#endif
#ifndef MOTOR_PIN_AIN1
#define MOTOR_PIN_AIN1 41
#endif
#ifndef MOTOR_PIN_AIN2
#define MOTOR_PIN_AIN2 40
#endif
#ifndef MOTOR_PIN_PWMA
#define MOTOR_PIN_PWMA 39
#endif

static bool motor_ready = false;
static bool motor_enabled = false;
static bool motor_brake = false;
static int motor_dir = 1;
static uint8_t motor_pwm = 0;
static const int motor_pwm_channel = 4;
static const int motor_pwm_freq = 20000;
static const int motor_pwm_resolution = 10;

static uint32_t motor_pwm_max() {
  return (1u << motor_pwm_resolution) - 1u;
}

static uint32_t motor_pwm_to_duty(uint8_t pwm) {
  return (static_cast<uint32_t>(pwm) * motor_pwm_max()) / 255u;
}

static void motor_apply_outputs() {
  if (!motor_ready) return;
  digitalWrite(MOTOR_PIN_STBY, motor_enabled ? HIGH : LOW);
  if (!motor_enabled) {
    digitalWrite(MOTOR_PIN_AIN1, LOW);
    digitalWrite(MOTOR_PIN_AIN2, LOW);
    ledcWrite(motor_pwm_channel, 0);
    return;
  }
  if (motor_brake) {
    digitalWrite(MOTOR_PIN_AIN1, HIGH);
    digitalWrite(MOTOR_PIN_AIN2, HIGH);
    ledcWrite(motor_pwm_channel, motor_pwm_max());
    return;
  }
  const bool forward = motor_dir >= 0;
  digitalWrite(MOTOR_PIN_AIN1, forward ? HIGH : LOW);
  digitalWrite(MOTOR_PIN_AIN2, forward ? LOW : HIGH);
  ledcWrite(motor_pwm_channel, motor_pwm_to_duty(motor_pwm));
}

static void motor_init() {
  pinMode(MOTOR_PIN_STBY, OUTPUT);
  pinMode(MOTOR_PIN_AIN1, OUTPUT);
  pinMode(MOTOR_PIN_AIN2, OUTPUT);
  ledcSetup(motor_pwm_channel, motor_pwm_freq, motor_pwm_resolution);
  ledcAttachPin(MOTOR_PIN_PWMA, motor_pwm_channel);
  motor_ready = true;
  motor_apply_outputs();
}

static void apply_motor_kv(const char *key, const char *value) {
  if (strcmp(key, "motor.enable") == 0) {
    motor_enabled = atoi(value) != 0;
  } else if (strcmp(key, "motor.brake") == 0) {
    motor_brake = atoi(value) != 0;
  } else if (strcmp(key, "motor.pwm") == 0) {
    int pwm = atoi(value);
    if (pwm < 0) pwm = 0;
    if (pwm > 255) pwm = 255;
    motor_pwm = static_cast<uint8_t>(pwm);
  } else if (strcmp(key, "motor.dir") == 0) {
    if (strcmp(value, "fwd") == 0 || strcmp(value, "forward") == 0) motor_dir = 1;
    else if (strcmp(value, "rev") == 0 || strcmp(value, "reverse") == 0) motor_dir = -1;
    else motor_dir = (atoi(value) < 0) ? -1 : 1;
  } else if (strcmp(key, "motor.stop") == 0) {
    motor_pwm = 0;
    motor_brake = false;
  } else if (strcmp(key, "motor.coast") == 0) {
    motor_pwm = 0;
    motor_brake = false;
  } else if (strcmp(key, "motor.standby") == 0) {
    motor_enabled = atoi(value) != 0;
  }
  motor_apply_outputs();
}

static void motor_control_tick() {
  if (!Serial.available()) return;
  char line[256];
  size_t len = Serial.readBytesUntil('\n', line, sizeof(line) - 1);
  if (len == 0) return;
  line[len] = '\0';
  if (line[len - 1] == '\r') line[len - 1] = '\0';

  if (strncmp(line, "MOTORCTL", 8) != 0) return;
  char *p = line + 8;
  while (*p == ' ') p++;
  while (*p) {
    char *key = p;
    char *eq = strchr(p, '=');
    if (!eq) break;
    *eq = '\0';
    char *val = eq + 1;
    char *space = strchr(val, ' ');
    if (space) {
      *space = '\0';
      p = space + 1;
    } else {
      p = val + strlen(val);
    }
    apply_motor_kv(key, val);
    while (*p == ' ') p++;
  }
}

void setup() {
  Serial.begin(115200);
  delay(200);
  Serial.println("TB6612 motor test ready.");
  motor_init();
}

void loop() {
  motor_control_tick();
  delay(5);
}
