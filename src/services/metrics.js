// No analytics SDK, storage of analytics identifiers, or requests before consent.
const pref = 'beecup.analytics.v1';
const pages = ['/', '/menu', '/beebul', '/uygulama'];
export const gaId = import.meta.env?.VITE_GA_MEASUREMENT_ID || '';
export const configured = /^G-[A-Z0-9]{6,20}$/.test(gaId) || Boolean(import.meta.env?.VITE_FIREBASE_APP_ID);
export function preference() {
  try {
    if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return 'no';
    return localStorage.getItem(pref);
  } catch { return 'no'; }
}

let pending, loaded;
const allowed = () => configured && preference() === 'yes' && pages.includes(location.pathname);
const safePage = () => location.origin + (pages.includes(location.pathname) ? location.pathname : '/');

export function setPreference(enabled) {
  try { localStorage.setItem(pref, enabled ? 'yes' : 'no'); } catch { return; }
  if (enabled && preference() === 'yes') {
    if (loaded) window.gtag?.('consent','update',{analytics_storage:'granted'});
    pageView(); return;
  }
  if (loaded) {
    loaded.sdk.setAnalyticsCollectionEnabled(loaded.analytics, false);
    // Also stop an already loaded tag for this SPA session.
    window.gtag?.('consent','update',{analytics_storage:'denied'});
  }
}

async function send(name, params) {
  if (!allowed()) return;
  try {
    pending ||= Promise.all([import('firebase/analytics'), import('../firebase.js')]).then(async ([sdk, {default:app}]) => {
      if (!allowed() || !(await sdk.isSupported()) || !allowed()) return null;
      const analytics = sdk.initializeAnalytics(app, {
        config: {send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false,
          page_location:safePage(), page_referrer:'', cookie_expires:7776000}
      });
      loaded = { sdk, analytics };
      return loaded;
    });
    const api = await pending;
    if (!api) { pending = null; return; }
    if (allowed()) {
      api.sdk.logEvent(api.analytics, name, {...params,page_location:safePage(),page_referrer:''});
    }
  } catch { pending = null; } // Never block the menu for analytics.
}

export function pageView() {
  if (loaded) loaded.sdk.setAnalyticsCollectionEnabled(loaded.analytics, allowed());
  if (allowed()) void send('page_view', {page_path:location.pathname});
}

if (typeof window !== 'undefined') window.addEventListener('storage', e => {
  if ((e.key === pref || e.key === null) && loaded && preference() !== 'yes') {
    loaded.sdk.setAnalyticsCollectionEnabled(loaded.analytics,false);
    window.gtag?.('consent','update',{analytics_storage:'denied'});
  }
});

export function placeEvent(action, loc) {
  if (!['select','directions'].includes(action) || !loc?.name) return null;
  return { content_type: (action+'|'+String(loc.name)).slice(0,98) };
}
export function trackPlace(action, loc) {
  const data = placeEvent(action, loc);
  if (data) void send('select_content', data);
}
export function productEvent(product) {
  return {items:[{item_name:String(product.name).slice(0,98),quantity:1}]};
}
export function trackProduct(product) {
  if (product?.name) void send('view_item',productEvent(product));
}
