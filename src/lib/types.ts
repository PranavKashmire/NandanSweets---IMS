
export type UserRole = "kiosk" | "factory" | "owner";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Kiosk {
    id: string;
    name: string;
    location: string;
    openingTime: string | null;
    closingTime: string | null;
    openingPhoto: string | null;
    closingPhoto: string | null;
}

export interface Sweet {
  id: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
  imageHint: string;
}

export interface CartItem extends Sweet {
  orderQuantity: number;
}

export interface Sale {
  id: string;
  kioskId: string;
  items: CartItem[];
  totalPrice: number;
  paymentMode: "upi" | "cash";
  timestamp: string;
}

export type OrderStatus = "requested" | "preparing" | "out_for_delivery" | "delivered" | "rejected";

export interface PurchaseOrder {
  id: string;
  kioskId: string;
  items: { sweetId: string; quantity: number, name: string }[];
  status: OrderStatus;
  timestamp: string;
}
