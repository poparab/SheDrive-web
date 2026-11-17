/**
 * live.js — live location link, opened by an emergency contact from the SOS SMS.
 *
 * Rules (#1780 rider / #1952 driver): one link per SOS case; it shows her current
 * location and the trip's car and plate, and nothing else about her account. It
 * stops working when she stops sharing, cancels the alert as a false alarm, or 60
 * minutes after the trip ends — a stopped or unknown link shows nothing.
 *
 * Public page: no sign-in, so no auth.requireAuth().
 *
 * Mockup: her position walks a short route in Cairo and refreshes every few
 * seconds. The car comes from this tab's active trip when there is one.
 *
 * Design-review switch: ?state=ended — a stopped, expired or unknown link.
 */

import { initI18n, setLanguage, translate, getLanguage, I18N_EVENT } from '../../shared/scripts/i18n.js';
import { qs, qsa } from '../../shared/scripts/utils.js';
import { MapService } from '../../shared/scripts/map.js';

await initI18n();

qsa('[data-lang-btn]').forEach((btn) =>
  btn.addEventListener('click', () => setLanguage(btn.getAttribute('data-lang-btn')))
);

const UPDATE_EVERY_MS = 5000;

// Zamalek → Mohandessin, [lng, lat]
const ROUTE = [
  [31.2194, 30.0626], [31.2168, 30.0611], [31.2141, 30.0598], [31.2112, 30.0587],
  [31.2083, 30.0576], [31.2056, 30.0566], [31.2031, 30.0553], [31.2009, 30.0538],
  [31.1990, 30.0521], [31.1972, 30.0504],
];

const params = new URLSearchParams(location.search);

if (params.get('state') === 'ended') {
  qs('#live-hero-body').hidden = true;
  qs('#live-content').hidden = true;
  qs('#live-ended').hidden = false;
} else {
  startLive();
}

function readCar() {
  const fallback = { plate: 'ق أ ب 123', vehicle: 'تويوتا كورولا 2023', vehicleEn: 'Toyota Corolla 2023' };
  try {
    return JSON.parse(sessionStorage.getItem('shedrive.activeTrip'))?.driver || fallback;
  } catch {
    return fallback;
  }
}

function startLive() {
  const car = readCar();
  const renderCar = () => {
    qs('#live-vehicle').textContent = (getLanguage() === 'en' && car.vehicleEn) || car.vehicle || '—';
    qs('#live-plate').textContent = car.plate || '—';
  };
  renderCar();
  document.addEventListener(I18N_EVENT, renderCar);

  let step = 0;
  let updatedAt = Date.now();
  let marker = null;

  const map = MapService.init('live-map', { center: ROUTE[0], zoom: 15 });
  if (map) {
    const el = document.createElement('div');
    el.className = 'live-marker';
    marker = new mapboxgl.Marker({ element: el }).setLngLat(ROUTE[0]).addTo(map);
    map.on('error', () => showFallback(true));
  } else {
    showFallback(true);
  }

  function showFallback(on) {
    qs('#live-map-fallback').hidden = !on;
  }

  function position() {
    const [lng, lat] = ROUTE[step];
    qs('#live-coords').textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    // Opens the phone's maps app (or Google Maps on the web) at her position.
    qs('#live-directions').href = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    if (marker) {
      marker.setLngLat([lng, lat]);
      map.easeTo({ center: [lng, lat], duration: 800 });
    }
  }

  function renderUpdated() {
    const seconds = Math.round((Date.now() - updatedAt) / 1000);
    qs('#live-updated').textContent =
      seconds < 3 ? translate('live.updatedNow') : translate('live.updatedAgo', { seconds });
  }

  position();
  renderUpdated();
  document.addEventListener(I18N_EVENT, renderUpdated);

  setInterval(() => {
    step = Math.min(step + 1, ROUTE.length - 1);
    updatedAt = Date.now();
    position();
    renderUpdated();
  }, UPDATE_EVERY_MS);

  setInterval(renderUpdated, 1000);
}
