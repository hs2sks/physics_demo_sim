// 물시계 알림 장치 (Arduino UNO)
// 구슬이 포토인터럽터(또는 컵 위의 조도센서 모듈)를 가리면 부저를 울리고 기록한다.
const byte SENSOR = 2;        // 센서 모듈의 디지털 출력(DO)
const byte BUZZER = 8;        // 수동 부저
const int BLOCKED = HIGH;     // 가렸을 때의 값: 모듈마다 다르니 시리얼로 확인해 바꾼다
const unsigned long TARGET_S = 600;   // 목표 시간(초)

unsigned long startMs;
bool done = false;

void setup() {
  pinMode(SENSOR, INPUT);
  Serial.begin(9600);
  Serial.println("start: open the valve and press reset together");
  Serial.print("sensor now (not blocked): ");
  Serial.println(digitalRead(SENSOR));   // 가렸을 때 값은 이것과 반대
  startMs = millis();         // millis()는 물시계의 오차를 재는 '정답 시계'로만 쓴다
}

void loop() {
  if (done || digitalRead(SENSOR) != BLOCKED) return;
  delay(20);                  // 잡음 거르기: 구슬은 컵에 남아 계속 가린다
  if (digitalRead(SENSOR) != BLOCKED) return;
  float t = (millis() - startMs) / 1000.0;
  tone(BUZZER, 880, 1500);
  Serial.print("ball at (s): ");
  Serial.println(t, 1);
  Serial.print("error (s): ");
  Serial.println(t - TARGET_S, 1);
  done = true;
}
