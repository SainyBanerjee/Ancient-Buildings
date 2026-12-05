/**
 * Minimal Historical Monument Selector Landing Page (`ui/building_selector_landing.js`)
 *
 * Clean, quiet, museum-editorial entry stage over the live rotating 3D canvas:
 *   - Concise serif header & single-line prompt
 *   - Clean hairline-bordered input to reconstruct ANY historical building in 3D via server Gemini API
 *   - 5 curated monument cards with archival photography and unboxed 2-line metadata (zero pills/chips)
 *   - Session history row for newly explored custom buildings (hidden until used)
 */

const COPY = Object.freeze({
  en: {
    brand: 'Monument Archive',
    heading: 'Historical Monuments',
    subtitle: 'Choose a landmark or enter any historical building to explore in 3D.',
    inputPlaceholder: 'Enter any historical building — Hagia Sophia, Pantheon, Sagrada Família…',
    submitLabel: 'Explore',
    loadingLabel: 'Reconstructing…',
    recentHeading: 'Recently Explored',
    langAria: 'Switch language (English / Français)',
    emptyError: 'Enter a historical building name to begin.',
    genericError: 'Unable to reconstruct this building. Try another landmark name.',
  },
  fr: {
    brand: 'Archives Monumentales',
    heading: 'Monuments Historiques',
    subtitle: 'Choisissez un monument ou saisissez un édifice historique à explorer en 3D.',
    inputPlaceholder: 'Saisissez un édifice — Sainte-Sophie, Panthéon, Sagrada Família…',
    submitLabel: 'Explorer',
    loadingLabel: 'Reconstruction…',
    recentHeading: 'Explorés récemment',
    langAria: 'Changer la langue (English / Français)',
    emptyError: 'Veuillez saisir le nom d’un monument historique.',
    genericError: 'Impossible de reconstruire cet édifice. Essayez un autre monument.',
  },
});

function createFallbackSvgDataUri(name) {
  const safe = String(name || 'Monument').replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#1c1c1c"/><g stroke="#595959" stroke-width="1.2" fill="none"><line x1="56" y1="228" x2="344" y2="228"/><rect x="112" y="110" width="176" height="118"/><polygon points="104,110 200,58 296,110"/><line x1="148" y1="110" x2="148" y2="228"/><line x1="184" y1="110" x2="184" y2="228"/><line x1="216" y1="110" x2="216" y2="228"/><line x1="252" y1="110" x2="252" y2="228"/></g><text x="200" y="262" text-anchor="middle" fill="#a3a3a3" font-family="Georgia,serif" font-size="13">${safe}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export class BuildingSelectorLanding {
  constructor({
    parent = null,
    buildings = [],
    lang = 'en',
    active = true,
    onSelectBuilding = null,
    onRequestCustomBuilding = null,
    onLanguageChange = null,
  } = {}) {
    this._buildings = Array.isArray(buildings) ? buildings : [];
    this._recentCustom = [];
    this._lang = lang === 'fr' ? 'fr' : 'en';
    this._active = Boolean(active);
    this._loading = false;
    this._errorMessage = '';

    this.onSelectBuilding = typeof onSelectBuilding === 'function' ? onSelectBuilding : null;
    this.onRequestCustomBuilding =
      typeof onRequestCustomBuilding === 'function' ? onRequestCustomBuilding : null;
    this.onLanguageChange = typeof onLanguageChange === 'function' ? onLanguageChange : null;

    this.el = null;
    this._dom = {};
    this._mount(parent);
    this.setActive(this._active);
  }

  _mount(parent) {
    const host =
      (parent instanceof HTMLElement && parent) ||
      document.getElementById('museum-ui-root') ||
      document.body;

    const root = document.createElement('section');
    root.id = 'building-landing-page';
    root.className = 'monument-landing';
    root.setAttribute('aria-label', COPY[this._lang].heading);

    // Top bar
    const topBar = document.createElement('header');
    topBar.className = 'monument-landing-topbar';

    const brand = document.createElement('span');
    brand.className = 'monument-landing-brand';

    const langBtn = document.createElement('button');
    langBtn.type = 'button';
    langBtn.className = 'monument-landing-lang-btn';
    langBtn.innerHTML = `<span class="museum-lang-opt" data-lang-opt="en">EN</span><span class="museum-lang-sep" aria-hidden="true">·</span><span class="museum-lang-opt" data-lang-opt="fr">FR</span>`;
    langBtn.addEventListener('click', () => {
      const next = this._lang === 'en' ? 'fr' : 'en';
      this.setLanguage(next);
      this.onLanguageChange?.(next);
    });

    topBar.append(brand, langBtn);

    // Main centered container
    const inner = document.createElement('div');
    inner.className = 'monument-landing-inner';

    const heroHeader = document.createElement('div');
    heroHeader.className = 'monument-landing-header';

    const h1 = document.createElement('h1');
    h1.className = 'monument-landing-title';

    const sub = document.createElement('p');
    sub.className = 'monument-landing-subtitle';

    heroHeader.append(h1, sub);

    // Custom historical building form
    const form = document.createElement('form');
    form.className = 'monument-search-form';
    form.setAttribute('novalidate', '');

    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'monument-custom-input';
    input.className = 'monument-search-input';
    input.autocomplete = 'off';
    input.maxLength = 120;

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.id = 'monument-custom-submit';
    submitBtn.className = 'monument-search-submit';

    form.append(input, submitBtn);

    const statusEl = document.createElement('div');
    statusEl.className = 'monument-search-status';
    statusEl.setAttribute('role', 'status');
    statusEl.setAttribute('aria-live', 'polite');
    statusEl.hidden = true;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (this._loading) return;
      const query = input.value.trim();
      const t = COPY[this._lang];
      if (query.length < 2) {
        this._setError(t.emptyError);
        input.focus();
        return;
      }

      // If user typed one of the 5 curated monuments directly, launch immediately without API latency
      const norm = query.toLowerCase();
      const directMatch = this._buildings.find((b) => {
        const en = (b.name?.en || '').toLowerCase();
        const fr = (b.name?.fr || '').toLowerCase();
        return en === norm || fr === norm || en.replace(/^the\s+/, '') === norm.replace(/^the\s+/, '');
      });
      if (directMatch) {
        this._setError('');
        input.value = '';
        this.onSelectBuilding?.(directMatch);
        return;
      }

      if (!this.onRequestCustomBuilding) return;
      this._setError('');
      this._setLoading(true);
      try {
        const spec = await this.onRequestCustomBuilding(query, this._lang);
        if (spec) {
          this.addRecentBuilding(spec);
          input.value = '';
          this.onSelectBuilding?.(spec);
        }
      } catch (err) {
        const msg = err?.message ? String(err.message) : t.genericError;
        this._setError(msg);
      } finally {
        this._setLoading(false);
      }
    });

    // Curated 5-monument grid
    const grid = document.createElement('div');
    grid.className = 'monument-card-grid';

    // Optional recently explored custom buildings row
    const recentWrap = document.createElement('div');
    recentWrap.className = 'monument-recent-section';
    recentWrap.hidden = true;

    const recentTitle = document.createElement('div');
    recentTitle.className = 'monument-recent-heading';

    const recentList = document.createElement('div');
    recentList.className = 'monument-recent-list';

    recentWrap.append(recentTitle, recentList);

    inner.append(heroHeader, form, statusEl, grid, recentWrap);
    root.append(topBar, inner);
    host.appendChild(root);

    this.el = root;
    this._dom = {
      brand,
      langBtn,
      enSpan: langBtn.querySelector('[data-lang-opt="en"]'),
      frSpan: langBtn.querySelector('[data-lang-opt="fr"]'),
      h1,
      sub,
      input,
      submitBtn,
      statusEl,
      grid,
      recentWrap,
      recentTitle,
      recentList,
    };

    this._renderStrings();
    this._renderCards();
  }

  _setLoading(isLoading) {
    this._loading = Boolean(isLoading);
    const t = COPY[this._lang];
    this._dom.input.disabled = this._loading;
    this._dom.submitBtn.disabled = this._loading;
    this._dom.submitBtn.textContent = this._loading ? t.loadingLabel : t.submitLabel;
    this.el?.classList.toggle('is-loading', this._loading);
  }

  _setError(msg) {
    this._errorMessage = msg || '';
    this._dom.statusEl.textContent = this._errorMessage;
    this._dom.statusEl.hidden = !this._errorMessage;
  }

  _renderStrings() {
    const t = COPY[this._lang];
    this.el.setAttribute('aria-label', t.heading);
    this._dom.brand.textContent = t.brand;
    this._dom.langBtn.setAttribute('aria-label', t.langAria);
    this._dom.enSpan.classList.toggle('is-active', this._lang === 'en');
    this._dom.frSpan.classList.toggle('is-active', this._lang === 'fr');
    this._dom.h1.textContent = t.heading;
    this._dom.sub.textContent = t.subtitle;
    this._dom.input.placeholder = t.inputPlaceholder;
    this._dom.input.setAttribute('aria-label', t.inputPlaceholder);
    this._dom.submitBtn.textContent = this._loading ? t.loadingLabel : t.submitLabel;
    this._dom.recentTitle.textContent = t.recentHeading;
  }

  _renderCards() {
    const lang = this._lang;
    this._dom.grid.replaceChildren();

    for (const b of this._buildings) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'monument-card';
      card.dataset.buildingId = b.id;

      const media = document.createElement('div');
      media.className = 'monument-card-media';

      const img = document.createElement('img');
      img.className = 'monument-card-img';
      img.src = b.thumbnailUrl || createFallbackSvgDataUri(b.name?.[lang] || b.name?.en);
      img.alt = b.name?.[lang] || b.name?.en || '';
      img.loading = 'eager';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => {
        if (b.fallbackThumbUrl && img.dataset.triedFallback !== '1') {
          img.dataset.triedFallback = '1';
          img.src = b.fallbackThumbUrl;
        } else {
          img.src = createFallbackSvgDataUri(b.name?.[lang] || b.name?.en);
        }
      });

      media.appendChild(img);

      const meta = document.createElement('div');
      meta.className = 'monument-card-meta';

      const title = document.createElement('span');
      title.className = 'monument-card-name';
      title.textContent = b.name?.[lang] || b.name?.en || '';

      const sub = document.createElement('span');
      sub.className = 'monument-card-sub';
      const city = b.city?.[lang] || b.city?.en || '';
      const year = b.completionYear || b.yearRange || '';
      const height = b.heightMeters ? `${Math.round(b.heightMeters)} m` : '';
      sub.textContent = [city, year, height].filter(Boolean).join(' · ');

      meta.append(title, sub);
      card.append(media, meta);

      card.addEventListener('click', () => {
        if (this._loading) return;
        this.onSelectBuilding?.(b);
      });

      this._dom.grid.appendChild(card);
    }

    this._renderRecent();
  }

  _renderRecent() {
    if (!this._recentCustom.length) {
      this._dom.recentWrap.hidden = true;
      return;
    }
    const lang = this._lang;
    this._dom.recentWrap.hidden = false;
    this._dom.recentList.replaceChildren();

    for (const spec of this._recentCustom) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'monument-recent-btn';
      const name = spec.name?.[lang] || spec.name?.en || '';
      const city = spec.city?.[lang] || spec.city?.en || '';
      const year = spec.completionYear || spec.yearRange || '';
      btn.innerHTML = `<span class="monument-recent-name"></span><span class="monument-recent-meta"></span>`;
      btn.querySelector('.monument-recent-name').textContent = name;
      btn.querySelector('.monument-recent-meta').textContent = [city, year].filter(Boolean).join(' · ');
      btn.addEventListener('click', () => {
        if (this._loading) return;
        this.onSelectBuilding?.(spec);
      });
      this._dom.recentList.appendChild(btn);
    }
  }

  addRecentBuilding(spec) {
    if (!spec?.id) return;
    this._recentCustom = [
      spec,
      ...this._recentCustom.filter((item) => item.id !== spec.id),
    ].slice(0, 6);
    this._renderRecent();
  }

  setLanguage(lang) {
    const next = lang === 'fr' ? 'fr' : 'en';
    if (this._lang === next) return this._lang;
    this._lang = next;
    this._renderStrings();
    this._renderCards();
    return this._lang;
  }

  setActive(active) {
    this._active = Boolean(active);
    if (this.el) {
      this.el.hidden = !this._active;
      this.el.setAttribute('aria-hidden', this._active ? 'false' : 'true');
    }
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('landing-intro-active', this._active);
    }
    return this._active;
  }

  isActive() {
    return this._active;
  }

  dispose() {
    if (this.el && this.el.parentNode) {
      this.el.parentNode.removeChild(this.el);
    }
    this.el = null;
  }
}

export function createBuildingSelectorLanding(options = {}) {
  return new BuildingSelectorLanding(options);
}
