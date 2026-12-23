/* 마이크로비트 실험실 → 실제 보드에 올리기 (WebUSB). MicroPython 펌웨어에 main.py 를 담아 올린다.
 * 첫 연결은 브라우저 보안 규칙상 사용자가 장치를 골라야 하고, 한 번 허용한 보드는 꽂으면 자동으로 연결된다.
 * 라이브러리·펌웨어: vendor/microbit/ (micro:bit 교육재단, MIT). 시리얼 출력은 lab.js 의 출력 창·그래프로 보낸다. */
(function () {
  'use strict';
  const FW = [['micropython-microbit-v1.1.1.hex', 'V1'], ['micropython-microbit-v2.1.2.hex', 'V2']];
  const $ = id => document.getElementById(id);
  const state = (m, bad) => { $('mb-state').textContent = m; $('mb-state').className = 'st' + (bad ? ' bad' : ''); };
  const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

  if (!navigator.usb || !window.MBUSB) {
    $('mb-pick').disabled = $('mb-go').disabled = true;
    state('실제 보드에 올리려면 컴퓨터의 Chrome 또는 Edge가 필요해요.', true);
    return;
  }

  const { createUSBConnection, MicropythonFsHex, microbitBoardId } = window.MBUSB;
  const usb = createUSBConnection({ deviceSelectionMode: 'UseAnyAllowed' });
  usb.initialize();                             // 선을 뽑는 것 등을 감지하게 한다
  let busy = false, live = false;              // live: 실제 보드의 출력을 화면에 보이는 중
  let firmware = null;
  const loadFirmware = () => firmware || (firmware = Promise.all(FW.map(async ([file, v]) => {
    const r = await fetch('../../vendor/microbit/' + file);
    if (!r.ok) throw new Error('펌웨어를 내려받지 못했어요.');
    return { hex: await r.text(), boardId: microbitBoardId[v] };
  })).catch(e => { firmware = null; throw e; }));

  const MSG = {
    'no-device-selected': '보드를 고르지 않았어요.',
    'device-in-use': '다른 탭이나 프로그램이 보드를 쓰고 있어요. 닫고 다시 해 보세요.',
    'device-disconnected': '보드 연결이 끊겼어요. 선을 다시 꽂아 주세요.',
    'firmware-update-required': '보드의 USB 펌웨어가 오래됐어요. microbit.org의 펌웨어 업데이트가 필요해요.',
    'timeout': '보드가 응답하지 않아요. 선을 다시 꽂고 해 보세요.',
  };
  const fail = e => state(MSG[e && e.code] || '보드에 연결하지 못했어요. 선을 다시 꽂고 해 보세요. (' + (e && (e.code || e.message)) + ')', true);

  usb.addEventListener('serialdata', e => { if (live) emit('mb-serial', e.data); });
  usb.addEventListener('status', ({ status }) => {
    if (status === 'Connected') state('✔ 보드가 연결됐어요.');
    else if (status === 'Disconnected' || status === 'NoAuthorizedDevice') state('보드가 연결되어 있지 않아요.');
  });

  async function connect() {
    if (usb.status !== 'Connected') await usb.connect();
  }
  async function auto() {                       // 이미 허용한 보드만: 장치 고르기 창은 띄우지 않는다
    if (busy || $('view-py').hidden) return;
    const known = (await navigator.usb.getDevices()).some(d => d.vendorId === 0x0d28);
    if (known) connect().catch(fail);
  }
  navigator.usb.addEventListener('connect', () => setTimeout(auto, 500));

  $('mb-pick').addEventListener('click', () => connect().then(() => state('✔ 보드가 연결됐어요.')).catch(fail));
  $('mb-go').addEventListener('click', async () => {
    if (busy) return;
    busy = true; $('mb-go').disabled = $('mb-pick').disabled = true;
    const code = $('code').value;
    try {
      await connect();                          // 장치 고르기는 누른 직후여야 해서 펌웨어보다 먼저
      state('준비하는 중…');
      const hexes = await loadFirmware();
      live = false; emit('mb-upload');
      await usb.flash(async version => {
        const fs = new MicropythonFsHex(hexes);
        fs.write('main.py', code);
        live = true;
        return fs.getIntelHex(microbitBoardId[version]);
      }, { partial: true, progress: (stage, p) => state('올리는 중… ' + (p == null ? '' : Math.round(p * 100) + '%')) });
      live = true;
      state('✔ 보드에 올렸어요. 보드의 print가 아래 시리얼 출력에 나와요.');
    } catch (e) { fail(e); }
    busy = false; $('mb-go').disabled = $('mb-pick').disabled = false;
  });
  $('run').addEventListener('click', () => { live = false; });      // 가상 실행으로 돌아가면 보드 출력은 섞지 않는다
  $('tab-bl').addEventListener('click', () => { live = false; usb.disconnect().catch(() => { }); });   // 블록 화면(MakeCode)이 USB를 쓰게 놓아 준다
  $('tab-py').addEventListener('click', () => setTimeout(auto, 0));
  auto();
})();
