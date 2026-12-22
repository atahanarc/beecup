import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LocateFixed, Navigation, X, MapPinned } from 'lucide-react';
import { directions, groupPins, position } from '../services/geo';
import { trackPlace } from '../services/metrics';
import './StoreMap.css';

function StoreMap({ locations, focusedLocation, onMarkerClick, menuOnly }) {
  const holder = useRef(null);
  const canvas = useRef(null);
  const mapActions = useRef(null);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);
  const [choices, setChoices] = useState([]);
  const [retry, setRetry] = useState(0);
  const points = useMemo(() => locations.flatMap(loc => {
    const coords = position(loc);
    return coords ? [{ loc, coords }] : [];
  }), [locations]);

  useEffect(() => {
    if (!window.IntersectionObserver) { setVisible(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: '150px' });
    observer.observe(holder.current);
    return () => observer.disconnect();
  }, []);

  const hasPoints = points.length > 0;
  useEffect(() => {
    if (!visible || !hasPoints) return;
    let stopped = false, map, observer, timer;
    setFailed(false);
    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]).then(([leaflet]) => {
      const L = leaflet.default || leaflet;
      if (stopped) return;
      map = L.map(canvas.current, {
        scrollWheelZoom:false, zoomControl:false, maxZoom:18, minZoom:3,
        dragging: !window.matchMedia('(pointer: coarse)').matches,
        attributionControl:false, zoomAnimation:false, fadeAnimation:false
      });
      L.control.zoom({position:'topright',zoomInTitle:'Yakınlaştır',zoomOutTitle:'Uzaklaştır'}).addTo(map);
      L.control.attribution({prefix:false,position:'bottomleft'}).addTo(map);
      const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom:18, updateWhenIdle:true, keepBuffer:1, referrerPolicy:'strict-origin-when-cross-origin',
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
      });
      let anyTile = false;
      tiles.on('tileload', () => { if (!stopped) { anyTile = true; clearTimeout(timer); setFailed(false); } });
      tiles.on('load', () => { if (!stopped && !anyTile) setFailed(true); });
      timer = setTimeout(() => { if (!stopped && !anyTile) setFailed(true); }, 10000);
      const layer = L.layerGroup().addTo(map);
      let displayed = [], selected, pick;
      function draw() {
        layer.clearLayers();
        const groups = groupPins(displayed, ll => map.project(ll), map.getZoom() === 18);
        for (const group of groups) {
          const many = group.items.length > 1;
          const {loc,coords} = group.items[0];
          const active = group.items.some(p => p.loc.id === selected?.id);
          const title = many ? group.items.length + ' noktayı göster' : loc.name;
          const icon = L.divIcon({
            className:'bee-pin' + (many ? ' bee-group' : '') + (active ? ' bee-active' : ''),
            iconSize:[36,36], iconAnchor:[18,18],
            html:many ? '<b>' + group.items.length + '</b>' :
              '<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor"><path fill-rule="evenodd" d="M12 1a9 9 0 0 0-9 9c0 6 9 13 9 13s9-7 9-13a9 9 0 0 0-9-9m0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8"/></svg>'
          });
          const marker = L.marker(coords, {title,icon,zIndexOffset:active ? 1000 : 0,keyboard:true}).addTo(layer);
          marker.getElement().setAttribute('aria-label', title);
          function choose() {
            if (!many) { setChoices([]); pick(loc); }
            else if (group.choose) setChoices(group.items.map(x => x.loc));
            else {
              const bounds = L.latLngBounds(group.items.map(x => x.coords));
              map.setView(bounds.getCenter(), Math.min(18,Math.max(map.getZoom()+1,map.getBoundsZoom(bounds,false,[90,150]))), {animate:false});
            }
          }
          marker.on('click', choose);
          marker.getElement().addEventListener('keydown', e => {
            if (e.key==='Enter' || e.key===' ') { e.preventDefault(); e.stopPropagation(); choose(); }
          });
        }
      }
      function frame() {
        if (selected && position(selected)) {
          const origin = map.project(position(selected),16);
          map.setView(map.unproject(origin.add([0,44]),16),16,{animate:false});
        } else if (displayed.length) {
          map.fitBounds(displayed.map(p=>p.coords),{paddingTopLeft:[42,72],paddingBottomRight:[62,45],maxZoom:15,animate:false});
        } else map.setView([41.035,29.04],11);
      }
      mapActions.current = {
        sync(data, focus, select) {
          pick = select;
          if (displayed === data && selected === focus) return;
          displayed = data; selected = focus;
          setChoices([]); frame(); draw();
        }, frame
      };
      const {pins, focus, select} = last.current;
      mapActions.current.sync(pins,focus,select);
      map.on('zoomend', draw);
      tiles.addTo(map);
      if (window.ResizeObserver) {
        observer = new ResizeObserver(() => { if (!stopped) { map.invalidateSize(); frame(); } });
        observer.observe(canvas.current);
      }
    }).catch(error => { if (import.meta.env.DEV) console.error(error); if (!stopped) setFailed(true); });
    return () => {
      stopped = true; clearTimeout(timer);
      observer?.disconnect(); mapActions.current = null; map?.remove();
    };
  }, [visible,retry,hasPoints]);

  const last = useRef({});
  useEffect(() => {
    last.current = {pins:points, focus:focusedLocation, select:onMarkerClick};
    mapActions.current?.sync(points,focusedLocation,onMarkerClick);
  }, [points,focusedLocation,onMarkerClick]);

  function reset() {
    setChoices([]);
    if (focusedLocation) onMarkerClick(null);
    else mapActions.current?.frame();
  }

  const loc = focusedLocation;
  return <div ref={holder} className="bee-map isolate relative h-full w-full bg-[#e9eee3]" role="region" aria-label="BeeBul haritası">
    <div ref={canvas} className="absolute inset-0 z-0" />
    {(!points.length || failed) ? (
      <div className="absolute inset-0 z-10 flex flex-col gap-3 items-center justify-center bg-[#F5F7EF] text-center p-6 text-[#132A13]">
        <MapPinned size={35}/>
        <p className="font-bold">{!points.length ? 'Haritada gösterilecek konum yok' : 'Harita yüklenemedi'}</p>
        {!!locations.length && <p className="text-sm">Adresleri listedeki “Yol tarifi” bağlantısından açabilirsin.</p>}
        {failed && <button className="rounded-full px-4 py-2 text-white bg-[#36551F]" onClick={()=>setRetry(n=>n+1)}>Tekrar dene</button>}
      </div>
    ) : <>
      <button type="button" onClick={reset} className="absolute z-10 top-3 left-3 bg-white text-[#132A13] inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-bold shadow-md">
        <LocateFixed size={17}/>{loc || choices.length ? 'Tümünü göster' : points.length+' nokta'}
      </button>
      {!!choices.length && <div className="absolute z-20 inset-x-3 bottom-7 bg-white rounded-2xl shadow-lg p-2 max-h-[60%] overflow-auto">
        {choices.map(place=><button key={place.id} onClick={()=>{setChoices([]);onMarkerClick(place);}} className="block text-left w-full p-3 font-bold">{place.name}</button>)}
      </div>}
      {loc && !choices.length && <div className="absolute z-10 left-3 right-3 bottom-7 p-4 bg-white rounded-2xl shadow-lg text-[#132A13]">
        <button onClick={reset} className="absolute top-1 right-1 p-3" aria-label="Seçimi kapat"><X size={17}/></button>
        <strong className="block pr-7 text-base leading-tight">{loc.name}</strong>
        <div className="text-xs text-stone-600 mt-1 mb-3 truncate">{[loc.district,loc.description].filter(Boolean).join(' · ')}</div>
        <div className="flex items-center justify-between gap-2">
          <a href={directions(loc)} onClick={()=>trackPlace('directions',loc)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 py-2.5 px-4 rounded-full bg-[#36551F] hover:bg-[#132A13] text-white font-bold text-sm"><Navigation size={15}/>Yol tarifi</a>
          {!menuOnly && loc.stockStatus && <span className="text-sm font-bold">{loc.stockStatus}</span>}
        </div>
      </div>}
    </>}
  </div>;
}
export default React.memo(StoreMap);
