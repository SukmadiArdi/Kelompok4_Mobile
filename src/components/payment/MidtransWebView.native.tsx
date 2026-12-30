import React from 'react';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Spacing, Typography } from '../../constants/Theme';
import { useAppTheme } from '../../hooks/useAppTheme';
import { MIDTRANS_FINISH_URL } from '../../services/midtransService';

export interface MidtransWebViewProps {
  redirectUrl: string;
  onFinishCallback: () => void;
}

const EXTERNAL_APP_SCHEMES = [
  'gojek://',
  'shopeeid://',
  'dana://',
  'ovo://',
  'linkaja://',
  'intent://',
  'tel:',
  'mailto:',
];

function isFinishRedirect(url: string): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  return (
    lower.startsWith(MIDTRANS_FINISH_URL.toLowerCase()) ||
    lower.includes('lokaltrip.app/payment/finish') ||
    (lower.includes('order_id=') &&
      (lower.includes('transaction_status=settlement') ||
        lower.includes('transaction_status=capture') ||
        lower.includes('transaction_status=pending') ||
        lower.includes('status_code=200')))
  );
}

export const MidtransWebView: React.FC<MidtransWebViewProps> = ({
  redirectUrl,
  onFinishCallback,
}) => {
  const { colors: Colors } = useAppTheme();
  const hasTriggeredFinish = React.useRef(false);

  const triggerFinishOnce = () => {
    if (hasTriggeredFinish.current) return;
    hasTriggeredFinish.current = true;
    onFinishCallback();
  };

  const handleShouldStartLoad = (request: { url: string }) => {
    const url = request.url || '';

    if (isFinishRedirect(url)) {
      triggerFinishOnce();
      return false;
    }

    const isExternal = EXTERNAL_APP_SCHEMES.some((scheme) =>
      url.toLowerCase().startsWith(scheme)
    );
    if (isExternal) {
      Linking.openURL(url).catch(() => {});
      return false;
    }

    return true;
  };

  const handleNavigationStateChange = (navState: { url?: string }) => {
    if (isFinishRedirect(navState.url || '')) {
      triggerFinishOnce();
    }
  };

  return (
    <View style={styles.container}>
      <WebView
        source={{ uri: redirectUrl }}
        onShouldStartLoadWithRequest={handleShouldStartLoad}
        onNavigationStateChange={handleNavigationStateChange}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        renderLoading={() => (
          <View style={[styles.loaderOverlay, { backgroundColor: Colors.background }]}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={[styles.loaderText, { color: Colors.textSecondary }]}>
              Memuat halaman pembayaran Midtrans...
            </Text>
          </View>
        )}
        style={styles.webview}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
  loaderOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.ms,
    padding: Spacing.lg,
  },
  loaderText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
  },
});

export default MidtransWebView;
