/**
 * Realistic Lagos sample records for the web-first demo.
 * Nothing here is a live rider, passenger, trip, payment, or SMS.
 *
 * Future API seam: replace these arrays with Supabase reads
 * (`listAdminTrips`, rider board, passenger history) behind the same shapes.
 */

export type MockTripStatus = 'matching' | 'arriving' | 'ontrip' | 'completed' | 'cancelled';

export type MockTrip = {
  id: string;
  passenger: string;
  rider: string;
  plate: string;
  pickup: string;
  dropoff: string;
  fareKobo: number;
  status: MockTripStatus;
  when: string;
};

export type MockRiderStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type MockRider = {
  id: string;
  name: string;
  phoneMasked: string;
  plate: string;
  colour: string;
  zone: string;
  status: MockRiderStatus;
  online: boolean;
  documents: { id: string; label: string; state: 'submitted' | 'missing' | 'approved' }[];
  note: string;
};

export type MockPassenger = {
  id: string;
  name: string;
  phoneMasked: string;
  trips: number;
  status: 'active' | 'flagged';
};

export type MockZone = {
  id: string;
  name: string;
  active: boolean;
  minKobo: number;
  perKmKobo: number;
};

export type MockReport = {
  id: string;
  category: string;
  tripId: string;
  from: string;
  status: 'open' | 'reviewing' | 'closed';
  details: string;
};

export type MockRequest = {
  id: string;
  passenger: string;
  pickup: string;
  dropoff: string;
  offerKobo: number;
  km: number;
  etaMin: number;
};

export const mockTrips: MockTrip[] = [
  {
    id: 'trip-live-1',
    passenger: 'Ada Okafor',
    rider: 'Chinedu Bello',
    plate: 'KJA-214-AA',
    pickup: 'Allen Avenue',
    dropoff: 'Ikeja City Mall',
    fareKobo: 80_000,
    status: 'arriving',
    when: 'Now',
  },
  {
    id: 'trip-live-2',
    passenger: 'Tunde Bakare',
    rider: 'Ngozi Eze',
    plate: 'LSR-088-BK',
    pickup: 'Computer Village',
    dropoff: 'Maryland',
    fareKobo: 65_000,
    status: 'ontrip',
    when: '4 min ago',
  },
  {
    id: 'trip-done-1',
    passenger: 'Ada Okafor',
    rider: 'Chinedu O.',
    plate: 'KJA-482-AA',
    pickup: 'Ikeja',
    dropoff: 'Computer Village',
    fareKobo: 70_000,
    status: 'completed',
    when: 'Today, 7:40 AM',
  },
];

export const mockRiders: MockRider[] = [
  {
    id: 'rider-1',
    name: 'Chinedu Bello',
    phoneMasked: '0803 ••• 4410',
    plate: 'KJA-214-AA',
    colour: 'Yellow',
    zone: 'Ikeja',
    status: 'approved',
    online: true,
    documents: [
      { id: 'nin', label: 'NIN slip', state: 'approved' },
      { id: 'photo', label: 'Rider photo', state: 'approved' },
      { id: 'papers', label: 'Keke papers', state: 'approved' },
    ],
    note: 'Approved rider.',
  },
  {
    id: 'rider-2',
    name: 'Ngozi Eze',
    phoneMasked: '0805 ••• 2291',
    plate: 'LSR-088-BK',
    colour: 'Yellow',
    zone: 'Ikeja',
    status: 'approved',
    online: true,
    documents: [
      { id: 'nin', label: 'NIN slip', state: 'approved' },
      { id: 'photo', label: 'Rider photo', state: 'approved' },
      { id: 'papers', label: 'Keke papers', state: 'approved' },
    ],
    note: 'Approved rider.',
  },
  {
    id: 'rider-3',
    name: 'Ibrahim Musa',
    phoneMasked: '0810 ••• 7732',
    plate: 'KJA-441-CC',
    colour: 'Yellow',
    zone: 'Ikeja',
    status: 'pending',
    online: false,
    documents: [
      { id: 'nin', label: 'NIN slip', state: 'submitted' },
      { id: 'photo', label: 'Rider photo', state: 'submitted' },
      { id: 'papers', label: 'Keke papers', state: 'missing' },
    ],
    note: 'Waiting on keke papers.',
  },
  {
    id: 'rider-4',
    name: 'Funke Adeyemi',
    phoneMasked: '0706 ••• 1184',
    plate: 'FST-309-DD',
    colour: 'Yellow',
    zone: 'Festac',
    status: 'suspended',
    online: false,
    documents: [
      { id: 'nin', label: 'NIN slip', state: 'approved' },
      { id: 'photo', label: 'Rider photo', state: 'approved' },
      { id: 'papers', label: 'Keke papers', state: 'approved' },
    ],
    note: 'Suspended pending conduct review.',
  },
];

export const mockPassengers: MockPassenger[] = [
  { id: 'pax-1', name: 'Ada Okafor', phoneMasked: '0803 ••• 2194', trips: 12, status: 'active' },
  { id: 'pax-2', name: 'Tunde Bakare', phoneMasked: '0802 ••• 6640', trips: 4, status: 'active' },
  { id: 'pax-3', name: 'Kemi Lawal', phoneMasked: '0813 ••• 9055', trips: 1, status: 'flagged' },
];

export const mockZones: MockZone[] = [
  { id: 'ikeja', name: 'Ikeja test area', active: true, minKobo: 30_000, perKmKobo: 15_000 },
  { id: 'festac', name: 'Festac Town', active: false, minKobo: 30_000, perKmKobo: 15_000 },
];

export const mockReports: MockReport[] = [
  {
    id: 'rep-1',
    category: 'Fare dispute',
    tripId: 'trip-done-1',
    from: 'Ada Okafor',
    status: 'open',
    details: 'Cash amount differed from the agreed fare.',
  },
  {
    id: 'rep-2',
    category: 'Rider conduct',
    tripId: 'trip-live-2',
    from: 'Tunde Bakare',
    status: 'reviewing',
    details: 'Under review by DROP operations.',
  },
];

export const mockIncoming: MockRequest[] = [
  {
    id: 'req-1',
    passenger: 'Ada Okafor',
    pickup: 'Allen Avenue, Ikeja',
    dropoff: 'Ikeja City Mall',
    offerKobo: 75_000,
    km: 3.4,
    etaMin: 4,
  },
  {
    id: 'req-2',
    passenger: 'Tunde Bakare',
    pickup: 'Computer Village',
    dropoff: 'Maryland Mall',
    offerKobo: 60_000,
    km: 4.1,
    etaMin: 7,
  },
];

export const mockNotifications = [
  { id: 'n1', title: 'Rider offer received', body: 'A nearby rider sent a counter offer for your trip.' },
  { id: 'n2', title: 'Safety reminder', body: 'Share trip details only with people you trust.' },
];
