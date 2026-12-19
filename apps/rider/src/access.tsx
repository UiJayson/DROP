import { emptyRiderEarnings, type RiderEarnings } from '@drop/shared';
import { createContext, useContext, type ReactNode } from 'react';

type RiderAccess = {
  banner: string | null;
  live: boolean;
  changeOnline: (online: boolean, seats?: number) => Promise<string | null>;
  changeSeats: (online: boolean, seats: number) => Promise<string | null>;
  loadEarnings: () => Promise<RiderEarnings>;
  signOut: () => void;
};

const RiderAccessContext = createContext<RiderAccess>({
  banner: null,
  live: false,
  changeOnline: async () => null,
  changeSeats: async () => null,
  loadEarnings: async () => emptyRiderEarnings,
  signOut: () => undefined,
});

export function RiderAccessProvider({
  value,
  children,
}: {
  value: RiderAccess;
  children: ReactNode;
}) {
  return <RiderAccessContext.Provider value={value}>{children}</RiderAccessContext.Provider>;
}

export function useRiderAccess(): RiderAccess {
  return useContext(RiderAccessContext);
}
