// 회절격자 각도 스캔 (Arduino UNO + 28BYJ-48 + ULN2003 + 광다이오드)
// 배선: IN1~IN4 = D8~D11, 센서 = A0, 버튼 = D2–GND
// 센서는 아래 SENSOR 한 줄만 바꾼다(배선은 홈페이지 '배선도' 참고)
// 시리얼 모니터 115200: s 스캔, x 중지, a/d 팔 5도 이동, r 한 바퀴(보정)

#include <Wire.h>

#define BPW34     0   // 광다이오드 + 47k (A0)
#define CDS       1   // CdS GL5528 + 10k (A0)
#define TEMT6000  2   // TEMT6000 모듈 OUT (A0)
#define BH1750    3   // BH1750(GY-302) I2C: SDA=A4, SCL=A5, ADDR=GND
#define SENSOR_TYPE BPW34

#if SENSOR_TYPE == CDS
  #define SENSOR_NAME "CDS"
#elif SENSOR_TYPE == TEMT6000
  #define SENSOR_NAME "TEMT6000"
#elif SENSOR_TYPE == BH1750
  #define SENSOR_NAME "BH1750"
#else
  #define SENSOR_NAME "BPW34"
#endif

const long STEPS_PER_REV = 4096;   // r 로 확인: 덜 돌거나 더 돌면 고친다(4076 근처인 모터가 많음)
const float HALF_RANGE = 50.0;     // 좌우 스캔 각(도). 60 을 넘기지 않는다
const int SAMPLE_EVERY = 2;        // 몇 스텝마다 재는가
const int STEP_MS = 2;             // 스텝 간격. 모터가 떨기만 하면 3~4
#if SENSOR_TYPE == CDS
const int SETTLE_MS = 150;         // CdS 는 반응이 느리다
#else
const int SETTLE_MS = 20;          // 멈춘 뒤 기다리는 시간
#endif
const int PINS[4] = {8, 9, 10, 11};
const int SENSOR_PIN = A0, BUTTON = 2;
const byte SEQ[8] = {B0001, B0011, B0010, B0110, B0100, B1100, B1000, B1001};

long pos = 0;          // 현재 위치(스텝). 켤 때 팔 방향이 0
bool stopFlag = false;

long toSteps(float deg) { return (long)(deg * STEPS_PER_REV / 360.0); }
float toDeg(long steps) { return steps * 360.0 / STEPS_PER_REV; }

void coils(byte v) { for (int i = 0; i < 4; i++) digitalWrite(PINS[i], (v >> i) & 1); }

void step1(int dir) {
  pos += dir;
  coils(SEQ[((pos % 8) + 8) % 8]);
  delay(STEP_MS);
}

bool aborted() {
  while (Serial.available()) if (Serial.read() == 'x') stopFlag = true;   // 줄바꿈 문자도 함께 비운다
  return stopFlag;
}

void moveTo(long target) {
  while (pos != target && !aborted()) step1(target > pos ? 1 : -1);
}

long readSensor() {
#if SENSOR_TYPE == BH1750
  // 팔이 멈춘 뒤 새로 한 번 재게 하고(180 ms) 읽는다. 단위 lx
  Wire.beginTransmission(0x23);
  Wire.write(0x20);
  if (Wire.endTransmission() != 0) return -1;   // 센서를 못 찾음
  delay(180);
  if (Wire.requestFrom(0x23, 2) != 2) return -1;
  long raw = Wire.read();
  raw = (raw << 8) | Wire.read();
  return raw * 10 / 12;
#else
  long sum = 0;
  for (int i = 0; i < 16; i++) sum += analogRead(SENSOR_PIN);
  return sum / 16;
#endif
}

void scan() {
  stopFlag = false;
  long center = pos, half = toSteps(HALF_RANGE), pre = toSteps(5);
  moveTo(center - half - pre);   // 백래시 제거: 더 뒤로 갔다가
  moveTo(center - half);         // 앞으로 오면서 시작
  if (readSensor() < 0) { Serial.println("# BH1750 not found"); moveTo(center); coils(0); return; }
  Serial.print("# sensor="); Serial.println(SENSOR_NAME);
  unsigned long t0 = millis();
  Serial.println("angle,value");
  while (pos <= center + half && !aborted()) {
    delay(SETTLE_MS);
    Serial.print(toDeg(pos - center), 3);
    Serial.print(',');
    Serial.println(readSensor());
    for (int i = 0; i < SAMPLE_EVERY; i++) step1(1);
  }
  bool wasStopped = stopFlag;
  stopFlag = false;
  moveTo(center);
  coils(0);
  Serial.print("# seconds="); Serial.println((millis() - t0) / 1000);
  Serial.println(wasStopped ? "# stopped" : "# done");
}

void setup() {
  for (int i = 0; i < 4; i++) pinMode(PINS[i], OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP);
  Serial.begin(115200);
  Wire.begin();
  Serial.println("# s:scan  x:stop  a/d:jog  r:one turn");
}

void loop() {
  if (digitalRead(BUTTON) == LOW) { delay(500); scan(); return; }
  if (!Serial.available()) return;
  char c = Serial.read();
  stopFlag = false;
  if (c == 's') scan();
  else if (c == 'a') { moveTo(pos - toSteps(5)); coils(0); }
  else if (c == 'd') { moveTo(pos + toSteps(5)); coils(0); }
  else if (c == 'r') { moveTo(pos + STEPS_PER_REV); coils(0); Serial.println("# one turn"); }
}
