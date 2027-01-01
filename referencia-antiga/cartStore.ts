import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

export interface CartItem {
  id: string;
  tenant_id: string;
  product_id: string;
  sku: string;
  name: string;
  quantity: number;
  unit_price: number;
  discount: number;
  total: number;
  created_at: string;
}

export interface CartStore {
  items: CartItem[];
  tenant_id: string | null;
  addItem: (item: Omit<CartItem, 'id' | 'created_at' | 'total'>) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getSubtotal: () => number;
  getTotalDiscount: () => number;
  setTenant: (tenantId: string) => void;
}

export const useCartStore = create<CartStore>()(
  devtools(
    persist(
      (set, get) => ({
        items: [],
        tenant_id: null,

        addItem: (item) => {
    const newItem: CartItem = {
      id: crypto.randomUUID(),
      tenant_id: get().tenant_id || '',
      product_id: item.product_id,
      sku: item.sku,
      name: item.name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      discount: item.discount,
      total: item.quantity * item.unit_price * (1 - item.discount / 100),
      created_at: new Date().toISOString(),
    };
    set((state) => ({ items: [...state.items, newItem] }));
  },

  removeItem: (productId) => {
    set((state) => ({
      items: state.items.filter(i => i.product_id !== productId),
    }));
  },

  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      set((state) => ({
        items: state.items.filter(i => i.product_id !== productId),
      }));
      return;
    }
    set((state) => ({
      items: state.items.map(i =>
        i.product_id === productId
          ? { ...i, quantity, total: quantity * i.unit_price * (1 - i.discount / 100) }
          : i
      ),
    }));
  },

  clearCart: () => set({ items: [] }),

  getSubtotal: () => get().items.reduce((sum, i) => sum + (i.quantity * i.unit_price), 0),

  getTotalDiscount: () => get().items.reduce((sum, i) => sum + (i.quantity * i.unit_price * i.discount / 100), 0),

  getTotal: () => get().items.reduce((sum, i) => sum + i.total, 0),

  setTenant: (tenantId) => set({ tenant_id: tenantId }),
      }),
    )
  )
);

export default useCartStore;
