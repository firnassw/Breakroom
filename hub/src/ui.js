// Interaksi homepage Coping Corner: wake/sleep, tema, siang-malam, volume, popup.
(function () {
  var body = document.body;
  var os = document.getElementById('os');
  var scene = document.getElementById('scene');
  var awake = false, busy = false, theme = 0, volume = 0.7, lastVolume = 0.7;
  var themeNames = ['Hutan Rehat', 'Senja Kampus', 'Malam Belajar', 'Kertas Catatan'];

  /* Sound */
  var actx = null;
  function beep(freq, delay, dur) {
    if (volume <= 0) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      var t = actx.currentTime + (delay || 0);
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = 'square'; o.frequency.value = freq;
      g.gain.setValueAtTime(volume * 0.045, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.14));
      o.connect(g); g.connect(actx.destination);
      o.start(t); o.stop(t + (dur || 0.14) + 0.02);
    } catch (e) { /* audio unavailable */ }
  }
  function chime(up) {
    var notes = up ? [523, 659, 784, 1047] : [784, 659, 523, 392];
    notes.forEach(function (f, i) { beep(f, i * 0.11, 0.22); });
  }

  /* Wake / sleep */
  function wake() {
    if (awake || busy) return;
    busy = true; awake = true;
    chime(true);
    body.classList.add('zooming');
    if (window.Corner3D) window.Corner3D.wake();
    body.classList.add('awake');
    os.setAttribute('aria-hidden', 'false');
    scene.setAttribute('aria-hidden', 'true');
    setTimeout(function () { busy = false; body.classList.remove('zooming'); document.getElementById('btn-sleep').focus({ preventScroll: true }); }, 1550);
  }
  function sleep() {
    if (!awake || busy) return;
    busy = true; awake = false;
    closePopup(); closeMenus();
    chime(false);
    body.classList.add('zooming');
    if (window.Corner3D) window.Corner3D.sleep();
    body.classList.remove('awake');
    os.setAttribute('aria-hidden', 'true');
    scene.setAttribute('aria-hidden', 'false');
    setTimeout(function () { busy = false; body.classList.remove('zooming'); document.getElementById('btn-wake').focus({ preventScroll: true }); }, 1550);
  }
  function restart() {
    if (!awake) return;
    closeMenus(); closePopup();
    var boot = document.getElementById('boot');
    boot.classList.remove('on'); void boot.offsetWidth;
    boot.classList.add('on');
    beep(392, 0, 0.18); beep(523, 0.35, 0.18); beep(784, 0.8, 0.26);
    setTimeout(function () { boot.classList.remove('on'); }, 1450);
  }

  /* Theme / night */
  function cycleTheme() {
    theme = (theme + 1) % 4;
    body.setAttribute('data-theme', String(theme));
    if (window.Corner3D) window.Corner3D.setTheme(theme);
    document.getElementById('btn-theme').title = themeNames[theme];
    beep(660, 0, 0.1); beep(990, 0.09, 0.14);
  }
  function toggleNight() {
    var night = body.classList.toggle('night');
    if (window.Corner3D) window.Corner3D.setNight(night);
    document.getElementById('btn-night').setAttribute('aria-pressed', String(night));
    document.querySelector('#night-knob .ico-sun').style.display = night ? 'none' : '';
    document.querySelector('#night-knob .ico-moon').style.display = night ? '' : 'none';
    beep(night ? 440 : 880, 0, 0.12);
  }

  /* Volume (both sliders stay in sync) */
  var sliders = Array.prototype.slice.call(document.querySelectorAll('input.vol'));
  var speakers = Array.prototype.slice.call(document.querySelectorAll('[data-mute]'));
  function setVolume(v, fromSlider) {
    volume = Math.max(0, Math.min(1, v));
    if (volume > 0) lastVolume = volume;
    sliders.forEach(function (s) { if (s !== fromSlider) s.value = String(Math.round(volume * 100)); });
    speakers.forEach(function (s) { var m = volume === 0; var w = s.querySelector('.waves'), x = s.querySelector('.mute-x'); if (w) w.style.display = m ? 'none' : ''; if (x) x.style.display = m ? '' : 'none'; });
  }
  sliders.forEach(function (s) {
    s.addEventListener('input', function () { setVolume(Number(s.value) / 100, s); });
    s.addEventListener('change', function () { beep(880, 0, 0.1); });
  });
  speakers.forEach(function (s) {
    s.addEventListener('click', function () {
      setVolume(volume === 0 ? lastVolume : 0);
      beep(880, 0, 0.1);
    });
  });

  /* Menus */
  var menus = [
    { btn: document.getElementById('menu-file'), dd: document.getElementById('dd-file') },
    { btn: document.getElementById('menu-view'), dd: document.getElementById('dd-view') }
  ];
  function closeMenus() {
    menus.forEach(function (m) { m.dd.classList.remove('open'); m.btn.classList.remove('open'); m.btn.setAttribute('aria-expanded', 'false'); });
  }
  menus.forEach(function (m) {
    m.btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var wasOpen = m.dd.classList.contains('open');
      closeMenus();
      if (!wasOpen) {
        var r = m.btn.getBoundingClientRect();
        m.dd.style.left = Math.max(6, r.left) + 'px';
        m.dd.classList.add('open'); m.btn.classList.add('open');
        m.btn.setAttribute('aria-expanded', 'true');
        beep(1047, 0, 0.07);
      }
    });
    m.dd.addEventListener('click', function (e) { e.stopPropagation(); });
  });
  document.addEventListener('click', closeMenus);
  document.querySelectorAll('[data-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.getAttribute('data-act');
      closeMenus();
      if (act === 'restart') restart();
      else if (act === 'sleep') sleep();
      else if (act === 'theme') cycleTheme();
      else if (act === 'night') toggleNight();
      else if (act === 'about') openAbout();
    });
  });

  /* Popup */
  var popupWrap = document.getElementById('popup-wrap');
  var popupTitle = document.getElementById('popup-title');
  var popupBody = document.getElementById('popup-body');
  function openPopup(title, html) {
    popupTitle.textContent = title;
    popupBody.innerHTML = html;
    popupWrap.classList.add('open');
    beep(784, 0, 0.1); beep(1047, 0.08, 0.12);
    document.getElementById('popup-close').focus({ preventScroll: true });
  }
  function closePopup() { popupWrap.classList.remove('open'); }
  function openAbout() {
    openPopup('Tentang Coping Corner',
      '<p><strong>Coping Corner</strong> adalah sudut rehat digital buatan Kelompok 6 MSPD SI-C, mahasiswa Sistem Informasi UPN &ldquo;Veteran&rdquo; Yogyakarta.</p>' +
      '<p>Berangkat dari riset kami tentang second account Instagram, strategi coping stres akademik, dan kesehatan mental mahasiswa, kami membuat dua game kecil sebagai jeda yang sehat di tengah hari yang penuh.</p>' +
      '<ul>' +
      '<li><strong>Detektif Second Account</strong> &mdash; game misteri solo, 3 kasus, 4 tahap per kasus.</li>' +
      '<li><strong>Kartu 24</strong> &mdash; game hitung multiplayer dengan buzzer HP, sampai 12 pemain.</li>' +
      '</ul>' +
      '<p>Rehat sebentar itu bukan malas. Kadang itu cara paling masuk akal buat lanjut lagi.</p>');
  }
  document.getElementById('popup-close').addEventListener('click', function () { closePopup(); beep(523, 0, 0.09); });
  popupWrap.addEventListener('click', function (e) { if (e.target === popupWrap) closePopup(); });
  document.getElementById('btn-about').addEventListener('click', openAbout);
  document.getElementById('about-link').addEventListener('click', function (e) { e.preventDefault(); openAbout(); });

  /* Dock */
  document.querySelectorAll('[data-dock]').forEach(function (b) {
    b.addEventListener('click', function () {
      var target = b.getAttribute('data-dock');
      beep(880, 0, 0.09);
      if (target === 'about') { openAbout(); return; }
      var win = document.getElementById(target);
      if (win) {
        win.scrollIntoView({ behavior: 'smooth', block: 'center' });
        win.classList.add('flash');
        setTimeout(function () { win.classList.remove('flash'); }, 900);
      }
    });
  });
  document.getElementById('dock-about').addEventListener('click', function () {
    beep(880, 0, 0.09);
    openAbout();
  });

  /* Controls */
  document.getElementById('btn-wake').addEventListener('click', wake);
  document.getElementById('btn-sleep').addEventListener('click', sleep);
  document.getElementById('btn-restart').addEventListener('click', restart);
  document.getElementById('btn-theme').addEventListener('click', cycleTheme);
  document.getElementById('menu-theme').addEventListener('click', cycleTheme);
  document.getElementById('btn-night').addEventListener('click', toggleNight);

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key.toLowerCase();
    if (k === 'escape') {
      if (popupWrap.classList.contains('open')) closePopup();
      else if (awake) sleep();
      return;
    }
    if (k === 'z') { awake ? sleep() : wake(); }
    else if (k === 't') cycleTheme();
    else if (k === 'n' && !awake) toggleNight();
    else if (k === 'r' && awake) restart();
  });

})();
