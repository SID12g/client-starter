import styled from '@emotion/styled';
import { AppScreen } from '@stackflow/plugin-basic-ui';
import { useEffect, useState } from 'react';

import { isInApp, sendToNative, subscribeNative } from '@shared/bridge';

export default function HomePage() {
  const [reply, setReply] = useState('');

  useEffect(() => subscribeNative(({ message }) => setReply(message)), []);

  return (
    <AppScreen>
      <Container>
        <h1>Hello World</h1>
        <button
          disabled={!isInApp()}
          onClick={() =>
            sendToNative({ action: 'HELLO', message: 'Hello from Webview!' })
          }
        >
          Native에 인사하기
        </button>
        <p>{reply}</p>
      </Container>
    </AppScreen>
  );
}

const Container = styled.main`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
`;
