export function profileError(name: string, email: string, phone: string): string | null {
  if (name.trim().length < 2) return 'Enter the name riders should use.';
  if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return 'Enter a valid email, or leave it blank.';
  }
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) return 'Enter a phone number with 10 to 13 digits.';
  return null;
}

export function contactError(name: string, phone: string): string | null {
  if (name.trim().length < 2) return 'Enter a contact name.';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return 'Enter a phone number with at least 10 digits.';
  return null;
}

export function promoError(code: string): string | null {
  const value = code.trim().toUpperCase();
  if (!value) return 'Enter a promo code.';
  if (!/^[A-Z0-9]{4,12}$/.test(value)) return 'Use 4 to 12 letters or numbers.';
  return null;
}

export function cardError(last4: string): string | null {
  if (!/^\d{4}$/.test(last4.trim())) return 'Enter the last 4 digits only.';
  return null;
}

export function maskLast4(last4: string): string {
  return `•••• ${last4}`;
}
