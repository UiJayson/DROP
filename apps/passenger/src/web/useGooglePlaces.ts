import { serviceZoneFor, type Place } from '@drop/shared';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { useEffect, useRef, useState } from 'react';

import { rememberPlace } from '../v2/place-catalog';

const DEBOUNCE_MS = 280;

function distanceM(from: { lat: number; lng: number }, to: { lat: number; lng: number }): number {
  const rad = (value: number) => (value * Math.PI) / 180;
  const dLat = rad(to.lat - from.lat);
  const dLng = rad(to.lng - from.lng);
  const lat1 = rad(from.lat);
  const lat2 = rad(to.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h))));
}

type PlacePredictionLike = {
  placeId?: string;
  text: { text: string };
  mainText?: { text: string } | null;
  secondaryText?: { text: string } | null;
  toPlace: () => {
    fetchFields: (request: { fields: string[] }) => Promise<unknown>;
    location?: { lat: () => number; lng: () => number } | null;
    displayName?: string | null;
    formattedAddress?: string | null;
  };
};

type Prediction = {
  id: string;
  name: string;
  detail: string;
  prediction: PlacePredictionLike;
};

export function useGooglePlaces(
  query: string,
  bias: { lat: number; lng: number },
  enabled: boolean,
) {
  const placesLib = useMapsLibrary('places');
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const tokenRef = useRef<object | null>(null);
  const predictionsRef = useRef(new Map<string, PlacePredictionLike>());

  const ready = enabled && Boolean(placesLib) && query.trim().length >= 3;

  useEffect(() => {
    if (!ready || !placesLib) {
      return undefined;
    }
    const handle = setTimeout(() => {
      void (async () => {
        try {
          if (!tokenRef.current) {
            tokenRef.current = new placesLib.AutocompleteSessionToken();
          }
          const { suggestions: rows } =
            await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
              input: query.trim(),
              sessionToken: tokenRef.current,
              includedRegionCodes: ['ng'],
              locationBias: {
                center: { lat: bias.lat, lng: bias.lng },
                radius: 20000,
              },
            });
          const next: Prediction[] = [];
          predictionsRef.current = new Map();
          for (const row of rows) {
            const prediction = row.placePrediction as PlacePredictionLike | undefined;
            if (!prediction?.placeId) {
              continue;
            }
            const id = `g:${prediction.placeId}`;
            predictionsRef.current.set(id, prediction);
            next.push({
              id,
              name: prediction.mainText?.text ?? prediction.text.text,
              detail: prediction.secondaryText?.text ?? 'Google Maps',
              prediction,
            });
          }
          setSuggestions(
            next.map((item) => ({
              id: item.id,
              name: item.name,
              detail: item.detail,
              distanceM: 0,
              lat: bias.lat,
              lng: bias.lng,
              recent: false,
              restricted: false,
            })),
          );
        } catch {
          setSuggestions([]);
        }
      })();
    }, DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [bias.lat, bias.lng, placesLib, query, ready]);

  async function resolvePlace(id: string): Promise<Place | null> {
    const prediction = predictionsRef.current.get(id);
    if (!prediction) {
      return null;
    }
    try {
      const place = prediction.toPlace();
      await place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] });
      const location = place.location;
      if (!location) {
        return null;
      }
      const lat = location.lat();
      const lng = location.lng();
      const resolved: Place = {
        id,
        name: place.displayName ?? prediction.mainText?.text ?? 'Destination',
        detail: place.formattedAddress ?? prediction.secondaryText?.text ?? 'Google Maps',
        distanceM: distanceM(bias, { lat, lng }),
        lat,
        lng,
        recent: false,
        restricted: !serviceZoneFor({ lat, lng }),
      };
      rememberPlace(resolved);
      tokenRef.current = null;
      return resolved;
    } catch {
      return null;
    }
  }

  return {
    suggestions: ready ? suggestions : [],
    resolvePlace,
    live: Boolean(enabled && placesLib),
  };
}
