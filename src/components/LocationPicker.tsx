import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import { renderToStaticMarkup } from "react-dom/server";
import { MapPin, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { shippingCopy, type LocationPoint } from "@/lib/shipping";

export default function LocationPicker({ value, onChange, label }: {
  value: LocationPoint | null; onChange: (point: LocationPoint) => void; label: string;
}) {
  const { lang } = useI18n();
  const copy = shippingCopy[lang];
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const callback = useRef(onChange);
  const pointRef = useRef(value);
  callback.current = onChange;
  pointRef.current = value;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    setFailed(false);
    void import("leaflet").then((L) => {
      if (cancelled || !container.current) return;
      const initial = pointRef.current;
      const map = L.map(container.current, { scrollWheelZoom: false }).setView(
        initial ? [initial.latitude, initial.longitude] : [-23.5505, -46.6333], initial ? 15 : 5,
      );
      mapRef.current = map;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>',
      }).addTo(map);
      const icon = L.divIcon({ className: "gb-map-pin", html: renderToStaticMarkup(<MapPin size={34} strokeWidth={3} aria-hidden="true" />), iconSize: [34, 34], iconAnchor: [17, 34] });
      const placeMarker = (latitude: number, longitude: number) => {
        if (markerRef.current) markerRef.current.setLatLng([latitude, longitude]);
        else markerRef.current = L.marker([latitude, longitude], { icon, draggable: true }).addTo(map).on("dragend", () => {
          const p = markerRef.current?.getLatLng();
          if (p) callback.current({ latitude: p.lat, longitude: p.lng });
        });
      };
      if (initial) placeMarker(initial.latitude, initial.longitude);
      map.on("click", (event) => {
        placeMarker(event.latlng.lat, event.latlng.lng);
        callback.current({ latitude: event.latlng.lat, longitude: event.latlng.lng });
      });
      observer = new ResizeObserver(() => map.invalidateSize());
      observer.observe(container.current);
      setReady(true);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; observer?.disconnect(); mapRef.current?.remove(); mapRef.current = null; markerRef.current = null; };
  }, [attempt]);

  useEffect(() => {
    if (!ready || !value || !mapRef.current) return;
    if (markerRef.current) markerRef.current.setLatLng([value.latitude, value.longitude]);
    else mapRef.current.fire("click", { latlng: { lat: value.latitude, lng: value.longitude } });
    if (!mapRef.current.getBounds().contains([value.latitude, value.longitude])) mapRef.current.setView([value.latitude, value.longitude], 15);
  }, [value, ready]);

  const locate = () => {
    setGeoError(false);
    if (!navigator.geolocation) { setGeoError(true); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition((position) => {
      onChange({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      mapRef.current?.setView([position.coords.latitude, position.coords.longitude], 15);
      setLocating(false);
    }, () => { setLocating(false); setGeoError(true); }, { timeout: 15000, maximumAge: 60000 });
  };

  return <section className="space-y-2" aria-label={label}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm font-medium inline-flex items-center gap-1"><MapPin className="h-4 w-4" aria-hidden="true" />{label}</span>
      <Button type="button" variant="outline" size="sm" onClick={locate} disabled={!ready || locating}><LocateFixed aria-hidden="true" />{copy.locate}</Button>
    </div>
    <div className="relative">
      <div ref={container} className="gb-location-map h-72 w-full rounded-md border border-border" aria-label={label} />
      {!ready && <div className="absolute inset-0 grid place-content-center bg-muted text-muted-foreground rounded-md">{failed ? <Button type="button" variant="outline" onClick={() => setAttempt((n) => n + 1)}>{copy.retry}</Button> : copy.loading}</div>}
    </div>
    {value && <p className="text-xs text-muted-foreground" aria-live="polite">{value.latitude.toFixed(6)}, {value.longitude.toFixed(6)}</p>}
    {geoError && <p className="text-sm text-destructive" role="alert">{copy.unavailable}</p>}
  </section>;
}