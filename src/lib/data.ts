import type { Sweet, Sale, PurchaseOrder, User, Kiosk } from './types';
import { PlaceHolderImages } from './placeholder-images';

const initialSweets: Sweet[] = PlaceHolderImages.map((img, index) => ({
  id: img.id,
  name: img.id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
  price: Math.floor(Math.random() * 100) + 50,
  quantity: Math.floor(Math.random() * 50) + 20,
  imageUrl: img.imageUrl,
  imageHint: img.imageHint,
}));

let sweets: Sweet[] = [...initialSweets];
let sales: Sale[] = [];
let purchaseOrders: PurchaseOrder[] = [
    {
        id: `po-1`,
        kioskId: "kiosk-1",
        items: [{sweetId: "gulab-jamun", quantity: 20, name: "Gulab Jamun"}],
        status: "requested",
        timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    },
    {
        id: `po-2`,
        kioskId: "kiosk-2",
        items: [{sweetId: "jalebi", quantity: 30, name: "Jalebi"}, {sweetId: "rasgulla", quantity: 25, name: "Rasgulla"}],
        status: "preparing",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    }
];

let mockUsers: User[] = [
    { id: 'kiosk-1', name: 'Kiosk Alpha', email: 'kiosk1@nandan.com', role: 'kiosk'},
    { id: 'kiosk-2', name: 'Kiosk Beta', email: 'kiosk2@nandan.com', role: 'kiosk'},
    { id: 'factory-1', name: 'Factory Manager', email: 'factory@nandan.com', role: 'factory'},
    { id: 'owner-1', name: 'Shop Owner', email: 'owner@nandan.com', role: 'owner'},
];

let kioskData: Kiosk[] = [
    { id: 'kiosk-1', name: 'Kiosk Alpha', location: 'Mall 1', openingTime: null, closingTime: null, openingPhoto: null, closingPhoto: null },
    { id: 'kiosk-2', name: 'Kiosk Beta', location: 'High Street', openingTime: null, closingTime: null, openingPhoto: null, closingPhoto: null },
];

// Simulate realtime updates
const listeners: (() => void)[] = [];
const notifyListeners = () => listeners.forEach(l => l());

export const dataApi = {
  subscribe: (listener: () => void) => {
    listeners.push(listener);
    return () => {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    };
  },
  getSweets: async (): Promise<Sweet[]> => {
    return Promise.resolve(JSON.parse(JSON.stringify(sweets)));
  },
  getSales: async (): Promise<Sale[]> => {
    return Promise.resolve(JSON.parse(JSON.stringify(sales)));
  },
  getPurchaseOrders: async (): Promise<PurchaseOrder[]> => {
    return Promise.resolve(JSON.parse(JSON.stringify(purchaseOrders)));
  },
  getKiosks: async (): Promise<User[]> => {
    return Promise.resolve(JSON.parse(JSON.stringify(mockUsers.filter(u => u.role === 'kiosk'))));
  },
  getKioskData: async (kioskId: string): Promise<Kiosk | undefined> => {
      const data = kioskData.find(k => k.id === kioskId);
      return Promise.resolve(data ? JSON.parse(JSON.stringify(data)) : undefined);
  },
  getAllKioskData: async (): Promise<Kiosk[]> => {
      return Promise.resolve(JSON.parse(JSON.stringify(kioskData)));
  },
  updateKioskTimings: async (kioskId: string, type: 'open' | 'close', time: string, photoUrl: string): Promise<Kiosk | undefined> => {
    const kiosk = kioskData.find(k => k.id === kioskId);
    if (kiosk) {
        if (type === 'open') {
            kiosk.openingTime = time;
            kiosk.openingPhoto = photoUrl;
        } else {
            kiosk.closingTime = time;
            kiosk.closingPhoto = photoUrl;
        }
        notifyListeners();
        return Promise.resolve(JSON.parse(JSON.stringify(kiosk)));
    }
    return Promise.resolve(undefined);
  },
  addSale: async (sale: Omit<Sale, 'id' | 'timestamp'>): Promise<Sale> => {
    const newSale: Sale = {
      ...sale,
      id: `sale-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    
    // Update inventory
    newSale.items.forEach(item => {
      const sweet = sweets.find(s => s.id === item.id);
      if (sweet) {
        sweet.quantity -= item.orderQuantity;
        if (sweet.quantity < 10 && !purchaseOrders.some(po => po.items.some(i => i.sweetId === sweet.id) && po.status !== 'delivered')) {
            const newPO: PurchaseOrder = {
                id: `po-${Date.now()}`,
                kioskId: sale.kioskId,
                items: [{ sweetId: sweet.id, name: sweet.name, quantity: 50 }],
                status: 'requested',
                timestamp: new Date().toISOString(),
            };
            purchaseOrders.unshift(newPO);
        }
      }
    });

    sales.unshift(newSale);
    notifyListeners();
    return Promise.resolve(newSale);
  },
  addPurchaseOrder: async (po: Omit<PurchaseOrder, 'id' | 'timestamp'>): Promise<PurchaseOrder> => {
    const newPO: PurchaseOrder = {
      ...po,
      id: `po-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    purchaseOrders.unshift(newPO);
    notifyListeners();
    return Promise.resolve(newPO);
  },
  updatePurchaseOrderStatus: async (orderId: string, status: PurchaseOrder['status']): Promise<PurchaseOrder | undefined> => {
    const order = purchaseOrders.find(po => po.id === orderId);
    if (order) {
      order.status = status;
      if (status === 'delivered') {
          order.items.forEach(item => {
              const sweet = sweets.find(s => s.id === item.sweetId);
              if (sweet) {
                  sweet.quantity += item.quantity;
              }
          });
      }
      notifyListeners();
      return Promise.resolve(order);
    }
    return Promise.resolve(undefined);
  },
   updatePurchaseOrder: async (orderToUpdate: PurchaseOrder): Promise<PurchaseOrder | undefined> => {
    const index = purchaseOrders.findIndex(po => po.id === orderToUpdate.id);
    if (index > -1) {
      purchaseOrders[index] = orderToUpdate;
      notifyListeners();
      return Promise.resolve(purchaseOrders[index]);
    }
    return Promise.resolve(undefined);
  },
  addSweet: async (sweet: Omit<Sweet, 'id' | 'imageUrl' | 'imageHint'>): Promise<Sweet> => {
    const newSweet: Sweet = {
        ...sweet,
        id: sweet.name.toLowerCase().replace(/\s+/g, '-'),
        imageUrl: `https://picsum.photos/seed/${sweet.name}/400/300`,
        imageHint: 'custom sweet',
    };
    sweets.push(newSweet);
    notifyListeners();
    return Promise.resolve(newSweet);
  },
  updateSweet: async(sweetToUpdate: Sweet): Promise<Sweet | undefined> => {
    const index = sweets.findIndex(s => s.id === sweetToUpdate.id);
    if (index > -1) {
        sweets[index] = sweetToUpdate;
        notifyListeners();
        return Promise.resolve(sweets[index]);
    }
    return Promise.resolve(undefined);
  }
};
