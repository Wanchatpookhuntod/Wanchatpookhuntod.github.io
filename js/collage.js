/* Torn paper collage effects
   - torn edges (clip-path polygons) for anything with data-torn
   - ransom-note letters for data-ransom
   - hero sheet that tears in two on scroll
   - class photo strips that line up on scroll
   - receipt that prints out, pieces that slap onto the page
   Works on index.html and player.html; every part checks that its elements exist. */
(function () {
    'use strict';

    var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var isMobile = function () { return window.innerWidth <= 760; };

    // small seeded random, so the collage looks the same on every visit
    function rng(a) {
        return function () {
            a |= 0; a = a + 0x6D2B79F5 | 0;
            var t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    var clamp = function (v, a, b) { return Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, v)); };
    var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
    var easeInOut = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

    /* ---------- ransom-note letters ---------- */
    var FONTS = [
        ['Anton', 400, 1], ['Abril Fatface', 400, 0], ['Rubik Mono One', 400, 1],
        ['Instrument Serif', 400, 0, 'italic'], ['Space Mono', 700, 1], ['Kanit', 900, 0]
    ];
    var COLS = [
        ['#FBF8F1', '#161514'], ['#161514', '#FBF8F1'], ['#E5342A', '#fff'], ['#F6D93C', '#161514'],
        ['#2448D6', '#fff'], ['#ECE6D8', '#E5342A'], ['#F3A9C1', '#161514'], ['#C79F6B', '#161514']
    ];
    var graphemes = (window.Intl && Intl.Segmenter)
        ? function (t) { return Array.from(new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(t), function (x) { return x.segment; }); }
        : function (t) { return Array.from(t); };

    function buildRansom(root) {
        root.querySelectorAll('[data-ransom]').forEach(function (el, k) {
            if (el.dataset.built) return;
            el.dataset.built = '1';
            var r = rng(k * 131 + 7);
            var txt = el.dataset.ransom;
            if (!el.hasAttribute('aria-hidden')) {
                el.setAttribute('role', 'img');
                el.setAttribute('aria-label', txt);
            }
            txt.split(' ').forEach(function (word) {
                var wd = document.createElement('span');
                wd.className = 'rw';
                el.appendChild(wd);
                graphemes(word).forEach(function (ch) {
                    var f = FONTS[Math.floor(r() * FONTS.length)];
                    var c = COLS[Math.floor(r() * COLS.length)];
                    var s = document.createElement('span');
                    s.className = 'rl';
                    s.setAttribute('aria-hidden', 'true');
                    var t = ch;
                    if (/[a-z]/i.test(ch)) {
                        t = (f[3] || r() < .25) ? ch.toLowerCase() : ch.toUpperCase();
                        if (f[2]) t = ch.toUpperCase();
                    }
                    s.textContent = t;
                    s.style.cssText = "font-family:'" + f[0] + "';font-weight:" + f[1] + ';font-style:' + (f[3] || 'normal') +
                        ';background:' + c[0] + ';color:' + c[1] + ';rotate:' + (r() * 14 - 7).toFixed(1) + 'deg;translate:0 ' +
                        (r() * .14 - .07).toFixed(2) + 'em;font-size:' + (0.86 + r() * .3).toFixed(2) + 'em';
                    s.dataset.torn = 'trbl'; s.dataset.amp = '3'; s.dataset.step = '7';
                    wd.appendChild(s);
                });
            });
        });
    }

    /* ---------- torn edges: % along the edge, px into the paper ---------- */
    function tear(sides, amp, nh, nv, r) {
        var P = [], w = amp * .5;
        var d = function (on) {
            if (!on) return 0;
            w += (r() - .5) * amp * .9;
            w = Math.max(0, Math.min(amp, w));
            return +(w * .72 + r() * amp * .28).toFixed(1);
        };
        var T = sides.indexOf('t') > -1, R = sides.indexOf('r') > -1, B = sides.indexOf('b') > -1, L = sides.indexOf('l') > -1;
        var h1 = T ? nh : 1, h2 = B ? nh : 1, v1 = R ? nv : 1, v2 = L ? nv : 1, i;
        for (i = 0; i < h1; i++) P.push((i / h1 * 100).toFixed(2) + '% ' + d(T) + 'px');
        for (i = 0; i < v1; i++) P.push('calc(100% - ' + d(R) + 'px) ' + (i / v1 * 100).toFixed(2) + '%');
        for (i = 0; i < h2; i++) P.push((100 - i / h2 * 100).toFixed(2) + '% calc(100% - ' + d(B) + 'px)');
        for (i = 0; i < v2; i++) P.push(d(L) + 'px ' + (100 - i / v2 * 100).toFixed(2) + '%');
        return 'polygon(' + P.join(',') + ')';
    }
    var seedCount = 11;
    function tornEl(el) {
        if (!el.dataset.seed) el.dataset.seed = seedCount++;
        var r = rng(+el.dataset.seed * 977);
        var amp = +(el.dataset.amp || 6), step = +(el.dataset.step || 11);
        var w = el.offsetWidth || 240, h = el.offsetHeight || 120;
        el.style.clipPath = tear(el.dataset.torn, amp, Math.max(4, Math.round(w / step)), Math.max(4, Math.round(h / step)), r);
    }
    function applyTorn(root) { root.querySelectorAll('[data-torn]').forEach(tornEl); }

    /* ---------- torn top edge for each sheet ---------- */
    function buildEdges() {
        document.querySelectorAll('.sw').forEach(function (sw, k) {
            if (sw.querySelector(':scope > .edge-w')) return;
            var ew = document.createElement('div');
            ew.className = 'edge-w';
            ew.setAttribute('aria-hidden', 'true');
            var e = document.createElement('div');
            e.className = 'edge ' + (sw.dataset.edge || 'news');
            var r = rng(k * 53 + 5), n = Math.max(30, Math.min(140, Math.round(window.innerWidth / 13))), P = [], w = 12;
            for (var i = 0; i <= n; i++) {
                w += (r() - .5) * 16;
                w = Math.max(2, Math.min(26, w));
                P.push((i / n * 100).toFixed(2) + '% ' + (w + r() * 6).toFixed(1) + 'px');
            }
            P.push('100% 100%', '0% 100%');
            e.style.clipPath = 'polygon(' + P.join(',') + ')';
            ew.appendChild(e);
            sw.insertBefore(ew, sw.firstChild);
        });
    }

    /* ---------- hero: split the collage along a jagged tear ---------- */
    var heroLeft = document.querySelector('.half.l');
    function buildHero() {
        if (!heroLeft) return;
        var old = document.querySelector('.half.r');
        if (old) old.remove();
        var m = isMobile(), r = rng(4242), n = Math.round(window.innerHeight / 14);
        var top = m ? .5 : .56, bot = m ? .47 : .5, pts = [], w = 0, i;
        for (i = 0; i <= n; i++) {
            var t = i / n;
            w += (r() - .5) * 1.6;
            w = Math.max(-2.5, Math.min(2.5, w));
            pts.push([(top + (bot - top) * t) * 100 + w + (r() - .5) * .9, t * 100]);
        }
        var line = function (off) {
            return pts.map(function (p) {
                var x = off ? 'calc(' + p[0].toFixed(2) + '% ' + off() + ')' : p[0].toFixed(2) + '%';
                return x + ' ' + p[1].toFixed(2) + '%';
            }).join(',');
        };
        var out = function () { return '+ ' + (3 + r() * 7).toFixed(1) + 'px'; };
        var inn = function () { return '- ' + (3 + r() * 7).toFixed(1) + 'px'; };
        heroLeft.querySelector('.comp').style.clipPath = 'polygon(0% 0%,' + line() + ',0% 100%)';
        heroLeft.querySelector('.fiber').style.clipPath = 'polygon(0% 0%,' + line(out) + ',0% 100%)';
        var right = heroLeft.cloneNode(true);
        right.className = 'half r';
        right.setAttribute('aria-hidden', 'true');
        right.querySelectorAll('h1, [id]').forEach(function (el) {
            if (el.tagName === 'H1') el.remove(); else el.removeAttribute('id');
        });
        right.querySelectorAll('a, button').forEach(function (el) { el.setAttribute('tabindex', '-1'); });
        right.querySelector('.comp').style.clipPath = 'polygon(100% 0%,' + line() + ',100% 100%)';
        right.querySelector('.fiber').style.clipPath = 'polygon(100% 0%,' + line(inn) + ',100% 100%)';
        heroLeft.after(right);
    }

    /* ---------- class photo strips ---------- */
    var sp = document.getElementById('strip-photo');
    var strips = [];
    function buildStrips() {
        if (!sp) return;
        var N = 7, r = rng(991), src = sp.dataset.src;
        for (var i = 0; i < N; i++) {
            var s = document.createElement('div');
            s.className = 'strp';
            s.innerHTML = '<div data-torn="tb" data-amp="6" data-step="9" data-seed="' + (400 + i) + '"><img src="' + src + '" alt="" loading="lazy"></div>';
            sp.appendChild(s);
            strips.push({ el: s, dx: (i % 2 ? 1 : -1) * (10 + r() * 16), rot: r() * 10 - 5, dy: r() * 6 - 3, d: r() * .18 });
        }
    }
    function layoutStrips() {
        if (!sp) return;
        var W = sp.clientWidth, H = sp.clientHeight, N = strips.length, h = H / N, ir = 1980 / 1027;
        var iw = W, ih = W / ir;
        if (ih < H) { ih = H; iw = H * ir; }
        var ox = (W - iw) / 2, oy = (H - ih) / 2;
        strips.forEach(function (s, i) {
            s.el.style.top = (i * h - 4) + 'px';
            s.el.style.height = (h + 8) + 'px';
            var im = s.el.querySelector('img');
            im.style.width = iw + 'px';
            im.style.height = ih + 'px';
            im.style.left = ox + 'px';
            im.style.top = (oy - i * h + 4) + 'px';
        });
    }

    /* ---------- slap-in on scroll ---------- */
    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
        es.forEach(function (e) {
            if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); sfx(e.target.querySelector('.pin') ? 'pin' : e.target.querySelector('.pclip, .bclip') ? 'clip' : 'slap'); }
        });
    }, { threshold: .15, rootMargin: '0px 0px -6% 0px' }) : null;
    function watchSlaps(root) {
        root.querySelectorAll('[data-slap]:not(.in), [data-io]:not(.in)').forEach(function (el) {
            if (io && !RM) io.observe(el); else el.classList.add('in');
        });
    }

    /* ---------- gallery cards (built later by video-gallery.js) ---------- */
    var TAPES = ['', 'red', 'blue', ''];
    var PCLIP = '<svg viewBox="0 0 24 74"><defs><linearGradient id="pcg" x1="0" x2="1"><stop offset="0" stop-color="#7d838a"/><stop offset=".5" stop-color="#f1f3f5"/><stop offset="1" stop-color="#868c93"/></linearGradient></defs>' +
        '<path d="M8 56 V16 a4 4 0 0 1 8 0 V62 a6.5 6.5 0 0 1 -13 0 V10 a9 9 0 0 1 18 0 V52" fill="none" stroke="url(#pcg)" stroke-width="2.2" stroke-linecap="round"/></svg>';
    function dressCards(grid) {
        grid.querySelectorAll('.video-item:not([data-dressed])').forEach(function (card, i) {
            card.dataset.dressed = '1';
            var r = rng((card.getAttribute('href') || '').length * 31 + i * 7 + 3);
            card.style.setProperty('--r', (r() * 7 - 3.5).toFixed(1) + 'deg');
            card.style.setProperty('--tr', (r() * 10 - 5).toFixed(0) + 'deg');
            if (i % 3 === 1) {
                /* every third card is held by a paper clip instead of tape */
                var clip = document.createElement('i');
                clip.className = 'pclip';
                clip.setAttribute('aria-hidden', 'true');
                clip.innerHTML = PCLIP;
                card.insertBefore(clip, card.firstChild);
            } else {
                var tape = document.createElement('i');
                tape.className = 'tape ' + TAPES[i % 4];
                tape.setAttribute('aria-hidden', 'true');
                tape.dataset.torn = 'lr'; tape.dataset.amp = '4'; tape.dataset.step = '5';
                card.insertBefore(tape, card.firstChild);
                tornEl(tape);
            }
            var thumb = card.querySelector('.video-thumbnail, .video-thumbnail-iframe, .video-container');
            if (thumb) {
                thumb.dataset.torn = 'trbl'; thumb.dataset.amp = '5';
                var img = thumb.querySelector('img');
                if (img) { img.dataset.torn = 'trbl'; img.dataset.amp = '11'; }
            }
            card.dataset.slap = '';
            card.style.setProperty('--d', ((i % 3) * .08) + 's');
            applyTorn(card);
        });
        watchSlaps(grid);
    }

    /* ---------- mouse parallax ---------- */
    var mx = 0, my = 0, tx = 0, ty = 0;
    window.addEventListener('mousemove', function (e) {
        if (window.matchMedia('(hover: none)').matches) return;
        tx = e.clientX / window.innerWidth - .5;
        ty = e.clientY / window.innerHeight - .5;
    });

    /* ---------- per-frame scroll effects ---------- */
    var hero = document.querySelector('.hero');
    var rvIn = document.querySelector('.rv-in');
    var stage = document.getElementById('strips');
    var cap = document.getElementById('strips-cap');
    var printer = document.getElementById('printer');
    var receipt = document.getElementById('receipt-w');
    var stamp = document.getElementById('stamp');
    var pars = [];
    var depthEls = [];

    function sfx(n) { if (window.SFX) window.SFX.play(n); }
    var heard = { tear: false, strips: false, print: false, stamp: false };
    function frame() {
        mx += (tx - mx) * .08;
        my += (ty - my) * .08;
        var vh = window.innerHeight;

        if (hero && !RM) {
            var hr = hero.getBoundingClientRect();
            var p = clamp(-hr.top / (hero.offsetHeight - vh));
            var L = document.querySelector('.half.l'), R = document.querySelector('.half.r');
            if (L && R && hr.bottom > 0) {
                var crack = clamp(p / .12), e = easeInOut(clamp((p - .1) / .8));
                L.style.transform = 'translate(' + (-crack * 1.2 - e * 72) + 'vw,' + (e * 14) + 'vh) rotate(' + (-crack * .8 - e * 16) + 'deg)';
                R.style.transform = 'translate(' + (crack * 1.2 + e * 72) + 'vw,' + (e * 8) + 'vh) rotate(' + (crack * .8 + e * 13) + 'deg)';
                L.classList.toggle('moving', p > .01);
                R.classList.toggle('moving', p > .01);
                L.style.visibility = R.style.visibility = e < .999 ? '' : 'hidden';
                if (p > .03 && !heard.tear) { heard.tear = true; sfx('tear'); }
                else if (p < .005) heard.tear = false;
                if (rvIn) rvIn.style.transform = 'scale(' + (1.12 - .12 * easeOut(clamp((p - .1) / .8))) + ') rotate(' + ((1 - easeOut(clamp(p / .9))) * 3) + 'deg)';
                depthEls.forEach(function (el) {
                    var d = +el.dataset.depth;
                    el.style.translate = (-mx * d * 1.4).toFixed(1) + 'px ' + (-my * d).toFixed(1) + 'px';
                });
            }
        }

        if (stage) {
            var sr = stage.getBoundingClientRect();
            if (sr.top < vh && sr.bottom > 0) {
                var q = clamp(-sr.top / (stage.offsetHeight - vh));
                strips.forEach(function (s) {
                    var k = RM ? 1 : easeOut(clamp((q - .04 - s.d) / .5)), m = 1 - k;
                    if (k > .97 && !s.landed) { s.landed = true; sfx('slap'); }
                    else if (k < .5) s.landed = false;
                    s.el.style.transform = 'translate(' + (s.dx * m).toFixed(2) + 'vw,' + (s.dy * m).toFixed(2) + 'vh) rotate(' + (s.rot * m).toFixed(2) + 'deg)';
                });
                if (cap) cap.classList.toggle('on', q > .68 || RM);
                if (q > .12 && !heard.strips) { heard.strips = true; sfx('tape'); }
                else if (q < .02) heard.strips = false;
            }
        }

        if (printer && receipt) {
            var pr = printer.getBoundingClientRect();
            if (pr.top < vh && pr.bottom > 0) {
                var k2 = RM ? 1 : easeOut(clamp((vh * .92 - pr.top) / (vh * .75)));
                receipt.style.transform = 'translateY(' + (-(1 - k2) * 86).toFixed(2) + '%)';
                if (stamp) stamp.classList.toggle('on', k2 > .97);
                if (k2 > .06 && k2 < .9 && !heard.print) { heard.print = true; sfx('print'); }
                else if (k2 < .02) heard.print = false;
                if (k2 > .97 && !heard.stamp) { heard.stamp = true; setTimeout(function () { sfx('stamp'); }, 120); }
                else if (k2 < .9) heard.stamp = false;
            }
        }

        if (!RM) {
            var f = isMobile() ? .6 : 1;
            pars.forEach(function (o) {
                var b = o.el.parentElement.getBoundingClientRect();
                if (b.bottom < -200 || b.top > vh + 200) return;
                var c = b.top + b.height / 2 - vh / 2;
                o.el.style.translate = '0 ' + (-c * o.s * f).toFixed(1) + 'px';
            });
        }
        window.requestAnimationFrame(frame);
    }

    function init() {
        buildRansom(document);
        buildStrips();
        buildEdges();
        applyTorn(document);
        layoutStrips();
        buildHero();
        depthEls = Array.prototype.slice.call(document.querySelectorAll('.half [data-depth]'));
        watchSlaps(document);
        pars = Array.prototype.slice.call(document.querySelectorAll('[data-par]')).map(function (el) {
            return { el: el, s: +el.dataset.par };
        });

        var grid = document.querySelector('.video-grid');
        if (grid) {
            dressCards(grid);
            new MutationObserver(function () { dressCards(grid); }).observe(grid, { childList: true, subtree: true });
        }
        window.requestAnimationFrame(frame);
    }

    var rt;
    window.addEventListener('resize', function () {
        clearTimeout(rt);
        rt = setTimeout(function () {
            layoutStrips();
            buildHero();
            depthEls = Array.prototype.slice.call(document.querySelectorAll('.half [data-depth]'));
        }, 150);
    });

    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    ready.then(function () {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
        else init();
    });
})();
