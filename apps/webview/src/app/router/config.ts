import { defineConfig } from '@stackflow/config';

declare module '@stackflow/config' {
  interface Register {
    HomeActivity: Record<string, never>;
  }
}

export const stackflowConfig = defineConfig({
  transitionDuration: 350,
  initialActivity: () => 'HomeActivity',
  activities: [{ name: 'HomeActivity', route: '/' }],
});
