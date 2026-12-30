import { parseMessage, serializeMessage } from '@packages/bridge';
import React, { useRef } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { WEBVIEW_URL } from '../configs/webview.config';

export default function WebViewScreen() {
  const webViewRef = useRef<WebView<unknown>>(null);

  const onMessage = (event: WebViewMessageEvent) => {
    if (!parseMessage(event.nativeEvent.data)) return;
    webViewRef.current?.postMessage(
      serializeMessage({ action: 'HELLO', message: 'Hello from Native!' }),
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <WebView<unknown>
        ref={webViewRef}
        source={{ uri: WEBVIEW_URL }}
        onMessage={onMessage}
        allowsBackForwardNavigationGestures={false}
        webviewDebuggingEnabled={__DEV__}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
});
