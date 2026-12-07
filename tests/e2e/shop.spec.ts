import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('browse, search, filter and sort without overflow', async ({ page }) => {
  await expect(page.getByRole('heading', { name: /让日常，\s*多一点\s*喜欢\s*。/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^添加.*到购物袋$/ })).toHaveCount(6);
  await page.getByRole('button', { name: '自在出行', exact: true }).click();
  await expect(page.getByRole('button', { name: /^添加.*到购物袋$/ })).toHaveCount(2);
  await page.getByRole('button', { name: '全部好物', exact: true }).click();
  await page.getByRole('searchbox', { name: '搜索商品' }).fill('云朵');
  await expect(page.getByRole('button', { name: /^添加.*到购物袋$/ })).toHaveCount(1);
  await page.getByRole('searchbox', { name: '搜索商品' }).fill('不存在的商品');
  await expect(page.getByRole('button', { name: /^添加.*到购物袋$/ })).toHaveCount(0);
  await page.getByRole('button', { name: '重置筛选' }).click();
  await page.getByLabel('商品排序').selectOption('price-asc');
  await expect(page.getByRole('button', { name: /^添加.*到购物袋$/ }).first()).toHaveAccessibleName('添加留白手账本到购物袋');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('coupon and simulated checkout preserve an order across reload', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.getByRole('button', { name: '添加云朵陶瓷杯到购物袋' }).click();
  await page.getByRole('button', { name: /^购物袋/ }).click();
  const cart = page.getByRole('dialog', { name: '购物袋', exact: true });
  await expect(cart).toBeVisible();
  await expect(cart.getByRole('button', { name: '确认模拟下单' })).toBeDisabled();
  await cart.getByRole('textbox', { name: '优惠码' }).fill('BAD');
  await cart.getByRole('button', { name: '应用优惠码' }).click();
  await expect(cart.getByRole('alert')).toContainText('优惠码无效');
  await cart.getByRole('textbox', { name: '优惠码' }).fill('welcome10');
  await cart.getByRole('button', { name: '应用优惠码' }).click();
  await expect(cart.getByText('¥95.10', { exact: true })).toBeVisible();
  await cart.getByRole('checkbox', { name: '我了解这是模拟订单，不产生真实交易' }).check();
  await cart.getByRole('button', { name: '确认模拟下单' }).click();
  await expect(page.getByText(/DF-[0-9a-f-]+/).first()).toBeVisible();
  await page.getByRole('button', { name: '继续逛逛' }).click();
  await page.reload();
  await page.getByRole('button', { name: '我的订单', exact: true }).click();
  const history = page.getByRole('dialog', { name: '我的订单', exact: true });
  await expect(history.getByText('云朵陶瓷杯', { exact: false })).toBeVisible();
  await expect(history.getByText('¥95.10', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('stock limits, keyboard closing and cart persistence', async ({ page }) => {
  await page.getByRole('button', { name: '添加微光桌面灯到购物袋' }).click();
  await page.getByRole('button', { name: /^购物袋/ }).click();
  const cart = page.getByRole('dialog', { name: '购物袋', exact: true });
  const increase = cart.getByRole('button', { name: '增加微光桌面灯数量' });
  for (let index = 0; index < 3; index++) await increase.click();
  await expect(increase).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(cart).not.toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /^购物袋/ }).click();
  await expect(cart.getByText('¥1076.00', { exact: true }).first()).toBeVisible();
  await cart.getByRole('button', { name: '减少微光桌面灯数量' }).click();
  await expect(increase).toBeEnabled();
});

test('invalid persisted data does not crash the storefront', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem('dayform.cart.v1', '{broken');
    localStorage.setItem('dayform.orders.v1', '[{"id":"invalid"}]');
  });
  await page.reload();
  await expect(page.getByRole('button', { name: /^添加.*到购物袋$/ })).toHaveCount(6);
  await page.getByRole('button', { name: /^购物袋/ }).click();
  await expect(page.getByRole('dialog', { name: '购物袋', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '确认模拟下单' })).toHaveCount(0);
});
