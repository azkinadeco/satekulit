// DOM UI: dialog, choices, cards, phone, HUD bits.
const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise(r => setTimeout(r, ms));

export class UI {
  constructor() {
    this.dlg = $('dlg'); this.dName = $('dlg-name'); this.dText = $('dlg-text');
    this._tap = null; this._typing = null;
    // tapping anywhere on the dialog layer advances
    const adv = (e) => { e.preventDefault(); this.advance(); };
    this.dlg.addEventListener('pointerdown', adv);
    $('card').addEventListener('pointerdown', adv);
    addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'Enter') { if (!this.dlg.classList.contains('off') || !$('card').classList.contains('off')) { e.preventDefault(); this.advance(); } } });
    this.toastT = 0; this.capQ = []; this.capBusy = false;
  }
  advance() {
    if (this._typing) { this._typing(); return; }
    if (this._tap) { const f = this._tap; this._tap = null; f(); }
  }
  get busy() { return !this.dlg.classList.contains('off') || !$('choices').classList.contains('off') || !$('card').classList.contains('off') || !$('phone').classList.contains('off'); }

  async type(el, text, speed = 28) {
    el.textContent = '';
    let done = false;
    await new Promise(res => {
      let i = 0;
      this._typing = () => { done = true; };
      const step = () => {
        if (done || i >= text.length) { el.textContent = text; this._typing = null; res(); return; }
        i += 1; el.textContent = text.slice(0, i); setTimeout(step, speed);
      };
      step();
    });
  }
  waitTap() { return new Promise(r => (this._tap = r)); }

  async line(name, text, style) {
    this.dlg.className = style || ''; document.body.classList.add('talking');
    this.dName.textContent = name;
    await this.type(this.dText, text, style === 'narr' ? 40 : 26);
    await this.waitTap();
  }
  hideDlg() { this.dlg.classList.add('off'); document.body.classList.remove('talking'); }

  choice(opts) {
    const el = $('choices');
    el.innerHTML = '';
    el.classList.remove('off');
    return new Promise(res => {
      opts.forEach((o, i) => {
        const b = document.createElement('button'); b.textContent = o;
        b.addEventListener('click', (e) => { e.stopPropagation(); el.classList.add('off'); res(i); });
        el.appendChild(b);
      });
      el.querySelector('button')?.focus({ preventScroll: true });
    });
  }

  async card(html, hold = 0) {
    const c = $('card'), t = $('card-text');
    c.classList.remove('off'); t.innerHTML = html; t.classList.remove('fadein'); void t.offsetWidth; t.classList.add('fadein');
    if (hold) await wait(hold); else { await wait(600); await this.waitTap(); }
  }
  hideCard() { $('card').classList.add('off'); }

  // replies: optional reply buttons; follow(i) returns extra messages shown after the reply
  async phone(msgs, time, replies, follow) {
    const p = $('phone'), box = $('ph-msgs'), close = $('ph-close');
    p.classList.remove('off'); box.innerHTML = ''; $('ph-time').textContent = time || '04:12';
    const add = async (list) => {
      for (const [from, text] of list) {
        await wait(900);
        const d = document.createElement('div');
        d.className = 'msg' + (from === 'Prabo' ? ' me' : '') + (from.startsWith('+62') ? ' creep' : '');
        const s = document.createElement('small'); s.textContent = from; d.appendChild(s);
        if (text && text.img) { const im = document.createElement('img'); im.src = text.img; im.className = 'ph-img'; d.appendChild(im); }
        else d.appendChild(document.createTextNode(text));
        box.appendChild(d); box.scrollTop = box.scrollHeight;
      }
    };
    await add(msgs);
    let pick = -1;
    if (replies && replies.length) {
      close.style.visibility = 'hidden';
      const wrap = document.createElement('div'); wrap.className = 'ph-replies';
      pick = await new Promise(res => replies.forEach((r, i) => {
        const b = document.createElement('button'); b.textContent = r;
        b.addEventListener('click', (e) => { e.stopPropagation(); res(i); });
        wrap.appendChild(b);
      }) || (box.appendChild(wrap), box.scrollTop = box.scrollHeight));
      wrap.remove();
      await add([['Prabo', replies[pick]], ...((follow && follow(pick)) || [])]);
      close.style.visibility = '';
    }
    await new Promise(r => close.onclick = (e) => { e.stopPropagation(); r(); });
    p.classList.add('off');
    return pick;
  }

  // ---------- HUD ----------
  show(on) { $('hud').classList.toggle('off', !on); }
  night(n) { $('h-night').textContent = 'Malam ' + n; }
  clock(s) { $('h-clock').textContent = s; }
  money(v) { $('h-money').textContent = 'Rp ' + v.toLocaleString('id-ID'); }
  objective(t) { $('objective').textContent = t || ''; }
  hand(t) { $('handbox').textContent = t ? '✋ ' + t : ''; }
  prompt(t) {
    $('prompt').textContent = t || '';
    $('crosshair').classList.toggle('hot', !!t);
    const a = $('act'); a.classList.toggle('hot', !!t); a.textContent = t ? t.split(' ').slice(0, 2).join(' ') : 'Pakai';
  }
  heat(h, slots) {
    $('heat').querySelector('b').style.width = Math.round(h * 100) + '%';
    $('slots').textContent = slots.map(s => !s ? '·' : Math.max(s.a, s.b) > 1.3 ? '✕' : (s.a > 0.7 && s.b > 0.7) ? '●' : '◐').join(' ');
  }
  showHeat(on) { $('heat').classList.toggle('on', on); }
  tickets(list) {
    $('tickets').innerHTML = list.map(t => `<div class="tk"><b>${t.seat}</b> ${esc(t.name)}<br>${t.sauce === 'kacang' ? 'Bumbu kacang' : t.sauce === 'kecap' ? 'Kecap' : 'Tanpa bumbu'} • ${t.side ? cap(t.side) : '-'}</div>`).join('');
  }
  toast(t, ms = 2200) {
    const el = $('toast'); el.textContent = t; el.classList.add('on');
    clearTimeout(this.toastT); this.toastT = setTimeout(() => el.classList.remove('on'), ms);
  }
  // queued captions (radio / whispers) so they never overwrite each other
  caption(text, ms) {
    return new Promise(res => { this.capQ.push({ text, ms, res }); this._capNext(); });
  }
  async _capNext() {
    if (this.capBusy) return;
    const c = this.capQ.shift(); if (!c) return;
    this.capBusy = true; $('caption').textContent = c.text;
    await wait(c.ms); $('caption').textContent = ''; await wait(250);
    this.capBusy = false; c.res(); this._capNext();
  }
  fade(op, ms = 600) { const f = $('flash'); f.style.transition = `opacity ${ms}ms`; f.style.background = '#000'; f.style.opacity = op; return wait(ms); }
  flashRed() { const f = $('flash'); f.style.transition = 'none'; f.style.background = '#7a0000'; f.style.opacity = 0.7; requestAnimationFrame(() => { f.style.transition = 'opacity .9s'; f.style.opacity = 0; }); }
  itch(level) { $('itch').style.opacity = Math.min(1, level * 0.28); }
  ending(kicker, title, sub, stats) {
    $('end-kicker').textContent = kicker; $('end-title').textContent = title; $('end-sub').textContent = sub; $('end-stats').textContent = stats;
    $('ending').classList.add('on');
  }
}
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
