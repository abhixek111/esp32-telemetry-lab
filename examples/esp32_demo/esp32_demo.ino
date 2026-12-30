// TelemetryLab example. These values are simulated, not sensor readings.
#include <Arduino.h>
#include <math.h>
void setup() { Serial.begin(115200); }
void loop() {
  static unsigned long previous=0;
  const unsigned long now=millis();
  if(now-previous<180) return;
  previous=now;
  const float t=now/1000.0f;
  Serial.printf("{\"ms\":%lu,\"temperature\":%.2f,\"voltage\":%.3f,\"signal\":%.2f}\n",
    now, 24.0f+1.5f*sinf(t), 3.3f+0.09f*sinf(t*2.0f), 50.0f+18.0f*sinf(t*0.7f));
}
