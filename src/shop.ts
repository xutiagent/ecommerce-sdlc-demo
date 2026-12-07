export type ProductKind = 'cup' | 'lamp' | 'bag' | 'notebook' | 'tray' | 'bottle';
export type Product = {
  id: ProductKind;
  name: string;
  subtitle: string;
  category: '桌面生活' | '自在出行';
  priceCents: number;
  stock: number;
  kind: ProductKind;
  color: string;
  background: string;
  tag: string;
};
export type CartLine = { productId: string; quantity: number };
export type Totals = { subtotalCents: number; discountCents: number; shippingCents: number; totalCents: number };
export type Order = {
  id: string;
  createdAt: string;
  items: { productId: string; name: string; unitPriceCents: number; quantity: number }[];
  totals: Totals;
};
export const products: Product[] = [
  { id: 'cup', name: '云朵陶瓷杯', subtitle: '把每一口日常，握在手心', category: '桌面生活', priceCents: 8900, stock: 8, kind: 'cup', color: '#eee5d3', background: '#e5e6dc', tag: '人气好物' },
  { id: 'lamp', name: '微光桌面灯', subtitle: '留一盏温柔，给自己的角落', category: '桌面生活', priceCents: 26900, stock: 4, kind: 'lamp', color: '#ac5c3f', background: '#eee1d6', tag: '编辑推荐' },
  { id: 'bag', name: '漫游帆布袋', subtitle: '轻装出门，装下小小世界', category: '自在出行', priceCents: 12900, stock: 6, kind: 'bag', color: '#d0bf94', background: '#e4e1d7', tag: '' },
  { id: 'notebook', name: '留白手账本', subtitle: '让灵感，在纸上慢慢生长', category: '桌面生活', priceCents: 5900, stock: 12, kind: 'notebook', color: '#526b57', background: '#dde4df', tag: '' },
  { id: 'tray', name: '原木收纳托盘', subtitle: '有序之外，也有生活的温度', category: '桌面生活', priceCents: 10900, stock: 5, kind: 'tray', color: '#bc8d58', background: '#e9e0d0', tag: '自然之选' },
  { id: 'bottle', name: '山野保温瓶', subtitle: '走远一点，温暖随行', category: '自在出行', priceCents: 15900, stock: 7, kind: 'bottle', color: '#768775', background: '#e0e5df', tag: '' },
];
export const CART_KEY = 'dayform.cart.v1';
export const ORDERS_KEY = 'dayform.orders.v1';

function getProduct(id: string): Product {
  const product = products.find(item => item.id === id);
  if (!product) throw new Error('商品不存在');
  return product;
}

function checkQuantity(product: Product, quantity: number, allowZero = false): void {
  if (!Number.isInteger(quantity) || quantity < (allowZero ? 0 : 1)) throw new Error('商品数量无效');
  if (quantity > product.stock) throw new Error('超过可用库存');
}

function validateCart(value: unknown): CartLine[] {
  if (!Array.isArray(value)) throw new Error('购物袋数据无效');
  const seen = new Set<string>();
  return value.map(line => {
    if (!line || typeof line !== 'object' || typeof line.productId !== 'string' || typeof line.quantity !== 'number') throw new Error('购物袋数据无效');
    const product = getProduct(line.productId);
    checkQuantity(product, line.quantity);
    if (seen.has(product.id)) throw new Error('购物袋中存在重复商品');
    seen.add(product.id);
    return { productId: product.id, quantity: line.quantity };
  });
}

export function setCartQuantity(cart: CartLine[], productId: string, quantity: number): CartLine[] {
  const product = getProduct(productId);
  checkQuantity(product, quantity, true);
  const others = cart.filter(line => line.productId !== productId);
  if (quantity === 0) return others;
  const existing = cart.find(line => line.productId === productId);
  return existing ? cart.map(line => line.productId === productId ? { productId, quantity } : line) : [...cart, { productId, quantity }];
}

export function restoreCart(raw: string | null): CartLine[] {
  if (raw === null) return [];
  try {
    return validateCart(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function couponError(code: string): string {
  const normalized = code.trim().toUpperCase();
  return normalized === '' || normalized === 'WELCOME10' ? '' : '优惠码无效，请使用 WELCOME10';
}

export function calculateTotals(cart: CartLine[], coupon: string): Totals {
  const error = couponError(coupon);
  if (error) throw new Error(error);
  const validCart = validateCart(cart);
  const subtotalCents = validCart.reduce((sum, line) => sum + getProduct(line.productId).priceCents * line.quantity, 0);
  const discountCents = coupon.trim() ? Math.round(subtotalCents * 0.1) : 0;
  const shippingCents = validCart.length === 0 || subtotalCents - discountCents >= 19900 ? 0 : 1500;
  return { subtotalCents, discountCents, shippingCents, totalCents: subtotalCents - discountCents + shippingCents };
}

export function createOrder(cart: CartLine[], coupon: string): Order {
  if (cart.length === 0) throw new Error('购物袋为空，无法下单');
  const totals = calculateTotals(cart, coupon);
  return {
    id: `DF-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
    items: cart.map(line => ({ productId: line.productId, name: getProduct(line.productId).name, unitPriceCents: getProduct(line.productId).priceCents, quantity: line.quantity })),
    totals,
  };
}

export function restoreOrders(raw: string | null): Order[] {
  if (raw === null) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const seen = new Set<string>();
    return value.flatMap(order => {
      try {
        if (!order || typeof order !== 'object' || typeof order.id !== 'string' || !/^DF-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(order.id) || seen.has(order.id) || typeof order.createdAt !== 'string' || !Number.isFinite(Date.parse(order.createdAt)) || !Array.isArray(order.items) || order.items.length === 0) throw new Error('订单数据无效');
        const lineIds = new Set<string>();
        const items: Order['items'] = order.items.map((item: Order['items'][number]) => {
          if (!item || typeof item !== 'object' || typeof item.productId !== 'string' || typeof item.name !== 'string' || !item.name.trim() || !Number.isSafeInteger(item.unitPriceCents) || item.unitPriceCents <= 0 || !Number.isSafeInteger(item.quantity) || item.quantity <= 0 || lineIds.has(item.productId)) throw new Error('订单商品无效');
          checkQuantity(getProduct(item.productId), item.quantity);
          lineIds.add(item.productId);
          return { productId: item.productId, name: item.name, unitPriceCents: item.unitPriceCents, quantity: item.quantity };
        });
        const totals: Totals = order.totals;
        if (!totals || ![totals.subtotalCents, totals.discountCents, totals.shippingCents, totals.totalCents].every(amount => Number.isSafeInteger(amount) && amount >= 0)) throw new Error('订单金额无效');
        const subtotalCents = items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
        if (totals.subtotalCents !== subtotalCents || ![0, Math.round(subtotalCents * 0.1)].includes(totals.discountCents) || totals.shippingCents !== (subtotalCents - totals.discountCents >= 19900 ? 0 : 1500) || totals.totalCents !== subtotalCents - totals.discountCents + totals.shippingCents) throw new Error('订单金额不一致');
        seen.add(order.id);
        return [{ id: order.id, createdAt: order.createdAt, items, totals: { subtotalCents, discountCents: totals.discountCents, shippingCents: totals.shippingCents, totalCents: totals.totalCents } }];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}

export function formatMoney(cents: number): string {
  return `¥${(cents / 100).toFixed(2)}`;
}
