import React, { useEffect, useRef, useMemo, useState, useImperativeHandle, forwardRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { HiddenGem } from '../../types';
import { generateLeafletHtml, LeafletUserLocation } from './leafletHtml';
import type { RoadRouteResult } from '../../services/routingService';

export interface ResetViewOptions {
  lat?: number;
  lng?: number;
  zoom?: number;
  id?: string;
}

export interface MapLeafletHandle {
  panBy: (x: number, y: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: (options?: ResetViewOptions) => void;
  centerToCoordinates: (lat: number, lng: number, zoom?: number) => void;
  centerToUser: () => void;
  fitAll: () => void;
  fitRoute: () => void;
  focusGem: (id: string) => void;
}

export interface MapLeafletProps {
  gems: HiddenGem[];
  selectedGem: HiddenGem | null;
  onSelectGem: (gem: HiddenGem) => void;
  userLocation?: LeafletUserLocation | null;
  route?: RoadRouteResult | null;
  nearestGemId?: string | null;
  recommendedGemIds?: string[];
  distanceMap?: Record<string, string>;
  mapType?: 'streets' | 'satellite';
  height?: number;
}

export const MapLeaflet = forwardRef<MapLeafletHandle, MapLeafletProps>(
  (
    {
      gems,
      selectedGem,
      onSelectGem,
      userLocation = null,
      route = null,
      nearestGemId = null,
      recommendedGemIds = [],
      distanceMap = {},
      mapType = 'streets',
      height = 340,
    },
    ref
  ) => {
    const iframeRef = useRef<HTMLIFrameElement | null>(null);
    const [initialSelectedId] = useState<string | null>(() => selectedGem?.id ?? null);
    const [initialUserLocation] = useState<LeafletUserLocation | null>(() => userLocation);
    const recKey = recommendedGemIds.join(',');

    const htmlContent = useMemo(
      () =>
        generateLeafletHtml({
          gems,
          selectedGemId: initialSelectedId,
          userLocation: initialUserLocation,
          nearestGemId,
          recommendedGemIds,
          distanceMap,
          mapType,
          center:
            initialUserLocation && typeof initialUserLocation.latitude === 'number'
              ? [initialUserLocation.latitude, initialUserLocation.longitude]
              : [-2.5, 118.0],
          zoom: initialUserLocation ? 9 : 5,
          fitAllOnLoad: true,
        }),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [gems, mapType, nearestGemId, recKey]
    );

    const sendCommand = (type: string, payload?: Record<string, any>) => {
      const msg = { type, ...(payload || {}) };
      try {
        iframeRef.current?.contentWindow?.postMessage(msg, '*');
        (iframeRef.current?.contentWindow as any)?.handleIncomingMapMessage?.(msg);
      } catch {
        // Fallback or ignore
      }
    };

    useImperativeHandle(ref, () => ({
      panBy: (x: number, y: number) => {
        sendCommand('PAN_BY', { x, y });
      },
      zoomIn: () => {
        sendCommand('ZOOM_IN');
      },
      zoomOut: () => {
        sendCommand('ZOOM_OUT');
      },
      resetView: (options?: ResetViewOptions) => {
        sendCommand('RESET_VIEW', options);
      },
      centerToCoordinates: (lat: number, lng: number, zoom = 10) => {
        sendCommand('CENTER_TO', { lat, lng, zoom });
      },
      centerToUser: () => {
        sendCommand('CENTER_USER');
      },
      fitAll: () => {
        sendCommand('FIT_ALL');
      },
      fitRoute: () => {
        sendCommand('FIT_ROUTE');
      },
      focusGem: (id: string) => {
        sendCommand('FOCUS_GEM', { id });
      },
    }));

    useEffect(() => {
      const handleMessage = (event: MessageEvent) => {
        if (event.data && typeof event.data === 'object' && event.data.type === 'SELECT_GEM') {
          const found = gems.find((g) => g.id === event.data.id);
          if (found) {
            onSelectGem(found);
          }
        }
      };

      window.addEventListener('message', handleMessage);
      return () => {
        window.removeEventListener('message', handleMessage);
      };
    }, [gems, onSelectGem]);

    useEffect(() => {
      if (selectedGem && iframeRef.current?.contentWindow) {
        sendCommand('FOCUS_GEM', { id: selectedGem.id });
      }
    }, [selectedGem]);

    useEffect(() => {
      if (userLocation && iframeRef.current?.contentWindow) {
        sendCommand('UPDATE_USER_LOCATION', { location: userLocation });
      }
    }, [userLocation]);

    useEffect(() => {
      if (!iframeRef.current?.contentWindow) return;
      if (route && route.coordinates.length >= 2) {
        sendCommand('DRAW_ROUTE', { route, fitRoute: false });
      } else {
        sendCommand('CLEAR_ROUTE');
      }
    }, [route]);

    const handleIframeLoad = () => {
      if (userLocation) {
        sendCommand('UPDATE_USER_LOCATION', { location: userLocation });
      }
      if (route && route.coordinates.length >= 2) {
        sendCommand('DRAW_ROUTE', { route, fitRoute: false });
      }
    };

    return (
      <View style={[styles.container, { height }]}>
        <iframe
          ref={iframeRef}
          srcDoc={htmlContent}
          onLoad={handleIframeLoad}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            borderRadius: 20,
          }}
          title="Hidden Gems Map Web"
        />
      </View>
    );
  }
);

MapLeaflet.displayName = 'MapLeaflet';

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
  },
});

export default MapLeaflet;
