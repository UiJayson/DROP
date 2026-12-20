import type { DropSupabase } from './supabase';

type RpcResult = { data: unknown; error: { message: string } | null };

/** In-memory stand-in for service-boundary tests. This is not a database or RLS proof. */
export function mockDropClient(handlers: {
  rpc?: (name: string, args: Record<string, unknown>) => Promise<RpcResult> | RpcResult;
  from?: (table: string) => unknown;
  getUser?: () => Promise<{ data: { user: { id: string } | null } }>;
  invoke?: (name: string, options?: { body?: unknown }) => Promise<RpcResult>;
}): DropSupabase {
  return {
    rpc: async (name: string, args: Record<string, unknown> = {}) => {
      if (!handlers.rpc) {
        return { data: null, error: { message: `No mock for ${name}` } };
      }
      return handlers.rpc(name, args);
    },
    from: (table: string) => {
      if (!handlers.from) {
        throw new Error(`No mock table for ${table}`);
      }
      return handlers.from(table);
    },
    auth: {
      getUser: async () =>
        handlers.getUser ? handlers.getUser() : { data: { user: null }, error: null },
    },
    functions: {
      invoke: async (name: string, options?: { body?: unknown }) => {
        if (!handlers.invoke) {
          return { data: null, error: { message: `No mock for ${name}` } };
        }
        return handlers.invoke(name, options);
      },
    },
  } as unknown as DropSupabase;
}
