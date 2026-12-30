import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import WebView from 'react-native-webview';
import { PLACE_LABELS, PrayerEntry, STATUS_LABELS } from '../lib/log';
import { PRAYER_LABELS } from '../lib/prayer';
import { colors } from '../lib/theme';

type Props = { entries: PrayerEntry[] };

// Escape user-written text before putting it into the map's HTML.
function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

// Leaflet + OpenStreetMap tiles: free, no API key.
function buildHtml(entries: PrayerEntry[]): string {
  const points = entries.map((e) => ({
    lat: e.lat,
    lng: e.lng,
    popup: `<b>${esc(PRAYER_LABELS[e.prayer])}</b> · ${esc(e.date)}<br/>${esc(STATUS_LABELS[e.status])} · ${esc(PLACE_LABELS[e.placeType])}${
      e.note ? `<br/>${esc(e.note)}` : ''
    }`,
  }));
  const data = JSON.stringify(points).replace(/</g, '\\u003c');

  return `<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>html,body,#map{height:100%;margin:0;padding:0}body{font-family:sans-serif}</style>
</head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  var points = ${data};
  var map = L.map('map', { zoomControl: true });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  if (points.length === 0) {
    map.setView([21.4225, 39.8262], 3);
  } else {
    var bounds = [];
    points.forEach(function (p) {
      var m = L.circleMarker([p.lat, p.lng], { radius: 7, color: '#2E7D5B', fillColor: '#2E7D5B', fillOpacity: 0.85 });
      m.bindPopup(p.popup).addTo(map);
      bounds.push([p.lat, p.lng]);
    });
    if (bounds.length === 1) map.setView(bounds[0], 15);
    else map.fitBounds(bounds, { padding: [30, 30] });
  }
</script></body></html>`;
}

export default function FootprintMap({ entries }: Props) {
  const html = useMemo(() => buildHtml(entries), [entries]);
  return (
    <View style={styles.wrap}>
      <WebView originWhitelist={['*']} source={{ html }} style={styles.map} javaScriptEnabled />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  map: { flex: 1, backgroundColor: colors.surface },
});
