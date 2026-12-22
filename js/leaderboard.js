'use strict';
// Leaderboards, one per level: top 10 fastest times with 3-letter initials.
// Shared: the server keeps everyone's times (GET/POST /api/scores, see serve.js).
// Every time is also kept in this browser, so the board still works when the server can't be reached
// (for example when index.html is opened straight from disk). Times that could not be sent wait in a
// queue and are sent the next time the server answers.

(function () {
  const API = '/api/scores';
  const ONLINE = /^https?:$/.test(location.protocol);
  const PENDING_KEY = 'syf.pendingScores.v1';
  const REFRESH_MS = 15000;

  const newId = () => (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).slice(0, 20);

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }
  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* storage blocked */
    }
  }

  function tidy(list, max) {
    if (!Array.isArray(list)) return [];
    return list
      .filter((e) => e && typeof e.name === 'string' && typeof e.time === 'number' && isFinite(e.time))
      .sort((a, b) => a.time - b.time)
      .slice(0, max);
  }

  function makeBoard(level, key) {
    return {
      KEY: key,
      MAX: 10,
      level,
      lastId: null,
      _mem: null, // local copy when localStorage is blocked
      _server: null, // the shared list, once the server has answered
      _fetchedAt: 0,
      _busy: false,

      // this browser's own times
      local() {
        return tidy(readJson(this.KEY, null) || this._mem, this.MAX);
      },
      saveLocal(list) {
        this._mem = list;
        writeJson(this.KEY, list);
      },

      // Ask the server for the shared list now and then; the screens call load() every frame.
      refresh(force) {
        if (!ONLINE || this._busy) return;
        if (!force && Date.now() - this._fetchedAt < REFRESH_MS) return;
        this._busy = true;
        fetch(API + '/' + this.level, { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
          .then((list) => {
            if (Array.isArray(list)) this._server = list;
          })
          .catch(() => {})
          .finally(() => {
            this._busy = false;
            this._fetchedAt = Date.now();
          });
      },

      // The shared board when the server is reachable, otherwise this browser's own times.
      load() {
        this.refresh(false);
        return tidy(this._server || this.local(), this.MAX);
      },

      qualifies(time) {
        const list = this.load();
        return list.length < this.MAX || time < list[list.length - 1].time;
      },

      // Returns the 0-based rank of the new entry, or -1 if it did not make the board.
      add(name, time, char) {
        const entry = { name: name.slice(0, 3), time, char, id: newId(), date: Date.now() };
        this.lastId = entry.id;
        const mine = this.local();
        mine.push(entry);
        this.saveLocal(tidy(mine, this.MAX));
        // show it straight away; the server's answer replaces this list a moment later
        const shown = this.load().filter((e) => e.id !== entry.id);
        shown.push(entry);
        const out = tidy(shown, this.MAX);
        if (this._server) this._server = out;
        if (ONLINE) {
          const q = readJson(PENDING_KEY, []);
          q.push({ level: this.level, entry });
          writeJson(PENDING_KEY, q);
          SYF.sendPendingScores();
        }
        return out.indexOf(entry);
      },

      // Rank of the time just added, in the list as it stands now (other players' times may have arrived).
      lastRank() {
        return this.lastId ? this.load().findIndex((e) => e.id === this.lastId) : -1;
      },
    };
  }

  SYF.boards = {};
  for (let lv = 1; lv <= 5; lv++) SYF.boards[lv] = makeBoard(lv, 'syf.level' + lv + '.leaderboard.v1');
  SYF.boardFor = (level) => SYF.boards[level] || SYF.boards[1];

  // Send queued times one at a time, oldest first. Stops at the first network failure and tries again later.
  let sending = false;
  SYF.sendPendingScores = function () {
    if (!ONLINE || sending) return;
    const q = readJson(PENDING_KEY, []);
    if (!q.length) return;
    sending = true;
    const { level, entry } = q[0];
    fetch(API + '/' + level, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: entry.name, time: entry.time, char: entry.char, id: entry.id }),
    })
      .then((r) => {
        if (r.status === 429 || r.status >= 500) throw new Error('HTTP ' + r.status); // try again later
        return r.ok ? r.json() : null; // any other refusal: drop it, it will never be accepted
      })
      .then((res) => {
        const board = SYF.boards[level];
        if (res && Array.isArray(res.list) && board) {
          board._server = res.list;
          board._fetchedAt = Date.now();
        }
        writeJson(PENDING_KEY, readJson(PENDING_KEY, []).filter((p) => !(p.entry && p.entry.id === entry.id)));
        sending = false;
        SYF.sendPendingScores();
      })
      .catch(() => {
        sending = false;
      });
  };

  if (ONLINE) {
    // Once per browser: share the times saved here before the boards went online.
    if (!readJson('syf.scoresShared.v1', false)) {
      const q = readJson(PENDING_KEY, []);
      for (let lv = 1; lv <= 5; lv++) {
        const b = SYF.boards[lv];
        const mine = b.local().map((e) => (e.id ? e : Object.assign({}, e, { id: newId() })));
        b.saveLocal(mine);
        for (const e of mine) if (!q.some((p) => p.entry.id === e.id)) q.push({ level: lv, entry: e });
      }
      writeJson(PENDING_KEY, q);
      writeJson('syf.scoresShared.v1', true);
    }
    SYF.sendPendingScores();
    setInterval(SYF.sendPendingScores, 30000);
    for (let lv = 1; lv <= 5; lv++) SYF.boards[lv].refresh(true);
  }
})();

SYF.saveFlag = (key, value) => {
  try {
    localStorage.setItem('syf.' + key, JSON.stringify(value));
  } catch (e) {
    /* ignore */
  }
};
SYF.loadFlag = (key) => {
  try {
    const raw = localStorage.getItem('syf.' + key);
    return raw == null ? null : JSON.parse(raw);
  } catch (e) {
    return null;
  }
};
