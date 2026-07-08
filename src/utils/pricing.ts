export const TAX_RATE = 0.08;

export function calculateTax(subtotal: number): number {
  return subtotal * TAX_RATE;
}

export function calculateTotal(subtotal: number): number {
  return subtotal + calculateTax(subtotal);
}
