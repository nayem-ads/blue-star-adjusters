// Site motion: scroll reveals, staggered per batch, figure count-up, header shadow, hover zoom on card photos.
// Active only when <html> has .mo (set in <head> by Base.astro when the visitor allows motion).
// Hidden states live in global.css ("Motion"), so nothing flashes before this script runs.
declare global { interface Window { __moReady?: boolean } }

const root = document.documentElement;
window.__moReady = true;

if (root.classList.contains('mo')) {
  // Must match the selectors in global.css.
  // Accordions (details) and swipeable rows reveal as one unit; what is inside them is never hidden.
  const T = 'h1,h2,h3,h4,p,li,blockquote,figcaption,form,table,dl,details,.bs-btn,.overflow-x-auto,.ct-scroller,.hb-photorow,img';
  const SKIP = `${T},.bs-callbar,[data-menu],.bs-header,video`;
  const LINE = '[aria-hidden="true"]:is(.h-px,.h-\\[2px\\])';
  const CROP = '[aria-hidden="true"].pointer-events-none:has(> span.bg-royal)';
  const main = document.querySelector('main');

  const targets: Element[] = main
    ? [...main.querySelectorAll(`${T},${LINE},${CROP}`)].filter((el) => !el.parentElement?.closest(SKIP))
    : [];

  const DUR = 1300; // longest reveal (image wipe) in ms; after it the element gets .mo-done and its own transitions back
  const reveal = (els: Element[]) => {
    els.forEach((el, i) => {
      const delay = Math.min(i * 80, 480) + (el.matches(CROP) ? 250 : 0);
      (el as HTMLElement).style.setProperty('--mo-d', `${delay}ms`);
      el.classList.add('mo-in');
      setTimeout(() => el.classList.add('mo-done'), delay + DUR);
      countUp(el, delay);
    });
  };

  const io = new IntersectionObserver((entries) => {
    const hits = entries.filter((e) => e.isIntersecting).map((e) => e.target);
    hits.forEach((el) => io.unobserve(el));
    if (hits.length) reveal(hits);
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });

  // Whatever is on screen at load animates in as one choreographed batch, the rest on scroll.
  const vh = innerHeight;
  const first: Element[] = [];
  for (const el of targets) {
    const r = el.getBoundingClientRect();
    if (r.width && r.top < vh * 0.92 && r.bottom > 0) first.push(el); else io.observe(el);
  }
  requestAnimationFrame(() => reveal(first));

  // Count-up for result figures: "$276,000", "$1.1 million", "+ $5.2M".
  function countUp(el: Element, delay: number) {
    const figs = [el, ...el.querySelectorAll('*')].filter((n) => n.matches('.t-figure,.t-figure-xl,.tm-figure') && n.children.length === 0) as HTMLElement[];
    for (const f of figs) {
      const text = f.textContent || '';
      const m = text.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/s);
      if (!m) continue;
      const [, pre, num, post] = m;
      const decimals = (num.split('.')[1] || '').length;
      const target = parseFloat(num.replace(/,/g, ''));
      const grouped = num.includes(',');
      const fmt = (v: number) => grouped ? v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : v.toFixed(decimals);
      const inline = getComputedStyle(f).display === 'inline';
      if (!inline) f.style.minWidth = `${f.getBoundingClientRect().width}px`;
      f.style.fontVariantNumeric = 'tabular-nums';
      f.setAttribute('aria-label', text);
      const start = performance.now() + delay, len = 1400;
      const step = (now: number) => {
        const t = Math.min(Math.max((now - start) / len, 0), 1);
        const e = 1 - Math.pow(2, -10 * t);
        f.textContent = pre + fmt(t === 1 ? target : target * e) + post;
        if (t < 1) requestAnimationFrame(step);
        else { f.textContent = text; f.style.minWidth = ''; f.style.fontVariantNumeric = ''; f.removeAttribute('aria-label'); }
      };
      f.textContent = pre + fmt(0) + post;
      requestAnimationFrame(step);
    }
  }

  // Card photos inside links zoom slightly on hover, only where a parent already clips them.
  document.querySelectorAll('main a img').forEach((img) => {
    const a = img.closest('a')!;
    for (let p = img.parentElement; p && p !== a.parentElement; p = p.parentElement) {
      if (getComputedStyle(p).overflow === 'hidden') { img.classList.add('mo-zoom'); break; }
    }
  });
}

// Header picks up a soft shadow once the page scrolls.
const header = document.querySelector('.bs-header');
if (header) {
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

export {};
