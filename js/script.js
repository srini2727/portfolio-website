(function () {
    var root = document.documentElement;
    var still = matchMedia('(prefers-reduced-motion: reduce)');
    var $ = function (s) { return document.querySelector(s); };

    // Theme: follows the system until the visitor picks one
    var btn = $('.theme-toggle');
    function dark() { return root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }
    function label() { btn.setAttribute('aria-label', 'Switch to ' + (dark() ? 'light' : 'dark') + ' theme'); }
    btn.addEventListener('click', function () {
        root.dataset.theme = dark() ? 'light' : 'dark';
        try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
        label();
    });
    label();

    // Statement: words fill in as you scroll
    var say = $('.say-text');
    var words = say.textContent.trim().split(/\s+/).map(function (w) {
        var s = document.createElement('span'); s.textContent = w; return s;
    });
    say.textContent = '';
    words.forEach(function (w, i) { if (i) say.append(' '); say.append(w); });

    // Services: one line through every stop, ending in a check mark
    var route = $('.route'), rail = $('.rail'), ink = $('.ink');
    var stops = [].slice.call(document.querySelectorAll('.stop'));
    var length = 0, marks = [], table = [];
    function build() {
        var box = route.getBoundingClientRect();
        var pts = stops.map(function (s) {
            var r = s.querySelector('.stop-icon').getBoundingClientRect();
            return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
        });
        var d = 'M' + pts[0].x + ' ' + pts[0].y, narrow = innerWidth < 800;
        marks = [0];
        for (var i = 1; i < pts.length; i++) {
            var a = pts[i - 1], b = pts[i], dy = b.y - a.y;
            if (narrow) {
                // Icons share a column, so swing out through the gap between stops
                var m = (a.y + b.y) / 2, out = a.x + box.width * .5;
                d += ' C' + a.x + ' ' + (m - 10) + ' ' + out + ' ' + (m - 45) + ' ' + out + ' ' + m +
                     ' C' + out + ' ' + (m + 45) + ' ' + b.x + ' ' + (m + 10) + ' ' + b.x + ' ' + b.y;
            } else {
                d += ' C' + a.x + ' ' + (a.y + dy * .72) + ' ' + b.x + ' ' + (b.y - dy * .72) + ' ' + b.x + ' ' + b.y;
            }
            rail.setAttribute('d', d);
            marks.push(rail.getTotalLength());
        }
        var p = pts[pts.length - 1], H = box.height, w = Math.min(box.width * .62, 460), cx = box.width / 2;
        var t = { x: cx - w * .45, y: H - w * .3 };
        d += ' C' + p.x + ' ' + (p.y + (t.y - p.y) * .8) + ' ' + (t.x - w * .25) + ' ' + (t.y - w * .28) + ' ' + t.x + ' ' + t.y +
             ' L' + (cx - w * .12) + ' ' + H + ' L' + (cx + w * .5) + ' ' + (H - w * .55);
        rail.setAttribute('d', d);
        ink.setAttribute('d', d);
        length = rail.getTotalLength();
        ink.style.strokeDasharray = length;
        table = [];
        for (var k = 0, low = 0; k <= 200; k++) {
            low = Math.max(low, rail.getPointAtLength(length * k / 200).y);
            table.push(low);
        }
    }

    var track = $('.band-track'), queued = false;
    function frame() {
        queued = false;
        var vh = innerHeight, quiet = still.matches;
        if (!quiet) track.style.transform = 'translateX(' + (-120 - Math.min(scrollY, 2000) * .45) + 'px)';

        var r = say.getBoundingClientRect();
        var f = quiet ? 1 : (vh * .85 - r.top) / (r.height + vh * .35);
        words.forEach(function (w, i) { w.classList.toggle('on', f > i / words.length); });

        var y = vh * .62 - route.getBoundingClientRect().top, k = 0;
        while (k < 200 && table[k] < y) k++;
        // The tick turns upward, so finish it once the line reaches its lowest point
        var at = quiet || y > table[200] - 20 ? length : y < 0 ? 0 : length * k / 200;
        ink.style.strokeDashoffset = length - at;
        stops.forEach(function (s, i) { s.classList.toggle('done', at > 0 && at >= marks[i] - 4); });
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
    function rebuild() { build(); queue(); }

    addEventListener('scroll', queue, { passive: true });
    new ResizeObserver(rebuild).observe(route);
    if (document.fonts) document.fonts.ready.then(rebuild);
    rebuild();
})();
