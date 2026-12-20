/* Paper-collage sound effects, synthesized with WebAudio (no audio files).
   Browsers only allow sound after a click, tap or key press, so audio
   starts on the first gesture. The nav button turns it off and on and the
   choice is remembered. Other scripts call SFX.play('tear'|'slap'|...). */
(function () {
    'use strict';
    var KEY = 'mm-sfx';
    var wanted = true;
    try { wanted = localStorage.getItem(KEY) !== 'off'; } catch (e) { }
    var AC = window.AudioContext || window.webkitAudioContext;
    var ctx = null, master = null, noiseBuf = null, last = {};

    function ensure() {
        if (!AC) return null;
        if (!ctx) {
            ctx = new AC();
            master = ctx.createGain();
            master.gain.value = .55;
            var comp = ctx.createDynamicsCompressor();
            master.connect(comp);
            comp.connect(ctx.destination);
            var len = ctx.sampleRate * 2;
            noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
            var d = noiseBuf.getChannelData(0);
            for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        }
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
    }
    function live() { return wanted && ctx && ctx.state === 'running'; }
    function rnd(a, b) { return a + Math.random() * (b - a); }

    function noise(t, dur, type, freq, q, peak, attack, out) {
        var s = ctx.createBufferSource();
        s.buffer = noiseBuf;
        s.playbackRate.value = rnd(.85, 1.15);
        var f = ctx.createBiquadFilter();
        f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(peak, t + (attack || .003));
        g.gain.exponentialRampToValueAtTime(.0001, t + dur);
        s.connect(f); f.connect(g); g.connect(out || master);
        s.start(t, rnd(0, 1.5)); s.stop(t + dur + .02);
        return f;
    }
    function tone(t, dur, f0, f1, peak, type) {
        var o = ctx.createOscillator();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(f0, t);
        o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        var g = ctx.createGain();
        g.gain.setValueAtTime(peak, t);
        g.gain.exponentialRampToValueAtTime(.0001, t + dur);
        o.connect(g); g.connect(master);
        o.start(t); o.stop(t + dur + .02);
    }

    var SOUNDS = {
        /* paper rip: a dense run of crackly grains that rises in pitch */
        tear: function (t) {
            var dur = rnd(.55, .75), n = 70;
            for (var i = 0; i < n; i++) {
                var k = i / n, at = t + k * dur + rnd(0, .012);
                noise(at, rnd(.012, .04), 'bandpass', 900 + k * 2600 + rnd(-300, 300), 1.4, rnd(.25, .7) * (1 - k * .4));
            }
            noise(t, dur, 'highpass', 1800, .7, .12, .05);
        },
        /* paper slapped onto the board */
        slap: function (t) {
            noise(t, rnd(.07, .1), 'lowpass', rnd(1400, 2200), .8, .9);
            tone(t, .09, rnd(150, 190), 60, .35);
        },
        /* rubber stamp: thump plus a short squish */
        stamp: function (t) {
            tone(t, .22, 95, 38, .9);
            noise(t, .05, 'lowpass', 900, 1, .8);
            noise(t + .03, .12, 'bandpass', 500, 2, .25, .02);
        },
        /* thermal receipt printer: a run of quick ticks */
        print: function (t) {
            for (var i = 0; i < 26; i++) {
                var at = t + i * .042 + rnd(0, .006);
                noise(at, .018, 'bandpass', rnd(3000, 4200), 5, .35);
                if (i % 2) tone(at, .02, 1400, 1300, .03, 'square');
            }
        },
        /* masking tape pulled off the roll */
        tape: function (t) {
            var f = noise(t, .22, 'bandpass', 2600, 3, .35, .02);
            f.frequency.linearRampToValueAtTime(5200, t + .2);
        },
        /* push pin pressed through paper into the board */
        pin: function (t) {
            noise(t, .03, 'highpass', 3000, 1, .5);
            tone(t, .04, 2400, 1700, .06, 'triangle');
            tone(t + .012, .08, 160, 70, .4);
            noise(t + .012, .06, 'lowpass', 900, 1, .35);
        },
        /* binder or paper clip snapping shut */
        clip: function (t) {
            noise(t, .02, 'bandpass', 3600, 6, .7);
            tone(t, .03, 2600, 2100, .05, 'square');
            noise(t + .04, .03, 'bandpass', 2400, 5, .55);
            tone(t + .04, .05, 1500, 1100, .05, 'square');
        },
        /* small paper tick for buttons */
        tick: function (t) {
            noise(t, .035, 'highpass', 2500, 1, .5);
            tone(t, .03, 900, 600, .08, 'triangle');
        }
    };
    var GAP = { tear: .5, slap: .07, stamp: .3, print: .8, tape: .15, tick: .04, pin: .08, clip: .1 };

    function play(name) {
        if (!live() || !SOUNDS[name]) return;
        var now = ctx.currentTime;
        if (last[name] && now - last[name] < GAP[name]) return;
        last[name] = now;
        SOUNDS[name](now + .01);
    }

    /* ---------- toggle button ---------- */
    var btns = [];
    function paint() {
        var on = wanted && ctx && ctx.state === 'running';
        btns.forEach(function (b) {
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
            b.setAttribute('aria-label', on ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์');
            b.classList.toggle('on', on);
            var ic = b.querySelector('.material-symbols-outlined');
            if (ic) ic.textContent = on ? 'volume_up' : 'volume_off';
        });
    }
    function save() { try { localStorage.setItem(KEY, wanted ? 'on' : 'off'); } catch (e) { } }

    function bind() {
        btns = Array.prototype.slice.call(document.querySelectorAll('.sfx-btn'));
        if (!AC) { btns.forEach(function (b) { b.hidden = true; }); return; }
        btns.forEach(function (b) {
            b.addEventListener('click', function (e) {
                e.stopPropagation();
                wanted = !(wanted && ctx && ctx.state === 'running');
                save();
                if (wanted) {
                    ensure();
                    (ctx.state === 'running' ? Promise.resolve() : ctx.resume()).then(function () { paint(); play('stamp'); });
                }
                paint();
            });
        });
        paint();
    }

    /* the first gesture anywhere unlocks audio, unless it was turned off */
    function unlock(e) {
        if (!wanted || !AC) return;
        if (e && e.target && e.target.closest && e.target.closest('.sfx-btn')) return;
        ensure();
        if (ctx.state === 'running') { paint(); return; }
        ctx.resume().then(paint);
    }
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
        window.addEventListener(ev, unlock, { passive: true });
    });

    /* small clicks on buttons and filters */
    document.addEventListener('click', function (e) {
        var el = e.target.closest && e.target.closest('.filter-btn, .load-more-btn, .submit-btn, summary, .nav-links a, .hamburger, .mobile_nav_items a');
        if (el) play(el.matches('.load-more-btn') ? 'tape' : 'tick');
    });

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
    else bind();

    window.SFX = { play: play };
})();
