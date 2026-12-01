// 단계 '완료' 표시를 이 브라우저에만 저장한다.
document.querySelectorAll('input[data-step]').forEach(function (box) {
  var key = 'trackerGuide:' + box.dataset.step;
  try { box.checked = localStorage.getItem(key) === '1'; } catch (e) {}
  box.addEventListener('change', function () {
    try { localStorage.setItem(key, box.checked ? '1' : '0'); } catch (e) {}
  });
});
