import React, { useEffect, useRef, useMemo, useImperativeHandle, forwardRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { HiddenGem } from '../../types';
import { generateLeafletHtml, LeafletUserLocation } from './leafletHtml';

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
  focusGem: (id: string) => void;
}

export interface MapLeafletProps {
  gems: HiddenGem[];
  selectedGem: HiddenGem | null;
  onSelectGem: (gem: HiddenGem) => void;
  userLocation?: LeafletUserLocation | null;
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
      nearestGemId = null,
      recommendedGemIds = [],
      distanceMap = {},
      mapType = 'streets',
      height = 340,
    },
    ref
  ) => {
    const webViewRef = useRef<WebView | null>(null);
    const initialSelectedIdRef = useRef<string | null>(selectedGem?.id ?? null);

    const userLat = userLocation?.latitude ?? null;
    const userLng = userLocation?.longitude ?? null;
    const userAcc = userLocation?.accuracy ?? null;
    const userAddr = userLocation?.address ?? null;
    const recKey = recommendedGemIds.join(',');
    const distKey = JSON.stringify(distanceMap);

    const htmlContent = useMemo(
      () =>
        generateLeafletHtml({
          gems,
          selectedGemId: initialSelectedIdRef.current,
          userLocation:
            userLat !== null && userLng !== null
              ? {
                  latitude: userLat,
                  longitude: userLng,
                  accuracy: userAcc,
                  address: userAddr,
                }
              : null,
          nearestGemId,
          recommendedGemIds,
          distanceMap,
          mapType,
          center:
            userLat !== null && userLng !== null
              ? [userLat, userLng]
              : [-2.5, 118.0],
          zoom: userLat !== null && userLng !== null ? 9 : 5,
          fitAllOnLoad: true,
        }),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [gems, mapType, userLat, userLng, userAcc, userAddr, nearestGemId, recKey, distKey]
    );

    const sendCommand = (type: string, payload?: Record<string, any>) => {
      const msg = { type, ...(payload || {}) };
      const jsonStr = JSON.stringify(msg);
      webViewRef.current?.postMessage(jsonStr);
      const jsCode = `
        if (typeof window.handleIncomingMapMessage === 'function') {
          window.handleIncomingMapMessage(${jsonStr});
        }
        true;
      `;
      (webViewRef.current as any)?.injectJavaScript(jsCode);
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
      focusGem: (id: string) => {
        sendCommand('FOCUS_GEM', { id });
      },
    }));

    const handleMessage = (event: { nativeEvent: { data: string } }) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (data.type === 'SELECT_GEM') {
          const found = gems.find((g) => g.id === data.id);
          if (found) {
            onSelectGem(found);
          }
        }
      } catch {
        // Ignore parse error
      }
    };

    useEffect(() => {
      if (selectedGem && webViewRef.current) {
        sendCommand('FOCUS_GEM', { id: selectedGem.id });
      }
    }, [selectedGem]);

    return (
      <View style={[styles.container, { height }]}>
        <WebView
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: htmlContent }}
          onMessage={handleMessage}
          style={styles.webView}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          scrollEnabled={true}
          nestedScrollEnabled={true}
          overScrollMode="never"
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
  webView: {
    width: '100%',
    height: '100%',
    backgroundColor: '#E2E8F0',
  },
});

export default MapLeaflet;
