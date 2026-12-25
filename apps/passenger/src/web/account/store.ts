import { passengerProfile } from '@drop/shared';

export type PayMethod = { id: string; label: string; kind: 'cash' | 'card'; last4?: string };
export type SavedPlace = { id: string; label: string; placeId: string; name: string };
export type Contact = { id: string; name: string; phone: string };
export type FamilyMember = { id: string; name: string; status: 'invited' | 'joined' };

export type AccountData = {
  name: string;
  phone: string;
  email: string;
  photo: string | null;
  verified: 'none' | 'pending' | 'demo';
  methods: PayMethod[];
  defaultPayId: string;
  contacts: Contact[];
  shareTrip: boolean;
  safetyTips: boolean;
  places: SavedPlace[];
  tripUpdates: boolean;
  safetyAlerts: boolean;
  promos: boolean;
  language: 'en' | 'pcm';
  appearance: 'light';
  appliedPromo: string | null;
  family: FamilyMember[];
  familyPay: boolean;
  workName: string;
  workEmail: string;
  workPay: boolean;
};

const KEY = 'drop.account.v1';

export function defaultAccount(): AccountData {
  return {
    name: passengerProfile.name,
    phone: '0803 000 2194',
    email: '',
    photo: null,
    verified: 'none',
    methods: [{ id: 'cash', label: 'Cash', kind: 'cash' }],
    defaultPayId: 'cash',
    contacts: [],
    shareTrip: true,
    safetyTips: true,
    places: [],
    tripUpdates: true,
    safetyAlerts: true,
    promos: false,
    language: 'en',
    appearance: 'light',
    appliedPromo: null,
    family: [],
    familyPay: false,
    workName: '',
    workEmail: '',
    workPay: false,
  };
}

export function loadAccount(): AccountData {
  const base = defaultAccount();
  try {
    if (typeof localStorage === 'undefined') return base;
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    return { ...base, ...(JSON.parse(raw) as Partial<AccountData>) };
  } catch {
    return base;
  }
}

export function saveAccount(data: AccountData): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Private mode can throw. The screen keeps the in-memory copy.
  }
}
