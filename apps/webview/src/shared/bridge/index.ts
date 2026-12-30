import {
  parseMessage,
  serializeMessage,
  type BridgeMessage,
} from '@packages/bridge';

export const isInApp = () => Boolean(window.ReactNativeWebView);

export const sendToNative = (message: BridgeMessage) =>
  window.ReactNativeWebView?.postMessage(serializeMessage(message));

export const subscribeNative = (handler: (message: BridgeMessage) => void) => {
  // Android는 document, iOS는 window에서 message 이벤트 발생
  const target: EventTarget = /Android/i.test(navigator.userAgent)
    ? document
    : window;
  const listener = (event: Event) => {
    const message = parseMessage((event as MessageEvent).data);
    if (message) handler(message);
  };
  target.addEventListener('message', listener);
  return () => target.removeEventListener('message', listener);
};
