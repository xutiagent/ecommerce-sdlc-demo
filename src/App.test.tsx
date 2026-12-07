import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { CART_KEY, ORDERS_KEY, products, createOrder } from './shop';

const cup = () => products.find((product) => product.id === 'cup')!;
const addCup = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: `添加${cup().name}到购物袋` }));
};
const openCart = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: /^购物袋，/ }));
  return screen.getByRole('dialog', { name: '购物袋' });
};
afterEach(() => vi.restoreAllMocks());

describe('DAYFORM storefront', () => {
  it('renders six products and searches their names', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getAllByRole('button', { name: /^添加.*到购物袋$/ })).toHaveLength(6);
    expect(screen.getByRole('heading', { name: /让日常/ })).toBeInTheDocument();
    await user.type(screen.getByRole('searchbox', { name: '搜索商品' }), cup().name);
    expect(screen.getAllByRole('button', { name: /^添加.*到购物袋$/ })).toHaveLength(1);
  });

  it('filters categories and resets an empty search', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '自在出行' }));
    expect(screen.getAllByRole('button', { name: /^添加.*到购物袋$/ })).toHaveLength(products.filter((p) => p.category === '自在出行').length);
    await user.type(screen.getByRole('searchbox', { name: '搜索商品' }), '不存在的商品');
    expect(screen.getByText('没有找到这件好物')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '重置筛选' }));
    expect(screen.getAllByRole('button', { name: /^添加.*到购物袋$/ })).toHaveLength(6);
  });

  it('sorts prices ascending and descending', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByLabelText('商品排序'), 'price-asc');
    expect(screen.getAllByRole('button', { name: /^添加.*到购物袋$/ })[0]).toHaveAccessibleName(`添加${products.find((p) => p.id === 'notebook')!.name}到购物袋`);
    await user.selectOptions(screen.getByLabelText('商品排序'), 'price-desc');
    expect(screen.getAllByRole('button', { name: /^添加.*到购物袋$/ })[0]).toHaveAccessibleName(`添加${products.find((p) => p.id === 'lamp')!.name}到购物袋`);
  });

  it('adds, adjusts, and removes a cart item with local persistence', async () => {
    const user = userEvent.setup();
    render(<App />);
    await addCup(user);
    const cart = await openCart(user);
    await user.click(within(cart).getByRole('button', { name: `增加${cup().name}数量` }));
    expect(JSON.parse(localStorage.getItem(CART_KEY)!)).toEqual([{ productId: 'cup', quantity: 2 }]);
    await user.click(within(cart).getByRole('button', { name: `减少${cup().name}数量` }));
    expect(JSON.parse(localStorage.getItem(CART_KEY)!)[0].quantity).toBe(1);
    await user.click(within(cart).getByRole('button', { name: `移除${cup().name}` }));
    expect(within(cart).getByText('购物袋还空着')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(CART_KEY)!)).toEqual([]);
  });

  it('disables increasing quantity at the stock limit', async () => {
    localStorage.setItem(CART_KEY, JSON.stringify([{ productId: 'cup', quantity: cup().stock }]));
    const user = userEvent.setup();
    render(<App />);
    const cart = await openCart(user);
    expect(within(cart).getByRole('button', { name: `增加${cup().name}数量` })).toBeDisabled();
  });

  it('validates coupons and preserves an applied coupon after an invalid draft', async () => {
    const user = userEvent.setup();
    render(<App />);
    await addCup(user);
    const cart = await openCart(user);
    const input = within(cart).getByLabelText('优惠码');
    await user.type(input, 'WRONG');
    await user.click(within(cart).getByRole('button', { name: '应用优惠码' }));
    expect(within(cart).getByRole('alert')).toBeInTheDocument();
    await user.clear(input);
    await user.type(input, ' welcome10 ');
    await user.click(within(cart).getByRole('button', { name: '应用优惠码' }));
    expect(within(cart).getByText('−¥8.90')).toBeInTheDocument();
    expect(within(cart).queryByRole('alert')).not.toBeInTheDocument();
    await user.clear(input);
    await user.type(input, 'BAD');
    await user.click(within(cart).getByRole('button', { name: '应用优惠码' }));
    expect(within(cart).getByRole('alert')).toBeInTheDocument();
    expect(within(cart).getByText('−¥8.90')).toBeInTheDocument();
  });

  it('requires acknowledgement and creates a simulated order, clearing the cart', async () => {
    const user = userEvent.setup();
    render(<App />);
    await addCup(user);
    const cart = await openCart(user);
    const confirm = within(cart).getByRole('button', { name: '确认模拟下单' });
    expect(confirm).toBeDisabled();
    await user.click(within(cart).getByRole('checkbox', { name: '我了解这是模拟订单，不产生真实交易' }));
    await user.click(confirm);
    const order = JSON.parse(localStorage.getItem(ORDERS_KEY)!)[0];
    expect(order.id).toMatch(/^DF-/);
    expect(order.items[0]).toMatchObject({ productId: 'cup', quantity: 1, unitPriceCents: 8900 });
    expect(JSON.parse(localStorage.getItem(CART_KEY)!)).toEqual([]);
    expect(screen.getByText(order.id)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '继续逛逛' }));
    await user.click(screen.getByRole('button', { name: '我的订单' }));
    expect(within(screen.getByRole('dialog', { name: '我的订单' })).getByText(order.id)).toBeInTheDocument();
  });

  it('does not create duplicate orders during the same click turn', async () => {
    const user = userEvent.setup();
    render(<App />);
    await addCup(user);
    const cart = await openCart(user);
    await user.click(within(cart).getByRole('checkbox', { name: '我了解这是模拟订单，不产生真实交易' }));
    const button = within(cart).getByRole('button', { name: '确认模拟下单' });
    act(() => { fireEvent.click(button); fireEvent.click(button); });
    expect(JSON.parse(localStorage.getItem(ORDERS_KEY)!)).toHaveLength(1);
  });

  it('restores a cart and order history after remount', async () => {
    const order = createOrder([{ productId: 'cup', quantity: 1 }], '');
    localStorage.setItem(ORDERS_KEY, JSON.stringify([order]));
    localStorage.setItem(CART_KEY, JSON.stringify([{ productId: 'cup', quantity: 2 }]));
    const user = userEvent.setup();
    const view = render(<App />);
    expect(screen.getByRole('button', { name: '购物袋，2 件商品' })).toBeInTheDocument();
    view.unmount();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '我的订单' }));
    expect(within(screen.getByRole('dialog', { name: '我的订单' })).getByText(order.id)).toBeInTheDocument();
  });

  it('shows an empty order history', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '我的订单' }));
    expect(screen.getByText('还没有模拟订单')).toBeInTheDocument();
  });

  it('traps dialog focus and restores the trigger after Escape', async () => {
    const user = userEvent.setup();
    render(<App />);
    const trigger = screen.getByRole('button', { name: /^购物袋，/ });
    await user.click(trigger);
    const cart = screen.getByRole('dialog', { name: '购物袋' });
    const close = within(cart).getByRole('button', { name: '关闭购物袋' });
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(within(cart).getByRole('button', { name: '去挑选好物' })).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('explains SDLC without pretending to perform GitHub actions', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'SDLC 演示' }));
    expect(screen.getByRole('dialog', { name: 'SDLC 演示' })).toBeInTheDocument();
    expect(screen.getByText(/不会创建 Issue、提交代码或触发部署/)).toBeInTheDocument();
  });

  it('ignores corrupted storage without crashing', () => {
    localStorage.setItem(CART_KEY, '{broken');
    localStorage.setItem(ORDERS_KEY, 'not json');
    render(<App />);
    expect(screen.getByRole('button', { name: '购物袋，0 件商品' })).toBeInTheDocument();
  });

  it('continues shopping in memory when storage reads are denied', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByText(/本地存储不可用/)).toBeInTheDocument();
    await addCup(user);
    expect(screen.getByRole('button', { name: '购物袋，1 件商品' })).toBeInTheDocument();
  });

  it('continues shopping when storage writes exceed quota', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    const user = userEvent.setup();
    render(<App />);
    await addCup(user);
    expect(screen.getByText(/本地存储不可用/)).toBeInTheDocument();
    const cart = await openCart(user);
    expect(within(cart).getByRole('heading', { name: cup().name })).toBeInTheDocument();
  });
});
