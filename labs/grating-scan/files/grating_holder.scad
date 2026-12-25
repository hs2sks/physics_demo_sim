// 회절격자 홀더 + 판 지지대 (단위 mm). 격자 실물을 재서 card_w·card_t를 고친 뒤 출력한다.
card_w = 50;    // 격자 틀 가로
card_t = 2.0;   // 격자 틀 두께
win_w  = 5;     // 광원 쪽(-y) 창 가로: 좁게 두어 빛이 격자 중앙만 지나게 함
eye_w  = 28;    // 눈 쪽(+y) 창 가로: 넓게 두어 비스듬히 나가는 빛을 가리지 않음
win_h  = 22;    // 창 세로
axis_h = 60;    // 받침 바닥에서 창 중심까지
gap    = 0.4;   // 끼움 여유

plate_w = card_w + 10;
plate_h = axis_h + card_w/2 + 5;
plate_t = card_t + gap + 4;

difference() {
  union() {
    translate([-plate_w/2, -plate_t/2, 0]) cube([plate_w, plate_t, plate_h]);
    translate([-plate_w/2, -25, 0]) cube([plate_w, 50, 5]);          // 받침
  }
  // 위에서 끼우는 홈
  translate([-(card_w+gap)/2, -(card_t+gap)/2, axis_h - card_w/2])
    cube([card_w+gap, card_t+gap, card_w + 10]);
  // 보는 창: 광원 쪽은 좁게, 눈 쪽은 넓게
  translate([-win_w/2, -plate_t, axis_h - win_h/2]) cube([win_w, plate_t, win_h]);
  translate([-eye_w/2, 0, axis_h - win_h/2]) cube([eye_w, plate_t, win_h]);
}
