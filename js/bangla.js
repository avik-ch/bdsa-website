/*
  <bn-w bn="পরিবার">family.</bn-w>
  An English word that turns into its Bangla when you point at it, tab to it or
  tap it. The English keeps its space, so nothing around it moves. The Bangla
  takes its color from --bn-ink. Put a full stop or comma inside, so it stays next
  to the word in both. Without this file it is just the English word.
*/
(function () {
  'use strict';
  if (!window.customElements || customElements.get('bn-w')) return;
  var touch = false;
  addEventListener('pointerdown', function (e) { touch = e.pointerType !== 'mouse'; }, true);

  class Word extends HTMLElement {
    constructor() {
      super();
      var me = this;
      this.attachShadow({ mode: 'open' }).innerHTML = '<style>' +
        ':host { position: relative; white-space: nowrap; cursor: default; pointer-events: none; -webkit-tap-highlight-color: transparent; }' +
        '.en, .end { transition: opacity var(--bn-t, .2s); } .en { text-decoration: underline dashed .045em; text-underline-offset: .13em; }' +
        '.bn { position: absolute; left: 0; bottom: 0; line-height: normal; letter-spacing: 0; color: var(--bn-ink, currentColor); visibility: hidden; opacity: 0; pointer-events: none;' +
        '  transform: scale(var(--k, 1)); transform-origin: 0 70%; clip-path: inset(-30% 100% -30% -5%); transition: clip-path calc(var(--bn-t, .2s) * 2) cubic-bezier(.3, .7, .3, 1), opacity var(--bn-t, .2s), visibility 0s var(--bn-t, .2s); }' +
        ':host([aria-pressed=true]) :is(.en, .end) { opacity: 0; }' +
        ':host([aria-pressed=true]) .bn { visibility: visible; opacity: 1; clip-path: inset(-30% -5%); transition-delay: 0s; }' +
        '.hit { position: absolute; inset: clamp(0px, (1em - 1.4rem) * 2, .385em) 0; pointer-events: auto; }' + // big words sit on tight lines: do not reach into the next one
        '@media (prefers-reduced-motion: reduce) { .en, .end, .bn { transition: none; } }' +
        '</style><span class="en"></span><span class="end"></span><span class="bn" lang="bn"></span><span class="hit"></span>';
      this.en = this.shadowRoot.querySelector('.en'); this.end = this.shadowRoot.querySelector('.end'); this.bn = this.shadowRoot.querySelector('.bn');
      this.away = function (e) { if (!me.contains(e.target)) me.show(false); };
      this.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') me.show(true); });
      this.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !me.matches(':focus-visible')) me.show(false); });
      this.addEventListener('focus', function () { if (me.matches(':focus-visible')) me.show(true); });
      this.addEventListener('blur', function () { me.show(false); });
      this.addEventListener('click', function (e) { if (touch || !e.detail) me.show(!me.on); }); // no detail: a screen reader pressed it
      this.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); me.show(!me.on); } });
    }
    connectedCallback() {
      var t = /^(.*?)([.,?!]*)$/.exec(this.textContent.trim());
      this.en.textContent = t[1]; this.end.textContent = t[2]; this.bn.textContent = this.getAttribute('bn') + t[2];
      this.setAttribute('role', 'button'); this.setAttribute('aria-description', 'Shows this word in Bangla');
      if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
      this.show(false);
    }
    disconnectedCallback() { document.removeEventListener('pointerdown', this.away); }
    show(v) {
      if (v) this.style.setProperty('--k', Math.min(.94, (this.en.offsetWidth + this.end.offsetWidth) / Math.max(1, this.bn.offsetWidth)).toFixed(3));
      this.on = v; this.setAttribute('aria-pressed', v);
      document[v ? 'addEventListener' : 'removeEventListener']('pointerdown', this.away);
    }
  }
  customElements.define('bn-w', Word);
})();
