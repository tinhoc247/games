/* lock.js – khóa các phím tắt mở cửa sổ code (DevTools / xem mã nguồn).
   Nạp ở đầu MỌI trang, ngay sau quota.js. Chặn: F12, Ctrl/Cmd+Shift+I/J/C/K, Ctrl/Cmd+Alt+I/J/C/U,
   Ctrl+U (xem nguồn), Ctrl+S (lưu trang) và chuột phải (menu "Kiểm tra").
   Lưu ý: đây chỉ là rào cản thông thường; người dùng vẫn có thể mở bằng menu trình duyệt. */
(function () {
  'use strict';
  function isBlocked(e) {
    var k = (e.key || '').toLowerCase(), c = e.code || '', kc = e.keyCode || e.which;
    var ctrl = e.ctrlKey || e.metaKey, shift = e.shiftKey, alt = e.altKey;
    // dùng cả e.code (không phụ thuộc bộ gõ / bàn phím) lẫn e.key
    function is(letter) { return k === letter || c === 'Key' + letter.toUpperCase(); }
    if (c === 'F12' || k === 'f12' || kc === 123) return true;                       // F12
    if (ctrl && shift && (is('i') || is('j') || is('c') || is('k') || is('e'))) return true; // Ctrl+Shift+I/J/C/K/E
    if (ctrl && alt && (is('i') || is('j') || is('c') || is('u'))) return true;     // Cmd+Opt+I/J/C/U (Mac)
    if (ctrl && !shift && !alt && (is('u') || is('s'))) return true;                // Ctrl+U, Ctrl+S
    return false;
  }
  function onKey(e) {
    if (isBlocked(e)) {
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      return false;
    }
  }
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKey, true);
  window.addEventListener('keypress', onKey, true);
  // Chuột phải: chặn menu "Kiểm tra / Xem nguồn trang", trừ ô nhập liệu (để còn dán/sao chép)
  window.addEventListener('contextmenu', function (e) {
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (t && t.isContentEditable)) return;
    e.preventDefault();
  }, true);
})();
