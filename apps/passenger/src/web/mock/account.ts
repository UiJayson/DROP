/**
 * Local Account demo records. Nothing here is a live payment, identity check,
 * family invite, or support ticket.
 */
export const ACCOUNT_DEMO =
  'DEMO · saved on this device only. No payment, identity check, or invite is sent.';

export const demoPromoCodes = [
  { code: 'DROP10', label: '10% off a sample ride', status: 'available' as const },
  { code: 'IKEJA5', label: 'Ikeja welcome credit', status: 'available' as const },
  { code: 'OLD2024', label: 'Launch week', status: 'expired' as const },
];

export const demoFaqs = [
  { q: 'How do I pay?', a: 'DROP rides in this preview are cash. Card charging is not connected.' },
  { q: 'Can I schedule a ride?', a: 'Use Later on Home. This Account page does not book rides.' },
  {
    q: 'Who sees my number?',
    a: 'The rider sees a masked number in the live app. This preview does not call anyone.',
  },
];
