import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { Stack } from '@app/router';

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Stack />
    </QueryClientProvider>
  );
}
