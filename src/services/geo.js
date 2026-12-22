export function position(place = {}) {
  const latitude = place.latitude ?? place.lat;
  const longitude = place.longitude ?? place.lng ?? place.long;
  const coords = [latitude, longitude].map(v => typeof v === 'number' ? v :
    typeof v === 'string' && v.trim() ? Number(v.trim().replace(',', '.')) : NaN);
  return coords.every(Number.isFinite) && Math.abs(coords[0]) <= 85 && Math.abs(coords[1]) <= 180
    ? coords : null;
}

export function directions(place) {
  const destination = position(place)?.join(',') ||
    [place.name, place.district, place.city].filter(Boolean).join(', ');
  return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(destination);
}

// Combine nearby pins at the current zoom. Recompute after zooming so the
// Kanyon and ÖzdilekPark buttons never hide each other.
export function groupPins(points, project, atMaxZoom = false) {
  const groups = [];
  for (const point of points) {
    const xy = project(point.coords);
    const group = groups.find(g => Math.hypot(g.xy.x - xy.x, g.xy.y - xy.y) < 39);
    if (group) group.items.push(point);
    else groups.push({xy, items:[point]});
  }
  return groups.map(g => ({ ...g, choose: atMaxZoom || g.items.every(p =>
    p.coords.join() === g.items[0].coords.join()) }));
}
