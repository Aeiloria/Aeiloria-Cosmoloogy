import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  MapCameraChangedEvent,
  MapCameraProps,
  MapMouseEvent,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Compass,
  Download,
  ExternalLink,
  LocateFixed,
  MapPin,
  Search,
  Trash2,
} from 'lucide-react';
import {
  AEILORIA_COSMOS_PLANETS,
  getCosmosPlanetById,
} from './aeiloriaCosmos';
import { PlanetInspectorCard } from './PlanetInspectorCard';
import { PlateId } from '../data/atlasData';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';

type MapTypeOption = 'roadmap' | 'terrain' | 'hybrid' | 'satellite';

interface EarthRelayPin {
  id: string;
  title: string;
  address?: string;
  googleMapsURI?: string;
  position: { lat: number; lng: number };
  linkedPlanetId: string;
  source: 'places' | 'map-click' | 'geolocation';
}

interface EarthRelayMapProps {
  onFocusPlanet3D: (planetId: string) => void;
  onJumpPlate: (plate: PlateId, nodeId?: string) => void;
}

const GOOGLE_MAPS_API_KEY = (
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined
)?.trim();

const INITIAL_CAMERA: MapCameraProps = {
  center: { lat: 20, lng: 0 },
  zoom: 2,
};

const MAP_TYPES: Array<{ id: MapTypeOption; label: string }> = [
  { id: 'terrain', label: 'Terrain' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'satellite', label: 'Satellite' },
];

const EARTH_RELAY_STORAGE_KEY = 'aeiloria_earth_relay_pins_v1';

function isSafeHttpUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function loadSavedPins(): EarthRelayPin[] {
  try {
    const raw = window.localStorage.getItem(EARTH_RELAY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validPins: EarthRelayPin[] = [];
    for (const item of parsed) {
      if (
        !item ||
        typeof item !== 'object' ||
        typeof item.id !== 'string' ||
        typeof item.title !== 'string' ||
        typeof item.linkedPlanetId !== 'string' ||
        !item.position ||
        typeof item.position.lat !== 'number' ||
        typeof item.position.lng !== 'number' ||
        !Number.isFinite(item.position.lat) ||
        !Number.isFinite(item.position.lng) ||
        item.position.lat < -90 ||
        item.position.lat > 90 ||
        item.position.lng < -180 ||
        item.position.lng > 180
      ) {
        continue;
      }
      const source: EarthRelayPin['source'] =
        item.source === 'places' || item.source === 'geolocation' || item.source === 'map-click'
          ? item.source
          : 'map-click';
      validPins.push({
        id: item.id,
        title: item.title,
        address: typeof item.address === 'string' ? item.address : undefined,
        googleMapsURI: isSafeHttpUrl(item.googleMapsURI) ? item.googleMapsURI : undefined,
        position: { lat: item.position.lat, lng: item.position.lng },
        linkedPlanetId: item.linkedPlanetId,
        source,
      });
    }
    return validPins;
  } catch {
    return [];
  }
}

function isQuotaRejection(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('QuotaExceeded') ||
    msg.includes('OverQuotaMapError') ||
    msg.includes('429')
  );
}

interface EarthRelayInnerProps extends EarthRelayMapProps {
  selectedPlanetId: string;
  onSelectPlanet: (planetId: string) => void;
}

function EarthRelayInner({
  selectedPlanetId,
  onSelectPlanet,
  onFocusPlanet3D,
  onJumpPlate,
}: EarthRelayInnerProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const apiStatus = useApiLoadingStatus();

  const [cameraProps, setCameraProps] = useState<MapCameraProps>(INITIAL_CAMERA);
  const [mapType, setMapType] = useState<MapTypeOption>('terrain');
  const [searchInput, setSearchInput] = useState('');
  const [searchBusy, setSearchBusy] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [pins, setPins] = useState<EarthRelayPin[]>(() => loadSavedPins());
  const [activePinId, setActivePinId] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(EARTH_RELAY_STORAGE_KEY, JSON.stringify(pins));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [pins]);

  const { suggestions, isLoading, errorMessage, resetSession } =
    useAutocompleteSuggestions(searchInput);

  useEffect(() => {
    if (apiStatus === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [apiStatus]);

  const activePin = useMemo(
    () => pins.find((pin) => pin.id === activePinId) ?? null,
    [pins, activePinId]
  );

  const activePlanet = useMemo(
    () => getCosmosPlanetById(selectedPlanetId) ?? AEILORIA_COSMOS_PLANETS[0],
    [selectedPlanetId]
  );

  const handleCameraChange = useCallback((ev: MapCameraChangedEvent) => {
    setCameraProps(ev.detail);
  }, []);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      setSearchBusy(true);
      setGeoStatus(null);
      try {
        // Modern Places API (New): toPlace() + fetchFields() with JS SDK field casing
        // Reference: https://developers.google.com/maps/documentation/javascript/place-class-data-fields?utm_campaign=gmp_mcp_codeassist_v1_aistudio
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: [
            'displayName',
            'formattedAddress',
            'location',
            'viewport',
            'googleMapsURI',
          ],
        });

        const loc = place.location;
        if (!loc) {
          setGeoStatus('Selected place did not include geographic coordinates.');
          resetSession();
          return;
        }

        const position = { lat: loc.lat(), lng: loc.lng() };
        const pinId = `relay-${Date.now()}`;
        const nextPin: EarthRelayPin = {
          id: pinId,
          title:
            place.displayName ||
            suggestion.placePrediction.text.text ||
            'Earth Relay Point',
          address: place.formattedAddress || undefined,
          googleMapsURI: isSafeHttpUrl(place.googleMapsURI)
            ? place.googleMapsURI
            : undefined,
          position,
          linkedPlanetId: selectedPlanetId,
          source: 'places',
        };

        setPins((prev) => [nextPin, ...prev]);
        setActivePinId(pinId);
        setSearchInput('');
        resetSession();

        if (map && place.viewport) {
          map.fitBounds(place.viewport);
        } else {
          setCameraProps({ center: position, zoom: 12 });
        }
      } catch (err) {
        if (isQuotaRejection(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setGeoStatus('Google Maps Platform quota reached while loading place details.');
        } else {
          setGeoStatus('Unable to load place details. Please try another search.');
        }
      } finally {
        setSearchBusy(false);
      }
    },
    [placesLib, selectedPlanetId, map, resetSession]
  );

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      const latLng = ev.detail.latLng;
      if (!latLng) return;
      const position = { lat: latLng.lat, lng: latLng.lng };
      const pinId = `relay-${Date.now()}`;
      const nextPin: EarthRelayPin = {
        id: pinId,
        title: `Earth Relay (${position.lat.toFixed(3)}, ${position.lng.toFixed(3)})`,
        position,
        linkedPlanetId: selectedPlanetId,
        source: 'map-click',
      };
      setPins((prev) => [nextPin, ...prev]);
      setActivePinId(pinId);
      setGeoStatus(null);
    },
    [selectedPlanetId]
  );

  const handleUseMyLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoStatus('Geolocation is not supported in this browser.');
      return;
    }
    setGeoStatus('Requesting one-time location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const position = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        const pinId = `relay-geo-${Date.now()}`;
        const nextPin: EarthRelayPin = {
          id: pinId,
          title: 'Current Earth Relay Anchor',
          position,
          linkedPlanetId: selectedPlanetId,
          source: 'geolocation',
        };
        setPins((prev) => [nextPin, ...prev]);
        setActivePinId(pinId);
        setCameraProps({ center: position, zoom: 11 });
        setGeoStatus(null);
      },
      () => {
        setGeoStatus('Location permission declined or unavailable.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }, [selectedPlanetId]);

  const handleFocusPin = useCallback(
    (pin: EarthRelayPin) => {
      setActivePinId(pin.id);
      onSelectPlanet(pin.linkedPlanetId);
      setCameraProps({ center: pin.position, zoom: Math.max(cameraProps.zoom ?? 10, 10) });
    },
    [cameraProps.zoom, onSelectPlanet]
  );

  const handleRemovePin = useCallback(
    (pinId: string) => {
      setPins((prev) => prev.filter((p) => p.id !== pinId));
      if (activePinId === pinId) {
        setActivePinId(null);
      }
    },
    [activePinId]
  );

  const handleClearPins = useCallback(() => {
    setPins([]);
    setActivePinId(null);
  }, []);

  const handleExportPinsJson = useCallback(() => {
    if (pins.length === 0) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      relayLayer: 'felix.null · Earth ↔ Aeiloria Relay',
      pins,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'aeiloria-earth-relay-pins.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [pins]);

  const handleRebindActivePin = useCallback(
    (nextPlanetId: string) => {
      onSelectPlanet(nextPlanetId);
      if (!activePinId) return;
      setPins((prev) =>
        prev.map((pin) =>
          pin.id === activePinId ? { ...pin, linkedPlanetId: nextPlanetId } : pin
        )
      );
    },
    [activePinId, onSelectPlanet]
  );

  return (
    <main className="flex-1 flex flex-col lg:flex-row min-h-0 bg-[#F8F9FA]">
      {/* Left Interactive Google Maps Canvas (Flex Height Avoiding Quota Banner Overflow) */}
      <div className="relative flex-1 min-h-[520px] flex flex-col">
        {/* Top Floating Search & Map Controls Bar */}
        <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
          {/* Places API (New) Autocomplete Search */}
          <div className="w-full sm:w-96 pointer-events-auto">
            <div className="bg-[#FFFFFF] border border-[#dce5e1] rounded-md shadow-md">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#526e65] absolute left-3 pointer-events-none" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search Earth locations via Places API (New)..."
                  aria-label="Search Earth Relay location"
                  className="w-full pl-9 pr-3 py-2 text-xs text-[#144338] placeholder:text-[#7a9289] bg-transparent rounded-md focus:outline-none"
                />
                {(isLoading || searchBusy) && (
                  <span className="pr-3 text-[10px] font-mono text-[#7c6318] whitespace-nowrap">
                    Searching…
                  </span>
                )}
              </div>

              {suggestions.length > 0 && (
                <ul
                  role="listbox"
                  className="border-t border-[#ebf1ee] divide-y divide-[#ebf1ee] max-h-60 overflow-y-auto"
                >
                  {suggestions.map((suggestion, idx) => {
                    const label = suggestion.placePrediction?.text.text;
                    if (!label) return null;
                    return (
                      <li key={`${label}-${idx}`}>
                        <button
                          type="button"
                          onClick={() => handleSelectSuggestion(suggestion)}
                          className="w-full text-left px-3 py-2 text-xs text-[#144338] hover:bg-[#edf5f2] transition-colors flex items-start gap-2 cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5 text-[#7c6318] shrink-0 mt-0.5" />
                          <span className="leading-snug">{label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {(errorMessage || geoStatus) && (
                <div className="px-3 py-1.5 border-t border-[#ebf1ee] text-[11px] text-[#7c6318] bg-[#F8F9FA] rounded-b-md">
                  {errorMessage || geoStatus}
                </div>
              )}
            </div>
          </div>

          {/* Map Type Switcher + Explicit User-Consented Geolocation */}
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            <div className="inline-flex items-center bg-[#FFFFFF] border border-[#dce5e1] rounded-md p-0.5 shadow-md">
              {MAP_TYPES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setMapType(option.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    mapType === option.id
                      ? 'bg-[#145244] text-[#F8F9FA]'
                      : 'text-[#3d5950] hover:text-[#144338]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleUseMyLocation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FFFFFF] text-[#144338] border border-[#dce5e1] rounded-md shadow-md hover:border-[#144338] transition-colors cursor-pointer"
            >
              <LocateFixed className="w-3.5 h-3.5 text-[#7c6318]" />
              <span>Locate Me</span>
            </button>
          </div>
        </div>

        {/* Google Maps Platform Map Component (CF2, CF5, CF9, Attribution Override) */}
        <div className="w-full h-full flex-1 min-h-[520px]">
          <GoogleMap
            {...cameraProps}
            mapId="DEMO_MAP_ID"
            mapTypeId={mapType}
            onCameraChanged={handleCameraChange}
            onClick={handleMapClick}
            gestureHandling="greedy"
            disableDefaultUI={false}
            mapTypeControl={false}
            streetViewControl={false}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            className="w-full h-full"
          >
            {pins.map((pin) => {
              const linked =
                getCosmosPlanetById(pin.linkedPlanetId) ?? AEILORIA_COSMOS_PLANETS[0];
              const isSelected = pin.id === activePinId;
              return (
                <AdvancedMarker
                  key={pin.id}
                  position={pin.position}
                  title={`${pin.title} · Linked to ${linked.id} ${linked.name}`}
                  onClick={() => {
                    setActivePinId(pin.id);
                    onSelectPlanet(pin.linkedPlanetId);
                  }}
                >
                  <Pin
                    background={isSelected ? '#d4af37' : '#145244'}
                    borderColor={isSelected ? '#145244' : '#d4af37'}
                    glyphColor={isSelected ? '#144338' : '#F8F9FA'}
                    scale={isSelected ? 1.2 : 1.0}
                  />
                </AdvancedMarker>
              );
            })}

            {activePin && (
              <InfoWindow
                position={activePin.position}
                onCloseClick={() => setActivePinId(null)}
              >
                <div className="max-w-xs p-1 text-[#144338]">
                  <div className="font-serif text-sm font-semibold leading-snug">
                    {activePin.title}
                  </div>
                  {activePin.address && (
                    <div className="text-[11px] text-[#3d5950] mt-0.5 leading-snug">
                      {activePin.address}
                    </div>
                  )}
                  <div className="text-[11px] font-mono text-[#526e65] mt-1 tabular-nums">
                    {activePin.position.lat.toFixed(4)}, {activePin.position.lng.toFixed(4)}
                  </div>
                  <div className="text-[11px] font-medium text-[#7c6318] mt-1">
                    Linked Planet: {activePlanet.id} · {activePlanet.name} ({activePlanet.starGateAnchor})
                  </div>
                  {isSafeHttpUrl(activePin.googleMapsURI) && (
                    <a
                      href={activePin.googleMapsURI}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#144338] underline mt-1.5"
                    >
                      <span>Open in Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        </div>

        {/* Bottom Subtle Cartographic Prompt Bar */}
        <div className="px-4 py-2 bg-[#FFFFFF] border-t border-[#dce5e1] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#3d5950]">
          <span className="inline-flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#7c6318]" />
            <span>
              Search any real-world location or click the map to pin an Earth Relay beacon linked to{' '}
              <strong className="text-[#144338]">
                {activePlanet.id} · {activePlanet.name}
              </strong>
              .
            </span>
          </span>
          <a
            href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#526e65] hover:text-[#144338] underline whitespace-nowrap"
          >
            Google Maps Terms
          </a>
        </div>
      </div>

      {/* Right Archival Inspector Rail: Active Earth Relay Beacons + PlanetInspectorCard */}
      <aside className="w-full lg:w-[400px] xl:w-[420px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#dce5e1] bg-[#F8F9FA] overflow-y-auto lg:max-h-[calc(100vh-61px)] p-4 flex flex-col gap-4">
        <div className="bg-[#FFFFFF] border border-[#dce5e1] rounded-md p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#7c6318]">
                felix.null · Earth ↔ Aeiloria Relay
              </p>
              <h1 className="font-serif text-lg font-semibold text-[#144338] leading-tight">
                Earth Relay Anchor Pins
              </h1>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-xs font-mono font-semibold text-[#526e65] tabular-nums">
                {pins.length} pinned
              </span>
              {pins.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleExportPinsJson}
                    title="Export pinned Earth Relay beacons as JSON"
                    aria-label="Export Earth Relay pins as JSON"
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-[#dce5e1] bg-[#F8F9FA] text-[#144338] hover:border-[#145244] transition-colors cursor-pointer"
                  >
                    <Download className="w-3 h-3 text-[#7c6318]" />
                    <span>JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearPins}
                    title="Clear all saved Earth Relay pins"
                    aria-label="Clear all Earth Relay pins"
                    className="px-2 py-1 text-[11px] font-medium rounded border border-[#dce5e1] bg-[#F8F9FA] text-[#526e65] hover:border-[#145244] hover:text-[#144338] transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                </>
              )}
            </div>
          </div>

          {pins.length === 0 ? (
            <p className="text-xs text-[#48665c] leading-relaxed">
              No Earth Relay beacons pinned yet. Use the search bar above to find any real-world place via Places API (New), click anywhere on the map, or click <strong>Locate Me</strong> to place a beacon and pair it with an Aeiloria planet below.
            </p>
          ) : (
            <ul className="divide-y divide-[#ebf1ee] max-h-44 overflow-y-auto -mx-1 px-1">
              {pins.map((pin) => {
                const linked =
                  getCosmosPlanetById(pin.linkedPlanetId) ?? AEILORIA_COSMOS_PLANETS[0];
                const isSelected = pin.id === activePinId;
                return (
                  <li
                    key={pin.id}
                    className={`py-2 flex items-start justify-between gap-2 rounded px-1.5 transition-colors ${
                      isSelected ? 'bg-[#edf5f2]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleFocusPin(pin)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-[#144338] truncate">
                        {pin.title}
                      </div>
                      <div className="text-[11px] font-mono text-[#7c6318] mt-0.5">
                        {linked.id} · {linked.name} ({linked.starGateAnchor})
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemovePin(pin.id)}
                      aria-label={`Remove ${pin.title}`}
                      className="p-1 text-[#526e65] hover:text-[#144338] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <PlanetInspectorCard
          planets={AEILORIA_COSMOS_PLANETS}
          selectedPlanetId={selectedPlanetId}
          onSelectPlanet={handleRebindActivePin}
          theme="light"
          showAIDashboard
          onFocusGalaxy={onFocusPlanet3D}
          onOpenPlate={onJumpPlate}
        />
      </aside>
    </main>
  );
}

export function EarthRelayMap({
  onFocusPlanet3D,
  onJumpPlate,
}: EarthRelayMapProps) {
  const [selectedPlanetId, setSelectedPlanetId] = useState<string>('P13');

  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <main className="flex-1 flex items-center justify-center bg-[#F8F9FA] p-6">
        <div className="max-w-md bg-[#FFFFFF] border border-[#dce5e1] rounded-md p-6 text-center space-y-2">
          <h1 className="font-serif text-xl font-semibold text-[#144338]">
            Earth Relay Map Unavailable
          </h1>
          <p className="text-xs text-[#3d5950] leading-relaxed">
            The Google Maps Platform API key environment secret (<code>VITE_GOOGLE_MAPS_API_KEY</code>) is not configured yet. Enable Google Maps in AI Studio settings and reload the preview to activate the live Earth Relay map.
          </p>
        </div>
      </main>
    );
  }

  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      libraries={['places', 'marker']}
      language="en"
      region="US"
    >
      <EarthRelayInner
        selectedPlanetId={selectedPlanetId}
        onSelectPlanet={setSelectedPlanetId}
        onFocusPlanet3D={onFocusPlanet3D}
        onJumpPlate={onJumpPlate}
      />
    </APIProvider>
  );
}
