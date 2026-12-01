import '@fontsource/oswald/latin-600.css';
import '@fontsource/oswald/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import { cinemaMetrics, suiteDetails } from './interiors.js';
import { categoryNames, makeSeats, seatColor, sectionCategories, venues } from './venues.js';
import { createPlan, drawThumbnail } from './plan.js';
import './style.css';

const app = document.querySelector('#app');
const site = 'https://www.bandwagon.asia/';
const appBase = import.meta.env.BASE_URL;
const heroImage = appBase + 'images/arena-live.jpg';
const routePath = location.pathname.replace(/\/?$/, '/');
const directVenue = venues.find(venue => routePath === appBase + venue.path + '/');
const homeHref = (hash = '#') => (directVenue ? appBase : '') + hash;

const wave = '<span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';
const scan = '<span class="scan" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';

function brand() {
  return `<a class="brand" href="${homeHref()}" aria-label="Bandwagon Seat View home">
    <span class="brand-name">${wave}bandwagon<span>.</span></span>
    <span class="brand-product">Seat View</span>
  </a>`;
}

function header(active) {
  return `<header class="header">
    <div class="frame header-inner">
      ${brand()}
      <nav aria-label="Main navigation">
        <a href="${homeHref('#viewers')}" ${active ? 'aria-current="true"' : ''}>Venues</a>
        <a href="${homeHref('#how-it-works')}">How it works</a>
      </nav>
      <a class="site-link" href="${site}" target="_blank" rel="noopener">Bandwagon Asia</a>
    </div>
  </header>`;
}

function footer() {
  return `<footer class="footer"><div class="frame footer-inner">
    ${brand()}
    <p>Illustrative layouts for preview only. No ticket sales.</p>
    <a href="${site}" target="_blank" rel="noopener">Visit Bandwagon Asia</a>
  </div></footer>`;
}

function venueHref(venue) {
  return appBase + venue.path + '/';
}

function venueCard(venue) {
  return `<a class="venue-card" href="${venueHref(venue)}" data-venue="${venue.id}">
    <div class="card-art">
      <canvas aria-hidden="true"></canvas>
      <span class="card-type">${venue.type}</span>
      <span class="card-icon">${scan}</span>
    </div>
    <div class="card-copy">
      <p class="card-place">${venue.place}</p>
      <h3>${venue.name}</h3>
      <p class="card-description">${venue.description}</p>
      <span class="card-action">Explore in 3D</span>
    </div>
  </a>`;
}

function landing() {
  const featured = venues[0];
  app.innerHTML = `${header(false)}
    <main id="main" tabindex="-1">
      <section class="hero frame" aria-labelledby="headline">
        <div class="hero-copy">
          <p class="eyebrow"><span></span> Interactive 3D seat previews</p>
          <h1 id="headline">Know your<br /><em>view.</em></h1>
          <p class="hero-description">Pick a spot, look around, and see what the stage looks like from your seat.</p>
          <a class="button button-primary hero-button" href="#viewers">Explore venues</a>
        </div>
        <div class="hero-feature-wrap" role="region" aria-label="Featured venue previews">
          <a class="hero-feature" href="${venueHref(featured)}" aria-label="Open the Singapore Indoor Stadium viewer">
            <img src="${heroImage}" alt="" fetchpriority="high" width="1536" height="1024" />
            <canvas class="feature-preview" aria-hidden="true" hidden></canvas>
            <span class="feature-kicker"><span></span><b>Featured arena</b></span>
            <span class="feature-bottom">
              <span><span class="feature-place">${featured.place}</span><strong>${featured.name}</strong></span>
              <span class="feature-icon">${scan}</span>
            </span>
          </a>
          <div class="featured-controls">
            <button type="button" data-feature-step="-1" aria-label="Previous featured venue">Prev</button>
            <button type="button" data-feature-step="1" aria-label="Next featured venue">Next</button>
          </div>
          <p class="sr-only" role="status" data-feature-status></p>
        </div>
      </section>

      <section class="directory frame" id="viewers" aria-labelledby="venue-heading">
        <div class="section-header">
          <div>
            <h2 id="venue-heading">Explore venues</h2>
            <p>Choose a layout to preview in 3D.</p>
          </div>
          <div class="filters" role="group" aria-label="Filter venues">
            <button type="button" data-filter="all" aria-pressed="true">All</button>
            <button type="button" data-filter="live" aria-pressed="false">Live venues</button>
            <button type="button" data-filter="cinema" aria-pressed="false">Cinema</button>
            <button type="button" data-filter="cabin" aria-pressed="false">Cabin</button>
          </div>
        </div>
        <div class="venue-grid">${venues.map(venueCard).join('')}</div>
        <p class="sr-only" role="status" id="result-count">6 venues</p>
      </section>

      <section class="how frame" id="how-it-works" aria-labelledby="help-heading">
        <h2 id="help-heading">How it works</h2>
        <div class="how-grid">
          <div><h3>Pick a spot</h3><p>Choose a seat or standing area in the model or on the 2D map.</p></div>
          <div><h3>Look around</h3><p>Open the seat view and drag to check your angle. Press Esc to return.</p></div>
          <div><h3>Compare views</h3><p>Pin up to two seats and switch between their sightlines.</p></div>
        </div>
      </section>
    </main>
    ${footer()}`;

  const observers = venues.map(venue => {
    const canvas = app.querySelector(`[data-venue="${venue.id}"] canvas`);
    const observer = new ResizeObserver(() => drawThumbnail(canvas, venue));
    observer.observe(canvas);
    return observer;
  });
  let slide = 0;
  const feature = app.querySelector('.hero-feature');
  const preview = feature.querySelector('canvas');
  const featureObserver = new ResizeObserver(() => {
    if (!preview.hidden) drawThumbnail(preview, venues[slide]);
  });
  featureObserver.observe(preview);
  for (const button of app.querySelectorAll('[data-feature-step]')) {
    button.addEventListener('click', () => {
      slide = (slide + Number(button.dataset.featureStep) + venues.length) % venues.length;
      const venue = venues[slide];
      feature.href = venueHref(venue);
      feature.setAttribute('aria-label', 'Open the ' + venue.name + ' viewer');
      feature.querySelector('img').hidden = slide !== 0;
      preview.hidden = slide === 0;
      feature.querySelector('.feature-kicker b').textContent = 'Featured ' + venue.type.toLowerCase();
      feature.querySelector('.feature-place').textContent = venue.place;
      feature.querySelector('strong').textContent = venue.name;
      app.querySelector('[data-feature-status]').textContent = venue.name;
      if (!preview.hidden) drawThumbnail(preview, venue);
    });
  }

  const cards = [...app.querySelectorAll('[data-venue]')];
  const filters = [...app.querySelectorAll('[data-filter]')];
  for (const button of filters) {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      let count = 0;
      for (const item of filters) item.setAttribute('aria-pressed', item === button);
      for (const [index, card] of cards.entries()) {
        const type = venues[index].type.toLowerCase();
        card.hidden = filter !== 'all' && !(filter === 'live' && type !== 'cinema' && type !== 'cabin') && type !== filter;
        if (!card.hidden) count++;
      }
      app.querySelector('#result-count').textContent = count + (count === 1 ? ' venue' : ' venues');
    });
  }
  return () => {
    featureObserver.disconnect();
    observers.forEach(observer => observer.disconnect());
  };
}

const option = (value, label = value) => `<option value="${value}">${label}</option>`;

function ticketControls(tickets) {
  return `<details class="ticket-controls" open>
    <summary><span>Ticket categories</span><span>SGD · ex. fees</span></summary>
    <div class="ticket-options" role="group" aria-label="Highlight a ticket category">
      ${Object.entries(tickets).map(([id, ticket]) => `<button type="button" data-ticket="${id}" aria-pressed="false">
        <i aria-hidden="true" style="--dot:${ticket.color}"></i>
        <span>${ticket.label}${ticket.restricted ? '<small>Restricted view</small>' : ''}</span>
        <b>S$${ticket.price}</b>
      </button>`).join('')}
    </div>
    <button type="button" class="text-button paint-button" data-paint>Show venue colours</button>
  </details>`;
}

function metricPanel(entries) {
  return `<dl class="seat-metrics" hidden>${entries.map(([key, label]) =>
    `<div><dt>${label}</dt><dd data-metric="${key}"></dd></div>`).join('')}</dl>`;
}

function quickSeatGrid(seats, venue) {
  const cabin = venue.cabin;
  const rows = new Map();
  for (const seat of seats) {
    if (!rows.has(seat.row)) rows.set(seat.row, []);
    rows.get(seat.row).push(seat);
  }
  return `<details class="quick-seat-grid">
    <summary>${cabin ? 'Choose a suite from the cabin grid' : 'Choose a seat from the auditorium grid'}</summary>
    <div class="quick-grid-body" role="group" aria-label="${cabin ? 'Cabin suite grid' : 'Auditorium seat grid'}">
      ${[...rows].map(([row, rowSeats]) => `<div class="quick-grid-row">
        <span aria-hidden="true">${row}</span>
        ${rowSeats.map(seat => `<button type="button" style="--seat-color:${seatColor(venue, seat.category)}"
          aria-pressed="false" aria-label="${cabin ? 'Suite ' : 'Seat '}${seat.id}, ${categoryNames[seat.category]}"
          data-quick-seat="${seat.id}">${seat.number}</button>`).join('')}
      </div>`).join('')}
    </div>
  </details>`;
}

function viewer(venue, incomingSeat) {
  const seats = makeSeats(venue);
  const levels = [...new Set(venue.sections.map(section => section.level))];
  const categories = [...new Set(seats.map(seat => seat.category))];
  const tickets = venue.tickets;
  const isCinema = Boolean(venue.stage?.screen);
  const isTheatre = Boolean(venue.theatre);
  const lightingPreference = venue.display?.movingLights ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const capacity = seats.filter(seat => !seat.section.standing && seat.countsAsSeat !== false);
  const seatedCount = capacity.length.toLocaleString('en-SG');
  const metrics = tickets ? [['category', 'Category'], ['price', 'Event price'], ['distance', 'To stage'], ['view', 'View']]
    : isCinema ? [['distance', 'Screen distance'], ['angle', 'Screen angle'], ['offCentre', 'Off centre']]
      : venue.cabin ? [['type', 'Suite type'], ['cabin', 'Cabin'], ['privacy', 'Privacy']]
        : [['category', 'Seat type'], ['distance', 'To stage'], ['level', 'Level']];
  const enterLabel = venue.cabin ? 'Sit here' : isCinema ? 'See the view' : isTheatre ? 'View from seat' : 'View from here';
  const exitLabel = isTheatre ? 'Back to plan' : isCinema || venue.cabin ? 'Change seat' : 'Back to map';
  const controller = new AbortController();
  const events = { signal: controller.signal };
  let scene;
  let mode = 'plan';
  let returnMode = 'model';
  let requested3D = 'model';
  let selected = null;
  let compare = [];
  let failure = false;
  let notice = '';
  let planLevel = isTheatre ? levels[0] : 'All levels';
  const beds = new Set();
  const dividers = new Set();
  const hiddenSuites = new Set();
  let editingLayout = false;
  let paintMode = 'ticket';
  let highlighted = null;
  let lightingPlaying = Boolean(lightingPreference && !lightingPreference.matches);

  app.innerHTML = `${header(true)}
    <main class="viewer frame ${tickets ? 'event-viewer' : ''} ${venue.mixDesk ? 'sands-viewer' : ''}" id="main" tabindex="-1">
      <div class="viewer-top">
        <div>
          <p class="eyebrow"><span></span> ${venue.type} / ${venue.place}</p>
          <h1>${venue.name}</h1>
          ${tickets ? `<div class="event-header"><p>${venue.event} <span>${venue.eventDate}</span></p>
            <p class="viewer-description">${venue.setup} · ${seatedCount} modelled seats · ${venue.penCount} standing ${venue.id === 'apex' ? 'pens' : 'zones'}</p></div>`
            : `<p class="viewer-description">${venue.description}</p>`}
        </div>
        <label class="switch-venue">Switch venue
          <select data-switch>${venues.map(item => option(item.id, item.name)).join('')}</select>
        </label>
      </div>

      <div class="viewer-grid">
        <section class="viewer-panel" aria-label="Venue preview">
          <div class="viewport-toolbar">
            <div class="mode-switch" role="group" aria-label="Viewer mode">
              <button type="button" data-mode="model" aria-pressed="false">3D model</button>
              <button type="button" data-mode="plan" aria-pressed="true">2D map</button>
              <button type="button" data-mode="pov" aria-pressed="false" disabled>Seat view</button>
            </div>
            ${venue.mixDesk ? '<button type="button" class="viewer-toolbar-action" data-sands-return hidden>Back to plan</button>' : ''}
            ${lightingPreference ? '<button type="button" class="viewer-toolbar-action" data-lighting hidden disabled>Pause lights</button>' : ''}
            ${isTheatre ? `<div class="level-tabs" role="group" aria-label="Choose a theatre level">${levels.map((level, index) =>
              `<button type="button" data-level-tab="${level}" aria-pressed="${index === 0}">${level}</button>`).join('')}</div>`
              : levels.length > 1 ? `<label class="level-field" hidden>Level
              <select data-level>${['All levels', ...levels].map(level => option(level)).join('')}</select>
            </label>` : ''}
          </div>
          <div class="viewport" tabindex="0" aria-label="Venue viewport. Arrow keys pan the map or move the 3D camera. Use seat selection to select by section and row.">
            <div class="scene-layer" hidden></div>
            <canvas class="map-layer" role="img" aria-label="Interactive overhead seating map. The seat selection form provides a keyboard alternative."></canvas>
            <div class="viewport-caption" aria-hidden="true"><span></span><output></output></div>
            ${isTheatre ? '<div class="map-seat-tooltip" hidden aria-hidden="true"></div>' : ''}
            <div class="camera-tools" role="group" aria-label="Camera controls">
              <button type="button" data-zoom="in" aria-label="Zoom in">+</button>
              <button type="button" data-zoom="out" aria-label="Zoom out">−</button>
              <button type="button" data-zoom="reset" aria-label="Reset view">Fit</button>
            </div>
          </div>
          <p class="viewer-hint" role="status"></p>
          ${isTheatre ? '<p class="plan-total" aria-live="polite"></p>' : ''}
          ${tickets ? ticketControls(tickets) : `<div class="legend" aria-label="Seat categories">${categories.map(key =>
            `<span><i style="--dot:${seatColor(venue, key)}"></i>${categoryNames[key]}</span>`).join('')}<span><i class="selected-seat-key"></i>Selected</span></div>`}
          ${isCinema || venue.cabin ? quickSeatGrid(seats, venue) : ''}
        </section>

        <aside class="seat-panel" aria-labelledby="seat-heading">
          <p class="eyebrow"><span></span> ${venue.cabin ? 'Suite selection' : 'Seat selection'}</p>
          <div class="selected-copy" aria-live="polite">
            <h2 id="seat-heading">${venue.cabin ? 'Choose a suite' : 'Choose a seat'}</h2>
            <p class="seat-meta">Use the model, map or fields below.</p>
          </div>
          ${metricPanel(metrics)}
          <div class="seat-fields">
            <label>Section<select data-section>${option('', 'Choose section')}${venue.sections.map(section => option(section.id,
              tickets ? (section.name ?? section.id + ' · ' + sectionCategories(section).map(key =>
                tickets[key].label + (tickets[key].restricted ? ' (restricted)' : '')).join(', '))
                : section.name ?? section.id + ' · ' + section.level)).join('')}</select></label>
            <div class="seat-row-fields">
              <label>Row<select data-row disabled>${option('', 'Row')}</select></label>
              <label>${venue.cabin ? 'Suite' : 'Seat'}<select data-number disabled>${option('', venue.cabin ? 'Suite' : 'Seat')}</select></label>
            </div>
            ${tickets ? `<label class="seat-slider" hidden>Seat number <output aria-hidden="true">–</output>
              <input type="range" data-slider aria-label="Seat number" min="1" max="1" value="1" disabled>
            </label>` : ''}
          </div>
          <div class="seat-actions">
            <button type="button" class="button button-primary" data-enter disabled>${enterLabel}</button>
            <button type="button" class="button button-outline" data-compare disabled>Pin for comparison</button>
            <button type="button" class="text-button" data-clear disabled>Clear selection</button>
          </div>
          ${venue.cabin ? `<div class="cabin-options">
            <button type="button" class="text-button" data-bed aria-pressed="false">Make bed</button>
            <button type="button" class="text-button" data-all-beds aria-pressed="false">Make all beds</button>
            <button type="button" class="text-button" data-divider aria-pressed="false">Lower divider</button>
            <details class="layout-controls"><summary>Cabin layout tools</summary>
              <button type="button" class="text-button" data-layout aria-pressed="false">Edit suite visibility</button>
              <button type="button" class="text-button" data-restore disabled>Restore all suites</button>
              <p data-layout-status aria-live="polite"></p>
            </details>
          </div>` : ''}
          <div class="compare-panel" hidden>
            <h3>Pinned seats</h3>
            <ul></ul>
          </div>
        </aside>
      </div>
      ${tickets ? `<p class="model-note">Modelled seat counts, positions and sightlines are approximate. Historical ticket prices exclude fees. <a href="${venue.eventSource}" target="_blank" rel="noopener">Event listing</a> · <a href="${venue.officialVenue}" target="_blank" rel="noopener">Venue information</a></p>`
        : `<p class="model-note">${venue.mixDesk ? 'Row and seat labels follow the reference plan. Wheelchair positions are listed separately from seat capacity. Distances and sightlines are approximate.'
          : isTheatre ? 'Level capacities follow the published plan. Seat positions, numbering and sightlines are modelled.'
          : isCinema ? 'Demo seat numbering and estimated sightlines. No live availability.' : 'Unofficial cabin concept. Suite geometry is approximate.'}
          ${venue.officialVenue ? ` <a href="${venue.officialVenue}" target="_blank" rel="noopener">Published seating plan</a>` : ''}</p>`}
    </main>${footer()}`;

  const $ = selector => app.querySelector(selector);
  const modeButtons = [...app.querySelectorAll('[data-mode]')];
  const sceneLayer = $('.scene-layer');
  const mapCanvas = $('.map-layer');
  const sectionInput = $('[data-section]');
  const rowInput = $('[data-row]');
  const numberInput = $('[data-number]');
  const sliderInput = $('[data-slider]');
  const lightingButton = $('[data-lighting]');

  function updateLightingControl() {
    if (!lightingButton) return;
    lightingButton.hidden = mode === 'plan' || failure;
    lightingButton.disabled = !scene;
    lightingButton.textContent = lightingPlaying ? 'Pause lights' : 'Play lights';
  }

  function setLighting(playing) {
    lightingPlaying = playing;
    scene?.setLightingPlaying(playing);
    updateLightingControl();
  }

  lightingButton?.addEventListener('click', () => setLighting(!lightingPlaying), events);
  lightingPreference?.addEventListener('change', event => setLighting(!event.matches), events);
  function pickSeat(seat) {
    if (editingLayout) toggleSuite(seat);
    else setSeat(seat);
  }
  const plan = createPlan(mapCanvas, venue, seats, pickSeat, enterSeat, showPlanHover);
  $('[data-switch]').value = venue.id;

  function showPlanHover(seat, point) {
    const tooltip = $('.map-seat-tooltip');
    if (!tooltip) return;
    tooltip.hidden = !seat;
    if (!seat) return;
    tooltip.textContent = seat.label + ' · ' + categoryNames[seat.category];
    tooltip.style.left = Math.min(point.x + 11, mapCanvas.clientWidth - 155) + 'px';
    tooltip.style.top = Math.max(3, point.y - 32) + 'px';
  }

  function setPlanLevel(level, reset = true) {
    planLevel = level;
    plan.setLevel(level);
    if (reset) plan.reset();
    for (const button of app.querySelectorAll('[data-level-tab]')) {
      button.setAttribute('aria-pressed', button.dataset.levelTab === level);
    }
    const counter = $('.plan-total');
    if (counter) {
      const onLevel = capacity.filter(seat => seat.section.level === level).length.toLocaleString('en-SG');
      const wheelchairSpaces = seats.filter(seat => seat.section.level === level && seat.countsAsSeat === false).length;
      counter.textContent = level + ' · ' + onLevel + ' of ' + seatedCount + ' seats' +
        (wheelchairSpaces ? ' · ' + wheelchairSpaces + ' wheelchair positions' : '');
    }
  }

  function synchronizeFields() {
    const group = seats.filter(seat => seat.section.id === sectionInput.value);
    const standing = group[0]?.section.standing;
    const row = rowInput.value;
    const rows = standing ? [] : [...new Set(group.map(seat => seat.row))];
    const inRow = group.filter(seat => seat.row === row);
    rowInput.innerHTML = option('', 'Row') + rows.map(value => option(value)).join('');
    rowInput.value = rows.includes(row) ? row : '';
    rowInput.disabled = !rows.length;
    numberInput.innerHTML = option('', venue.cabin ? 'Suite' : 'Seat') + inRow.map(seat => option(seat.number)).join('');
    numberInput.disabled = !rowInput.value;
    if (sliderInput) {
      sliderInput.max = Math.max(1, inRow.length);
      sliderInput.disabled = !inRow.length;
    }
  }

  function refreshSelection() {
    const title = $('#seat-heading');
    const meta = $('.seat-meta');
    title.textContent = selected && tickets && !selected.section.standing ? 'Section ' + selected.section.id
      : selected?.label ?? (venue.cabin ? 'Choose a suite' : 'Choose a seat');
    meta.textContent = !selected ? 'Use the model, map or fields below.'
      : tickets ? selected.section.standing ? 'Standing zone' : selected.label
      : isCinema || venue.cabin ? 'Row ' + selected.row
      : selected.section.standing ? selected.section.level + ' · Standing'
        : (selected.section.name ?? 'Section ' + selected.section.id) + ' · ' + categoryNames[selected.category];
    $('.seat-metrics').hidden = !selected;
    if (tickets) {
      const slider = $('.seat-slider');
      slider.hidden = numberInput.disabled;
      sliderInput.value = numberInput.value || '1';
      sliderInput.setAttribute('aria-valuetext', sliderInput.value + ' of ' + sliderInput.max);
      slider.querySelector('output').textContent = (numberInput.value || '–') + ' / ' + sliderInput.max;
      if (selected) {
        const ticket = tickets[selected.category];
        const eye = selected.section.standing ? 1.67 : 1.18;
        const distance = Math.hypot(selected.x, selected.y + eye - venue.stage.height, selected.z);
        $('[data-metric="category"]').textContent = ticket.label;
        $('[data-metric="price"]').textContent = 'S$' + ticket.price;
        $('[data-metric="distance"]').textContent = '≈' + Math.round(distance) + ' m';
        $('[data-metric="view"]').textContent = ticket.restricted ? 'Restricted · ' + selected.section.level : selected.section.view;
      }
    } else if (selected) {
      const values = isCinema ? cinemaMetrics(venue, selected) : venue.cabin ? suiteDetails(selected) : {
        category: categoryNames[selected.category],
        distance: '≈' + Math.round(Math.hypot(selected.x, selected.y + 1.18 - venue.stage.height, selected.z)) + ' m',
        level: selected.section.level,
      };
      for (const [key] of metrics) $('[data-metric="' + key + '"]').textContent = values[key];
    }
    const hidden = selected && hiddenSuites.has(selected.id);
    $('[data-enter]').disabled = !selected || failure || hidden || editingLayout;
    $('[data-enter]').textContent = mode === 'pov' ? exitLabel : enterLabel;
    $('[data-enter]').hidden = Boolean(venue.mixDesk && mode === 'pov');
    $('[data-clear]').disabled = !selected && !sectionInput.value;
    const pin = $('[data-compare]');
    const isPinned = selected && compare.some(seat => seat.id === selected.id);
    pin.disabled = !selected || (!isPinned && compare.length >= 2);
    pin.textContent = isPinned ? 'Unpin seat' : compare.length >= 2 ? 'Two seats pinned' : 'Pin for comparison';
    modeButtons.find(button => button.dataset.mode === 'pov').disabled = !selected || failure || hidden || editingLayout;
    $('.viewport-caption output').textContent = mode === 'pov' && selected
      ? (selected.section.standing ? selected.section.name : selected.id)
      : (mode === 'plan' ? 'Overhead map' : 'Venue model');
    for (const button of app.querySelectorAll('[data-quick-seat]')) {
      button.setAttribute('aria-pressed', button.dataset.quickSeat === selected?.id);
      button.classList.toggle('hidden-suite', hiddenSuites.has(button.dataset.quickSeat));
    }
    if (venue.cabin) refreshCabinControls();
  }

  function setSeat(seat, updateFields = true) {
    selected = seat;
    if (!seat && mode === 'pov') setMode(returnMode);
    if (updateFields) {
      sectionInput.value = seat?.section.id ?? '';
      synchronizeFields();
      rowInput.value = seat?.section.standing ? '' : seat?.row ?? '';
      synchronizeFields();
      numberInput.value = seat?.section.standing ? '' : seat?.number ?? '';
    }
    const levelInput = $('[data-level]');
    if (seat && levelInput && !['All levels', seat.section.level].includes(levelInput.value)) {
      levelInput.value = seat.section.level;
      setPlanLevel(levelInput.value);
    }
    if (isTheatre && seat && seat.section.level !== planLevel) setPlanLevel(seat.section.level);
    plan.select(seat);
    scene?.select(seat);
    refreshSelection();
  }

  function setMode(nextMode) {
    if (nextMode === 'pov' && (!selected || editingLayout || hiddenSuites.has(selected.id))) return;
    if (nextMode !== 'plan' && !scene) {
      if (!failure) requested3D = nextMode;
      return;
    }
    const previousMode = mode;
    if (nextMode === 'pov' && previousMode !== 'pov') returnMode = previousMode;
    mode = nextMode;
    requested3D = nextMode;
    if (venue.mixDesk) {
      $('#main').dataset.viewMode = mode;
      $('[data-sands-return]').hidden = mode !== 'pov';
    }
    mapCanvas.hidden = mode !== 'plan';
    sceneLayer.hidden = mode === 'plan';
    const level = $('.level-field');
    if (level) level.hidden = mode !== 'plan';
    const tabs = $('.level-tabs');
    if (tabs) {
      tabs.hidden = mode !== 'plan';
      $('.plan-total').hidden = mode !== 'plan';
      showPlanHover();
    }
    scene?.setMode(mode);
    updateLightingControl();
    for (const button of modeButtons) button.setAttribute('aria-pressed', button.dataset.mode === mode);
    const hint = {
      plan: 'Drag to pan · Scroll or pinch to zoom · ' + (isTheatre ? 'Click a seat for its 3D view' : 'Double click or tap twice for seat view'),
      model: 'Drag to orbit · Scroll or pinch to zoom · Double click or tap twice for seat view',
      pov: 'Drag to look around · Double click or tap twice to recenter · Esc to go back',
    };
    $('.viewer-hint').textContent = notice || (editingLayout ? 'Click a suite to hide it, or click its outline to restore it.' : hint[mode]);
    refreshSelection();
    if (mode === 'pov') {
      const target = venue.mixDesk ? $('.viewport-toolbar') : $('.viewport');
      target.scrollIntoView({ block: venue.mixDesk ? 'start' : 'nearest' });
    }
    if (venue.mixDesk && previousMode !== mode) {
      if (mode === 'pov') $('.viewport').focus({ preventScroll: true });
      if (previousMode === 'pov') modeButtons.find(button => button.dataset.mode === mode).focus({ preventScroll: true });
    }
  }

  function enterSeat() {
    if (selected) setMode('pov');
  }

  function refreshCompare() {
    const panel = $('.compare-panel');
    panel.hidden = !compare.length;
    panel.querySelector('ul').innerHTML = compare.map(seat => `<li>
      <button type="button" data-pinned="${seat.id}">${seat.section.standing ? seat.label : seat.id}</button>
      <button type="button" class="text-button" data-remove="${seat.id}" aria-label="Unpin ${seat.id}">Remove</button>
    </li>`).join('');
    refreshSelection();
  }

  for (const button of modeButtons) button.addEventListener('click', () => setMode(button.dataset.mode), events);
  const quickGrid = $('.quick-seat-grid');
  quickGrid?.addEventListener('click', event => {
    const id = event.target.dataset.quickSeat;
    if (id) pickSeat(seats.find(seat => seat.id === id));
  }, events);
  quickGrid?.addEventListener('dblclick', event => {
    if (event.target.dataset.quickSeat) enterSeat();
  }, events);
  $('[data-switch]').addEventListener('change', event => {
    location.href = venueHref(venues.find(item => item.id === event.target.value));
  }, events);
  $('[data-level]')?.addEventListener('change', event => setPlanLevel(event.target.value), events);
  for (const button of app.querySelectorAll('[data-level-tab]')) {
    button.addEventListener('click', () => {
      setPlanLevel(button.dataset.levelTab);
      if (selected && selected.section.level !== planLevel) setSeat(null);
    }, events);
  }
  $('[data-enter]').addEventListener('click', () => {
    if (mode === 'pov') setMode(returnMode);
    else enterSeat();
  }, events);
  $('[data-sands-return]')?.addEventListener('click', () => setMode('plan'), events);
  $('[data-clear]').addEventListener('click', () => setSeat(null), events);
  $('[data-compare]').addEventListener('click', () => {
    const pinned = compare.some(seat => seat.id === selected.id);
    compare = pinned ? compare.filter(seat => seat.id !== selected.id) : [...compare, selected];
    refreshCompare();
  }, events);
  $('.compare-panel').addEventListener('click', event => {
    const { pinned, remove } = event.target.dataset;
    if (pinned) {
      setSeat(compare.find(seat => seat.id === pinned));
      if (!failure) enterSeat();
    }
    if (remove) {
      compare = compare.filter(seat => seat.id !== remove);
      refreshCompare();
    }
  }, events);
  for (const button of app.querySelectorAll('[data-zoom]')) {
    button.addEventListener('click', () => {
      const surface = mode === 'plan' ? plan : scene;
      if (button.dataset.zoom === 'reset') surface?.reset();
      else surface?.zoom(button.dataset.zoom === 'in' ? 1.27 : 1 / 1.27);
    }, events);
  }

  sectionInput.addEventListener('change', () => {
    const previous = selected;
    rowInput.value = '';
    synchronizeFields();
    const area = seats.find(seat => seat.section.id === sectionInput.value);
    if (tickets && area && !area.section.standing) {
      const group = seats.filter(seat => seat.section === area.section);
      const row = group.some(seat => seat.row === previous?.row) ? previous.row : group[Math.floor(group.length / 2)].row;
      const rowSeats = group.filter(seat => seat.row === row);
      const seat = rowSeats.find(seat => seat.number === previous?.number) ?? rowSeats[Math.floor(rowSeats.length / 2)];
      setSeat(seat);
    } else setSeat(area?.section.standing ? area : null, false);
  }, events);
  rowInput.addEventListener('change', () => {
    const previousNumber = selected?.number;
    synchronizeFields();
    const onlySeat = numberInput.options.length === 2;
    if (onlySeat || (tickets && rowInput.value)) {
      const options = [...numberInput.options].slice(1);
      numberInput.value = options.find(item => item.value === previousNumber)?.value ?? options[Math.floor(options.length / 2)].value;
      setSeat(fieldSeat(), false);
    } else setSeat(null, false);
  }, events);
  numberInput.addEventListener('change', () => setSeat(fieldSeat() ?? null, false), events);
  sliderInput?.addEventListener('input', () => {
    numberInput.value = sliderInput.value;
    setSeat(fieldSeat() ?? null, false);
  }, events);

  function fieldSeat() {
    return seats.find(seat => seat.section.id === sectionInput.value && seat.row === rowInput.value && seat.number === numberInput.value);
  }

  function refreshCabinControls() {
    const bed = $('[data-bed]');
    bed.disabled = failure || !selected || hiddenSuites.has(selected.id);
    const flat = Boolean(selected && beds.has(selected.id));
    bed.textContent = flat ? 'Raise seat' : 'Make bed';
    bed.setAttribute('aria-pressed', flat);
    const all = $('[data-all-beds]');
    all.disabled = failure;
    all.textContent = beds.size === seats.length ? 'Raise all seats' : 'Make all beds';
    all.setAttribute('aria-pressed', beds.size === seats.length);
    const divider = $('[data-divider]');
    divider.disabled = failure || !selected || !suiteDetails(selected).companion;
    const down = Boolean(selected && dividers.has(selected.row));
    divider.textContent = down ? 'Raise divider' : 'Lower divider';
    divider.setAttribute('aria-pressed', down);
    $('[data-layout]').setAttribute('aria-pressed', editingLayout);
    $('[data-layout]').textContent = editingLayout ? 'Done editing' : 'Edit suite visibility';
    $('[data-restore]').disabled = !hiddenSuites.size;
    $('[data-layout-status]').textContent = hiddenSuites.size + ' of ' + seats.length + ' suites hidden';
  }

  function applyCabinConfig() {
    scene?.setCabinConfig(beds, dividers, hiddenSuites);
    plan.setHiddenSeats(hiddenSuites);
    refreshSelection();
  }

  function toggleSuite(seat) {
    if (hiddenSuites.has(seat.id)) hiddenSuites.delete(seat.id);
    else hiddenSuites.add(seat.id);
    applyCabinConfig();
  }

  $('[data-bed]')?.addEventListener('click', () => {
    if (beds.has(selected.id)) beds.delete(selected.id);
    else beds.add(selected.id);
    applyCabinConfig();
  }, events);
  $('[data-all-beds]')?.addEventListener('click', () => {
    if (beds.size === seats.length) beds.clear();
    else for (const seat of seats) beds.add(seat.id);
    applyCabinConfig();
  }, events);
  $('[data-divider]')?.addEventListener('click', () => {
    if (dividers.has(selected.row)) dividers.delete(selected.row);
    else dividers.add(selected.row);
    applyCabinConfig();
  }, events);
  $('[data-layout]')?.addEventListener('click', () => {
    editingLayout = !editingLayout;
    setMode(mode === 'pov' ? returnMode : mode);
  }, events);
  $('[data-restore]')?.addEventListener('click', () => {
    hiddenSuites.clear();
    applyCabinConfig();
  }, events);
  if (tickets) {
    const buttons = [...app.querySelectorAll('[data-ticket]')];
    function refreshPaint() {
      for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.ticket === highlighted);
      $('[data-paint]').textContent = paintMode === 'ticket' ? 'Show venue colours' : 'Show ticket colours';
      plan.setPaint(paintMode, highlighted);
      scene?.setPaint(paintMode, highlighted);
    }
    for (const button of buttons) button.addEventListener('click', () => {
      highlighted = highlighted === button.dataset.ticket ? null : button.dataset.ticket;
      refreshPaint();
    }, events);
    $('[data-paint]').addEventListener('click', () => {
      paintMode = paintMode === 'ticket' ? 'venue' : 'ticket';
      refreshPaint();
    }, events);
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mode === 'pov') setMode(returnMode);
    if (event.target !== $('.viewport')) return;
    const movement = {
      ArrowLeft: [-.15, 0], ArrowRight: [.15, 0],
      ArrowUp: [0, .12], ArrowDown: [0, -.12],
    }[event.key];
    if (movement) {
      event.preventDefault();
      if (mode === 'plan') plan.pan(movement[0] * 170, -movement[1] * 210);
      else scene?.look(...movement);
    }
  }, events);

  setPlanLevel(planLevel, false);
  setMode('plan');
  requested3D = isTheatre ? 'plan' : 'model';
  if (incomingSeat || venue.defaultSeat) setSeat(seats.find(seat => seat.id === (incomingSeat || venue.defaultSeat)) ?? null);
  import('./scene.js').then(({ createScene }) => {
    if (controller.signal.aborted) return;
    if (!window.WebGL2RenderingContext) throw new Error('WebGL 2 is unavailable');
    scene = createScene(sceneLayer, venue, seats, { select: pickSeat, enter: enterSeat });
    if (lightingPreference) scene.setLightingPlaying(lightingPlaying);
    if (tickets) scene.setPaint(paintMode, highlighted);
    if (selected) scene.select(selected);
    if (venue.cabin) applyCabinConfig();
    setMode(requested3D);
  }).catch(() => {
    if (controller.signal.aborted) return;
    failure = true;
    notice = '3D is unavailable on this device. Use the 2D map to explore and select seats.';
    for (const button of modeButtons) button.disabled = button.dataset.mode !== 'plan';
    setMode('plan');
  });

  return () => {
    controller.abort();
    plan.dispose();
    scene?.dispose();
  };
}

let currentVenue;
let dispose = () => {};

function route(initial = false) {
  const hash = location.hash.slice(1);
  const params = new URLSearchParams(hash);
  const id = directVenue?.id ?? params.get('venue');
  const venue = venues.find(item => item.id === id);
  if (initial || currentVenue !== venue?.id) {
    dispose();
    currentVenue = venue?.id;
    document.title = venue ? venue.name + ' · Bandwagon Seat View' : 'Bandwagon Seat View';
    dispose = venue ? viewer(venue, params.get('seat')) : landing();
    if (!initial) document.querySelector('#main').focus({ preventScroll: true });
  }
  if (!venue && ['viewers', 'how-it-works', 'main'].includes(hash)) {
    requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView());
  } else window.scrollTo(0, 0);
}

route(true);
window.addEventListener('hashchange', () => route());
document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#main')?.focus();
});
