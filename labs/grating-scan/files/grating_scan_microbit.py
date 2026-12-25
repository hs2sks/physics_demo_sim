# 회절격자 각도 스캔 (micro:bit MicroPython + 28BYJ-48 + ULN2003 + 광다이오드)
# 배선: IN1~IN4 = P13~P16, 아날로그 센서 = P0, BH1750 = P19(SCL)·P20(SDA). 센서 전원은 3V
# 센서는 SENSOR 한 줄만 바꾼다: "BPW34", "CDS", "TEMT6000", "BH1750"
# A: 팔 -5도, B: 팔 +5도, A+B: 스캔 시작. 스캔 중 B 를 누르면 중지
from microbit import *

SENSOR = "BPW34"
STEPS_PER_REV = 4096   # 한 바퀴 시험으로 고친다(4076 근처인 모터가 많음)
HALF_RANGE = 50        # 좌우 스캔 각(도). 60 을 넘기지 않는다
SAMPLE_EVERY = 2
STEP_MS = 2
SETTLE_MS = 150 if SENSOR == "CDS" else 20   # CdS 는 반응이 느리다
PINS = (pin13, pin14, pin15, pin16)
SEQ = (1, 3, 2, 6, 4, 12, 8, 9)
pos = 0

def to_steps(deg):
    return int(deg * STEPS_PER_REV / 360)

def coils(v):
    for i in range(4):
        PINS[i].write_digital((v >> i) & 1)

def step1(d):
    global pos
    pos += d
    coils(SEQ[pos % 8])
    sleep(STEP_MS)

def move_to(target, can_stop=False):
    while pos != target:
        if can_stop and button_b.is_pressed():
            return False
        step1(1 if target > pos else -1)
    return True

def read_sensor():
    if SENSOR == "BH1750":
        # 팔이 멈춘 뒤 새로 한 번 재게 하고(180 ms) 읽는다. 단위 lx
        i2c.write(0x23, bytes([0x20]))
        sleep(180)
        d = i2c.read(0x23, 2)
        return ((d[0] << 8) | d[1]) * 10 // 12
    total = 0
    for i in range(16):
        total += pin0.read_analog()
    return total // 16

def scan():
    center = pos
    half = to_steps(HALF_RANGE)
    ok = move_to(center - half - to_steps(5), True)   # 백래시 제거
    ok = ok and move_to(center - half, True)
    print("# sensor=" + SENSOR)
    t0 = running_time()
    print("angle,value")
    while ok and pos <= center + half:
        sleep(SETTLE_MS)
        print("%.3f,%d" % ((pos - center) * 360 / STEPS_PER_REV, read_sensor()))
        for i in range(SAMPLE_EVERY):
            step1(1)
        ok = not button_b.is_pressed()
    display.show(Image.YES if ok else Image.NO)
    while button_b.is_pressed():
        sleep(50)
    move_to(center)
    coils(0)
    print("# seconds=%d" % ((running_time() - t0) // 1000))
    print("# done" if ok else "# stopped")

def main():
    display.show(Image.ARROW_N)
    while True:
        a = button_a.is_pressed()
        b = button_b.is_pressed()
        if a or b:
            sleep(300)   # A+B 를 함께 누를 시간
            a = a or button_a.is_pressed()
            b = b or button_b.is_pressed()
            if a and b:
                while button_a.is_pressed() or button_b.is_pressed():
                    sleep(50)
                scan()
            else:
                move_to(pos + to_steps(-5 if a else 5))
                coils(0)
        sleep(50)

main()
