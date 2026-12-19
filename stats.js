// Visits and what visitors do, counted on GoatCounter (https://javier-games.goatcounter.com): no cookies, nothing
// personal. One site for both javier.games and m.javier.games: the phone site's paths start with /m.
//
//   stats('room/monitor')                  an event, counted once per page load unless `again` is set
//   stats('video/reel', 'Demo reel', true) with a title, counted every time
//
// Counts are sent only from javier.games and m.javier.games. To keep your own visits out, open the site once with
// ?nostats: that browser stays out from then on (?nostats=0 lets it back in). Elsewhere (local builds) they are only
// written to the console with ?log. Inside the monitor's page (an iframe on the same site) this hands its counts
// to the room around it, so they are sent once and from one place.
// Links to other sites and mail are counted by themselves: out/<host><path>, out/mail.
(function () {
    try { if (window.parent !== window && window.parent.stats) { window.stats = window.parent.stats; window.stats.watch(document); return; } } catch (e) {}

    var q = location.search, phone = /^m\./.test(location.hostname);
    try {
        var off = q.match(/[?&]nostats(?:=([01]))?/);
        if (off) { if (off[1] === '0') localStorage.removeItem('nostats'); else localStorage.setItem('nostats', '1'); }
        var mine = localStorage.getItem('nostats') === '1';
    } catch (e) {}
    var live = /^(m\.)?javier\.games$/.test(location.hostname) && !mine;
    var log = /[?&]log\b/.test(q);
    var queue = [], seen = {};

    function send(c) {
        if (log) console.log('[stats]', c.event ? 'event' : 'view', c.path, c.title || '', c.referrer ? 'from ' + c.referrer : '');
        if (!live) return;
        var gc = window.goatcounter;
        if (gc && gc.count) gc.count(c); else queue.push(c);
    }

    window.stats = function (name, title, again) {
        name = name.replace(/\s+/g, '-');
        if (!again && seen[name]) return;
        seen[name] = 1;
        send({ path: (phone ? 'm/' : '') + name, title: title || name, event: true });
    };

    // the visit itself: sent by hand, so the phone site's paths get their /m (and the room's ?room etc. are dropped).
    // Where it came from is the browser's referrer, or ?from= when javier.games sent a phone here (index.html), which is
    // then taken off the address. A link's ?ref= or ?utm_source= is read by GoatCounter itself (a campaign).
    var visit = { path: (phone ? '/m' : '') + location.pathname };
    try {
        var params = new URLSearchParams(q), from = params.get('from');
        if (from) {
            visit.referrer = from;
            params.delete('from');
            history.replaceState(history.state, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash);
        }
    } catch (e) {}
    send(visit);

    if (live) {
        window.goatcounter = { no_onload: true };
        var s = document.createElement('script');
        s.async = true; s.src = 'https://gc.zgo.at/count.js';
        s.dataset.goatcounter = 'https://javier-games.goatcounter.com/count';
        s.onload = function () { var c; while ((c = queue.shift())) window.goatcounter.count(c); };
        document.head.appendChild(s);
    }

    // links that leave the site (in the monitor's page too: same origin, so its clicks are caught here as well)
    function outbound(e) {
        var a = e.target && e.target.closest && e.target.closest('a[href]');
        if (!a) return;
        if (/^mailto:/i.test(a.href)) { window.stats('out/mail', 'Mail', true); return; }
        var u; try { u = new URL(a.href); } catch (err) { return; }
        if (u.hostname === location.hostname || !/^https?:$/.test(u.protocol)) return;
        var host = u.hostname.replace(/^www\./, ''), keep = /youtu/.test(host) ? u.search.replace(/&.*/, '') : '';
        window.stats('out/' + host + u.pathname.replace(/\/$/, '') + keep, a.href, true);
    }
    window.stats.watch = function (doc) { doc.addEventListener('click', outbound, true); };
    window.stats.watch(document);
})();
