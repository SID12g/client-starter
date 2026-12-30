# client-starter

WebView를 띄우는 Expo 앱과 그 안에서 동작하는 웹의 최소 구성.

| 경로 | 역할 |
| --- | --- |
| `apps/native` | WebView를 띄우는 Expo 앱 |
| `apps/webview` | WebView 안의 웹 (Vite + React + stackflow) |
| `packages/bridge` | native와 webview가 공유하는 메시지 규약 |
| `packages/platform` | 공용 rollup·tsconfig 설정 |

## 실행

```sh
pnpm install
pnpm start:dev   # 웹 개발 서버 (http://localhost:5273)
pnpm ios         # 다른 터미널에서. Android는 pnpm android
```

최초 실행 이후에는 `pnpm start:native`로 Metro만 띄워도 됨.

앱은 Metro와 같은 호스트의 5273 포트를 엶. 다른 주소는 `EXPO_PUBLIC_WEBVIEW_URL`로 지정.
