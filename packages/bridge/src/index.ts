import { z } from 'zod';

export const bridgeMessageSchema = z.object({
  action: z.literal('HELLO'),
  message: z.string(),
});

export type BridgeMessage = z.infer<typeof bridgeMessageSchema>;

export const serializeMessage = (message: BridgeMessage): string =>
  JSON.stringify(message);

export const parseMessage = (raw: unknown): BridgeMessage | null => {
  if (typeof raw !== 'string') return null;
  try {
    return bridgeMessageSchema.safeParse(JSON.parse(raw)).data ?? null;
  } catch {
    return null;
  }
};
