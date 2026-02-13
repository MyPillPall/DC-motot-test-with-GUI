const logEl = document.getElementById("log");
const statusEl = document.getElementById("status");
const connectBtn = document.getElementById("connectBtn");
const disconnectBtn = document.getElementById("disconnectBtn");
const clearLogBtn = document.getElementById("clearLogBtn");

const motorEnableEl = document.getElementById("motorEnable");
const motorBrakeEl = document.getElementById("motorBrake");
const motorDirEl = document.getElementById("motorDir");
const motorPwmEl = document.getElementById("motorPwm");
const motorPwmValEl = document.getElementById("motorPwmVal");
const motorStopBtn = document.getElementById("motorStopBtn");
const motorBrakeBtn = document.getElementById("motorBrakeBtn");

let port = null;
let writer = null;
let reader = null;
let rxBuffer = "";
const logLines = [];
const MAX_LOG_LINES = 200;

function log(msg) {
  const line = `${new Date().toLocaleTimeString()} ${msg}`;
  logLines.unshift(line);
  if (logLines.length > MAX_LOG_LINES) logLines.length = MAX_LOG_LINES;
  logEl.textContent = logLines.join("\n");
}

function logAction(msg) {
  log(`ACTION: ${msg}`);
}

async function connectSerial() {
  if (!("serial" in navigator)) {
    statusEl.textContent = "Web Serial not supported";
    log("Web Serial not supported. Use Chrome/Edge and http://localhost:8000.");
    return;
  }
  log("Requesting serial port...");
  port = await navigator.serial.requestPort();
  log("Opening port at 115200...");
  await port.open({ baudRate: 115200 });
  writer = port.writable.getWriter();
  reader = port.readable.getReader();
  statusEl.textContent = "Connected";
  connectBtn.disabled = true;
  disconnectBtn.disabled = false;
  log("Connected.");
  readLoop();
  sendAllSettings();
}

async function disconnectSerial() {
  if (reader) {
    await reader.cancel();
    reader.releaseLock();
    reader = null;
  }
  if (writer) {
    writer.releaseLock();
    writer = null;
  }
  if (port) {
    await port.close();
    port = null;
  }
  statusEl.textContent = "Disconnected";
  connectBtn.disabled = false;
  disconnectBtn.disabled = true;
  log("Disconnected.");
}

async function readLoop() {
  const decoder = new TextDecoder();
  try {
    while (port && reader) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        rxBuffer += decoder.decode(value);
        let idx = rxBuffer.indexOf("\n");
        while (idx !== -1) {
          const line = rxBuffer.slice(0, idx).replace(/\r$/, "").trim();
          rxBuffer = rxBuffer.slice(idx + 1);
          if (line && line !== "heartbeat") {
            log(`RX: ${line}`);
          }
          idx = rxBuffer.indexOf("\n");
        }
      }
    }
  } catch (err) {
    log(`Read error: ${err}`);
  }
}

async function sendLine(line) {
  if (!writer) return;
  const data = new TextEncoder().encode(`${line}\n`);
  await writer.write(data);
  log(`TX: ${line}`);
}

function sendKV(kv) {
  const parts = Object.entries(kv).map(([k, v]) => `${k}=${v}`);
  sendLine(`MOTORCTL ${parts.join(" ")}`);
}

function sendAllSettings() {
  sendKV({
    "motor.enable": motorEnableEl.checked ? 1 : 0,
    "motor.brake": motorBrakeEl.checked ? 1 : 0,
    "motor.dir": motorDirEl.value,
    "motor.pwm": motorPwmEl.value
  });
}

function updatePwmLabel() {
  motorPwmValEl.textContent = motorPwmEl.value;
}

connectBtn.addEventListener("click", () => connectSerial().catch(err => log(`Connect error: ${err}`)));
disconnectBtn.addEventListener("click", () => disconnectSerial().catch(err => log(`Disconnect error: ${err}`)));
clearLogBtn.addEventListener("click", () => {
  logLines.length = 0;
  logEl.textContent = "";
});

motorEnableEl.addEventListener("change", () => {
  sendKV({ "motor.enable": motorEnableEl.checked ? 1 : 0 });
  logAction(`Motor enable ${motorEnableEl.checked ? "on" : "off"}`);
});

motorBrakeEl.addEventListener("change", () => {
  sendKV({ "motor.brake": motorBrakeEl.checked ? 1 : 0 });
  logAction(`Motor brake ${motorBrakeEl.checked ? "on" : "off"}`);
});

motorDirEl.addEventListener("change", () => {
  sendKV({ "motor.dir": motorDirEl.value });
  logAction(`Motor direction ${motorDirEl.value === "1" ? "forward" : "reverse"}`);
});

motorPwmEl.addEventListener("input", () => {
  updatePwmLabel();
  sendKV({ "motor.pwm": motorPwmEl.value });
});

motorStopBtn.addEventListener("click", () => {
  motorPwmEl.value = 0;
  motorBrakeEl.checked = false;
  updatePwmLabel();
  sendKV({ "motor.stop": 1, "motor.pwm": 0, "motor.brake": 0 });
  logAction("Motor coast stop");
});

motorBrakeBtn.addEventListener("click", () => {
  motorPwmEl.value = 0;
  motorBrakeEl.checked = true;
  motorEnableEl.checked = true;
  updatePwmLabel();
  sendKV({ "motor.enable": 1, "motor.brake": 1, "motor.pwm": 0 });
  logAction("Motor brake stop");
});

if (!("serial" in navigator)) {
  statusEl.textContent = "Web Serial not supported";
  connectBtn.disabled = true;
  log("Web Serial not supported. Use Chrome/Edge and http://localhost:8000.");
} else {
  log("Ready. Click Connect.");
}

updatePwmLabel();
