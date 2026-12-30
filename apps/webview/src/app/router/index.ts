import { basicUIPlugin } from '@stackflow/plugin-basic-ui';
import { historySyncPlugin } from '@stackflow/plugin-history-sync';
import { basicRendererPlugin } from '@stackflow/plugin-renderer-basic';
import { stackflow } from '@stackflow/react';

import { stackflowConfig } from './config';

import HomePage from '@pages/Home';

export const { Stack } = stackflow({
  config: stackflowConfig,
  components: { HomeActivity: HomePage },
  plugins: [
    basicRendererPlugin(),
    basicUIPlugin({ theme: 'cupertino' }),
    historySyncPlugin({
      config: stackflowConfig,
      fallbackActivity: () => 'HomeActivity',
    }),
  ],
});
