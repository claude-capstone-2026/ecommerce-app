export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string | null;
  image: string;
  stock: number;
}

export interface CartItem {
  id: number;
  productId: number;
  name: string;
  price: number;
  image: string;
  quantity: number;
  availableStock: number;
}

export interface ShippingDetails {
  fullName: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface PaymentDetails {
  cardHolder: string;
  cardNumberLast4: string;
}

export interface OrderItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  total: number;
  shipping: ShippingDetails;
  createdAt: string;
  status: "confirmed";
}

export interface Receipt {
  orderId: string;
  receiptNumber: string;
  cardHolder: string;
  cardNumberLast4: string;
  issuedAt: string;
  total: number;
}

export interface OrderSummary {
  id: string;
  total: number;
  status: "confirmed";
  createdAt: string;
  itemCount: number;
}
