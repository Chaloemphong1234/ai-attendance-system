const events = require("events");
const arduinoEvents = new events.EventEmitter();

let SerialPort = null;
let ReadlineParser = null;
try {
  const sp = require("serialport");
  SerialPort = sp.SerialPort;
  ReadlineParser = sp.ReadlineParser || require("@serialport/parser-readline").ReadlineParser;
} catch (e) {
  console.warn("⚠️ serialport npm package is not installed or failed to load. Arduino hardware will run in simulation mode.");
}

let arduinoPort = null;
const ARDUINO_PORT_NAME = process.env.ARDUINO_PORT || "COM3";
const ARDUINO_BAUD = parseInt(process.env.ARDUINO_BAUD || "9600");
const ARDUINO_ENABLED = process.env.ARDUINO_ENABLED === "true";

if (ARDUINO_ENABLED && SerialPort) {
  try {
    arduinoPort = new SerialPort({
      path: ARDUINO_PORT_NAME,
      baudRate: ARDUINO_BAUD,
      autoOpen: false,
    });

    arduinoPort.open((err) => {
      if (err) {
        console.warn(`⚠️ Arduino Serial Port connection error on ${ARDUINO_PORT_NAME}:`, err.message);
        console.warn("🔌 Arduino functions will run in simulation mode.");
        arduinoPort = null; // Fallback to simulated mode
      } else {
        console.log(`✅ Arduino Connected on Serial Port ${ARDUINO_PORT_NAME}`);
        
        // Setup reader
        const parser = arduinoPort.pipe(new ReadlineParser({ delimiter: "\n" }));
        parser.on("data", (data) => {
          const line = data.toString().trim();
          console.log(`📡 Serial in <- Arduino: ${line}`);
          if (line === "trigger_capture") {
            console.log("📏 [Proximity Sensor] Proximity trigger received! Triggering camera snapshot...");
            arduinoEvents.emit("trigger_capture");
          }
        });
      }
    });
  } catch (err) {
    console.warn("⚠️ Failed to initialize SerialPort:", err.message);
    console.warn("🔌 Running without real hardware connection.");
    arduinoPort = null;
  }
} else {
  console.log("🔌 Arduino communication is in simulation mode (No physical Arduino connected or serialport disabled).");
}

const sendToArduino = (message) => {
  if (arduinoPort && arduinoPort.isOpen) {
    arduinoPort.write(message + "\n", (err) => {
      if (err) {
        console.error("❌ Error writing to serial port:", err.message);
      } else {
        console.log(`📡 Serial out -> Arduino: ${message.trim()}`);
      }
    });
  } else {
    console.log(`💻 Simulated Arduino event: ${message.trim()}`);
  }
};

module.exports = {
  sendToArduino,
  arduinoEvents,
};
