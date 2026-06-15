/*
  AI Face Attendance System - Arduino R4 WiFi Code
  
  Description:
    1. Measures distance using an HC-SR04 Ultrasonic sensor.
       If someone walks within 50cm, it sends a serial trigger "trigger_capture" 
       to the PC to capture their face via the webcam.
    2. Receives verification results back from the Node.js backend over USB Serial:
       - check_in:student_code:first_name:status
         -> Welcomes student, lights Green LED, plays beep, displays name on LCD Line 1.
       - error:MESSAGE
         -> Access Denied, lights Red LED, plays double beep, displays error on LCD.
    
  Hardware Setup:
    - Arduino R4 WiFi (or Uno/Nano)
    - HC-SR04 Ultrasonic Sensor:
      * VCC -> 5V
      * GND -> GND
      * Trig -> Pin 11
      * Echo -> Pin 12
    - I2C LCD 16x2 (SDA to SDA, SCL to SCL)
    - Green LED -> Pin 8 (via 220-ohm resistor)
    - Red LED -> Pin 9 (via 220-ohm resistor)
    - Buzzer -> Pin 10
*/

#include <Wire.h>
#include <LiquidCrystal_I2C.h>

// Initialize LCD. Standard I2C address is 0x27 or 0x3F. 16 cols, 2 rows.
LiquidCrystal_I2C lcd(0x27, 16, 2);

// Pin Configurations
const int TRIG_PIN = 11;
const int ECHO_PIN = 12;
const int GREEN_LED = 8;
const int RED_LED = 9;
const int BUZZER = 10;

// Variables for sensor reading
long duration;
int distance;
unsigned long lastTriggerTime = 0;
const unsigned long TRIGGER_COOLDOWN = 4000; // 4 seconds cooldown between captures

void setup() {
  // Initialize Serial communication at 9600 Baud rate
  Serial.begin(9600);
  
  // Pin modes
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(GREEN_LED, OUTPUT);
  pinMode(RED_LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  
  // Power-on test: blink LEDs and beep
  digitalWrite(GREEN_LED, HIGH);
  digitalWrite(RED_LED, HIGH);
  tone(BUZZER, 1000, 150);
  delay(300);
  digitalWrite(GREEN_LED, LOW);
  digitalWrite(RED_LED, LOW);
  
  // Initialize LCD
  lcd.init();
  lcd.backlight();
  
  showReadyMessage();
}

void loop() {
  // 1. Measure distance using HC-SR04
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  
  duration = pulseIn(ECHO_PIN, HIGH, 30000); // 30ms timeout (approx 5 meters max)
  
  if (duration > 0) {
    distance = duration * 0.034 / 2; // calculate distance in cm
    
    // Check if distance <= 50cm and cooldown has expired
    if (distance > 0 && distance <= 50 && (millis() - lastTriggerTime > TRIGGER_COOLDOWN)) {
      lastTriggerTime = millis();
      
      // Print command to Serial - read by Node.js backend
      Serial.println("trigger_capture");
      
      // Visual & Audio confirmation on sensor trigger
      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print("Detecting Person");
      lcd.setCursor(0, 1);
      lcd.print("Distance: ");
      lcd.print(distance);
      lcd.print(" cm");
      
      tone(BUZZER, 1800, 50); // very short tick beep
      delay(500);
    }
  }

  // 2. Listen to Serial commands from PC Backend
  if (Serial.available() > 0) {
    String data = Serial.readStringUntil('\n');
    data.trim();
    
    if (data.startsWith("check_in:")) {
      // Format: check_in:student_code:first_name:status
      int firstColon = data.indexOf(':', 9);
      int secondColon = data.indexOf(':', firstColon + 1);
      
      String code = data.substring(9, firstColon);
      String name = data.substring(firstColon + 1, secondColon);
      String status = data.substring(secondColon + 1);
      
      // LCD Output
      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print(name.substring(0, 16)); // Line 1: First Name
      lcd.setCursor(0, 1);
      lcd.print("Code:" + code.substring(0, 11)); // Line 2: Student Code
      
      // Success indicators
      digitalWrite(GREEN_LED, HIGH);
      tone(BUZZER, 1500, 250); // Beep 250ms
      delay(3000);
      digitalWrite(GREEN_LED, LOW);
      
      showReadyMessage();
    } 
    else if (data.startsWith("error:")) {
      String errMsg = data.substring(6);
      
      // LCD Output
      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print("Access Denied!");
      lcd.setCursor(0, 1);
      
      if (errMsg == "Duplicate") {
        lcd.print("Checked In Today");
      } else {
        lcd.print(errMsg.substring(0, 16));
      }
      
      // Error indicators
      digitalWrite(RED_LED, HIGH);
      tone(BUZZER, 800, 150);
      delay(250);
      tone(BUZZER, 800, 150);
      delay(2600);
      digitalWrite(RED_LED, LOW);
      
      showReadyMessage();
    }
  }
  
  delay(100); // short delay to ease loop
}

void showReadyMessage() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("  SCAN YOUR FACE");
  lcd.setCursor(0, 1);
  lcd.print(" STAND <= 50 CM ");
}
