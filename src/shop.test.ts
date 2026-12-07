import { describe, expect, it } from 'vitest';
import { products, setCartQuantity, restoreCart, calculateTotals, createOrder, restoreOrders, couponError } from './shop';

const cart = [{ productId: 'cup', quantity: 1 }];

describe('catalog', () => {
  it('contains six uniquely identified products with integer prices', () => {
    expect(products).toHaveLength(6);
    expect(new Set(products.map(p => p.id)).size).toBe(6);
    expect(products.every(p => Number.isInteger(p.priceCents) && p.priceCents > 0 && p.stock > 0)).toBe(true);
  });
});

describe('cart', () => {
  it('adds a product and updates rather than duplicates it', () => {
    expect(setCartQuantity([], 'cup', 1)).toEqual(cart);
    expect(setCartQuantity(cart, 'cup', 2)).toEqual([{ productId: 'cup', quantity: 2 }]);
  });
  it('removes a product at zero without mutating the input', () => {
    expect(setCartQuantity(cart, 'cup', 0)).toEqual([]);
    expect(cart).toHaveLength(1);
  });
  it('rejects quantities exceeding stock', () => {
    expect(() => setCartQuantity([], 'cup', 1000)).toThrow('库存');
  });
  it.each([-1, 1.5, NaN, Infinity])('rejects an invalid quantity %s', quantity => {
    expect(() => setCartQuantity([], 'cup', quantity)).toThrow('数量');
  });
  it('rejects unknown products', () => {
    expect(() => setCartQuantity([], 'missing', 1)).toThrow('商品');
  });
  it('restores a valid cart', () => {
    expect(restoreCart(JSON.stringify(cart))).toEqual(cart);
  });
  it.each([null, 'invalid', '{}', 'null', '[{"productId":"cup","quantity":-1}]', '[{"productId":"missing","quantity":1}]', '[{"productId":"cup","quantity":1000}]'])('discards malformed or invalid persisted carts %s', raw => {
    expect(restoreCart(raw)).toEqual([]);
  });
  it('discards duplicate stored lines', () => {
    expect(restoreCart(JSON.stringify([...cart, ...cart]))).toEqual([]);
  });
});

describe('pricing', () => {
  it('prices in integer cents with paid shipping below the threshold', () => {
    expect(calculateTotals(cart, '')).toEqual({ subtotalCents: 8900, discountCents: 0, shippingCents: 1500, totalCents: 10400 });
  });
  it('applies a case-insensitive ten percent discount', () => {
    expect(calculateTotals(cart, ' welcome10 ')).toEqual({ subtotalCents: 8900, discountCents: 890, shippingCents: 1500, totalCents: 9510 });
  });
  it('uses the discounted amount for free shipping', () => {
    const largeCart = [{ productId: 'lamp', quantity: 1 }];
    expect(calculateTotals(largeCart, '').shippingCents).toBe(0);
    const thresholdCart = [{ productId: 'tray', quantity: 2 }];
    expect(calculateTotals(thresholdCart, '').shippingCents).toBe(0);
    expect(calculateTotals(thresholdCart, 'WELCOME10').shippingCents).toBe(1500);
  });
  it('charges nothing for an empty cart', () => {
    expect(calculateTotals([], '')).toEqual({ subtotalCents: 0, discountCents: 0, shippingCents: 0, totalCents: 0 });
  });
  it('reports unsupported coupons and rejects pricing with them', () => {
    expect(couponError('BAD')).toBe('优惠码无效，请使用 WELCOME10');
    expect(() => calculateTotals(cart, 'BAD')).toThrow('优惠码');
    expect(couponError('')).toBe('');
    expect(couponError('welcome10')).toBe('');
  });
  it('rejects invalid cart lines at the order boundary', () => {
    expect(() => calculateTotals([{ productId: 'cup', quantity: 1000 }], '')).toThrow('库存');
    expect(() => calculateTotals([...cart, ...cart], '')).toThrow('重复');
  });
});

describe('simulated orders', () => {
  it('creates an immutable order snapshot with correct totals', () => {
    const source = [{ productId: 'cup', quantity: 1 }];
    const order = createOrder(source, 'WELCOME10');
    expect(order.id).toMatch(/^DF-/);
    expect(Number.isNaN(Date.parse(order.createdAt))).toBe(false);
    expect(order.totals.totalCents).toBe(9510);
    expect(order.items[0]).toEqual({ productId: 'cup', name: '云朵陶瓷杯', unitPriceCents: 8900, quantity: 1 });
    source[0].quantity = 2;
    expect(order.items[0].quantity).toBe(1);
  });
  it('refuses empty orders', () => {
    expect(() => createOrder([], '')).toThrow('购物袋');
  });
  it('creates distinct IDs', () => {
    expect(createOrder(cart, '').id).not.toBe(createOrder(cart, '').id);
  });
  it('restores valid simulated orders', () => {
    const order = createOrder(cart, '');
    expect(restoreOrders(JSON.stringify([order]))).toEqual([order]);
  });
  it.each([null, 'broken', '{}', '[{"id":"bad"}]'])('discards invalid persisted order data %s', raw => {
    expect(restoreOrders(raw)).toEqual([]);
  });
  it('rejects tampered historical totals', () => {
    const order = createOrder(cart, '');
    order.totals.totalCents = -1;
    expect(restoreOrders(JSON.stringify([order]))).toEqual([]);
  });
  it('retains valid history when another record is malformed', () => {
    const order = createOrder(cart, '');
    expect(restoreOrders(JSON.stringify([{ id: 'bad' }, order, null]))).toEqual([order]);
  });
  it('rejects restored quantities beyond the static stock bound', () => {
    const order = createOrder(cart, '');
    order.items[0].quantity = 9;
    order.totals = { subtotalCents: 80100, discountCents: 0, shippingCents: 0, totalCents: 80100 };
    expect(restoreOrders(JSON.stringify([order]))).toEqual([]);
  });
  it('rejects malformed UUIDs', () => {
    const order = createOrder(cart, '');
    order.id = `DF-${'-'.repeat(36)}`;
    expect(restoreOrders(JSON.stringify([order]))).toEqual([]);
  });
  it('deduplicates order IDs without losing other valid records', () => {
    const first = createOrder(cart, '');
    const second = createOrder(cart, '');
    expect(restoreOrders(JSON.stringify([first, first, second]))).toEqual([first, second]);
  });
  it('preserves historical names and prices instead of repricing from the catalog', () => {
    const order = createOrder(cart, '');
    order.items[0].name = '历史陶瓷杯';
    order.items[0].unitPriceCents = 8000;
    order.totals = { subtotalCents: 8000, discountCents: 0, shippingCents: 1500, totalCents: 9500 };
    expect(restoreOrders(JSON.stringify([order]))).toEqual([order]);
  });
});
