// Interaksi homepage Breakroom: masuk/keluar layar, tema, siang-malam, volume.
(function () {
  var body = document.body;
  var os = document.getElementById('os');
  var scene = document.getElementById('scene');
  var awake = false, busy = false, theme = 0, volume = 0.7, lastVolume = 0.7;
  var themeNames = ['Hutan Rehat', 'Senja Kantor', 'Malam Belajar', 'Kertas Catatan'];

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

  /* Masuk / keluar layar */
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
    chime(false);
    body.classList.add('zooming');
    if (window.Corner3D) window.Corner3D.sleep();
    body.classList.remove('awake');
    os.setAttribute('aria-hidden', 'true');
    scene.setAttribute('aria-hidden', 'false');
    setTimeout(function () { busy = false; body.classList.remove('zooming'); document.getElementById('btn-wake').focus({ preventScroll: true }); }, 1550);
  }

  /* Tema / siang-malam */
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
    document.getElementById('btn-night-menu').setAttribute('aria-pressed', String(night));
    document.getElementById('btn-night-menu').firstChild.textContent = night ? 'Siang ' : 'Malam ';
    document.querySelector('#night-knob .ico-sun').style.display = night ? 'none' : '';
    document.querySelector('#night-knob .ico-moon').style.display = night ? '' : 'none';
    beep(night ? 440 : 880, 0, 0.12);
  }

  /* Volume (kedua slider tetap sinkron) */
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

  /* Kontrol */
  document.getElementById('btn-wake').addEventListener('click', wake);
  document.getElementById('btn-sleep').addEventListener('click', sleep);
  document.getElementById('btn-theme').addEventListener('click', cycleTheme);
  document.getElementById('menu-theme').addEventListener('click', cycleTheme);
  document.getElementById('btn-night').addEventListener('click', toggleNight);
  document.getElementById('btn-night-menu').addEventListener('click', toggleNight);

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key.toLowerCase();
    if (k === 'escape') { if (awake) sleep(); return; }
    if (k === 'z') { awake ? sleep() : wake(); }
    else if (k === 't') cycleTheme();
    else if (k === 'n') toggleNight();
  });

})();
