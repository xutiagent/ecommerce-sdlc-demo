import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Leaf, Minus, Plus, Search, ShoppingBag, X } from 'lucide-react';
import ProductArt, { StillLife } from './ProductArt';
import {
  CART_KEY, ORDERS_KEY, calculateTotals, couponError, createOrder, formatMoney,
  products, restoreCart, restoreOrders, setCartQuantity,
} from './shop';
import type { CartLine, Order, Product } from './shop';

type Panel = 'cart' | 'orders' | 'demo';
type Category = '全部好物' | Product['category'];
type Sort = 'curated' | 'price-asc' | 'price-desc';
const categories: Category[] = ['全部好物', '桌面生活', '自在出行'];
const storageNotice = '本地存储不可用：仍可继续体验，购物袋与订单暂存于本次页面，刷新后可能丢失。';

function readLocalState() {
  let unavailable = false;
  const read = (key: string) => {
    try { return window.localStorage.getItem(key); }
    catch { unavailable = true; return null; }
  };
  const rawCart = read(CART_KEY);
  const rawOrders = read(ORDERS_KEY);
  const cart = restoreCart(rawCart);
  const orders = restoreOrders(rawOrders);
  return { cart, orders, unavailable };
}

function writeLocal(key: string, value: CartLine[] | Order[]) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}

function Modal({ title, onClose, children, wide = false }: {
  title: string; onClose: () => void; children: ReactNode; wide?: boolean;
}) {
  const titleId = useId();
  const container = useRef<HTMLElement>(null);
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusable = () => Array.from(container.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ) ?? []).filter((element) => !element.closest('[hidden], [aria-hidden="true"]'));
    const focusFirst = () => (focusable()[0] ?? container.current)?.focus();
    focusFirst();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key !== 'Tab') return;
      const elements = focusable();
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (!first) { event.preventDefault(); container.current?.focus(); return; }
      if (event.shiftKey && (document.activeElement === first || document.activeElement === container.current)) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !container.current?.contains(document.activeElement))) {
        event.preventDefault(); first.focus();
      }
    };
    const handleFocus = (event: FocusEvent) => {
      if (event.target instanceof Node && !container.current?.contains(event.target)) focusFirst();
    };
    document.addEventListener('keydown', handleKey);
    document.addEventListener('focusin', handleFocus);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('focusin', handleFocus);
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <aside ref={container} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className={`panel ${wide ? 'panel-wide' : ''}`}>
        <div className="panel-heading">
          <div><span className="overline">DAYFORM / YOUR EVERYDAY</span><h2 id={titleId}>{title}</h2></div>
          <button type="button" className="icon-button" aria-label={`关闭${title}`} onClick={onClose}><X size={22} /></button>
        </div>
        <div className="panel-content">{children}</div>
      </aside>
    </div>
  );
}

export default function App() {
  const [initial] = useState(readLocalState);
  const [cart, setCart] = useState(initial.cart);
  const [orders, setOrders] = useState(initial.orders);
  const [storageUnavailable, setStorageUnavailable] = useState(initial.unavailable);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [category, setCategory] = useState<Category>('全部好物');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<Sort>('curated');
  const [message, setMessage] = useState('');
  const [cartError, setCartError] = useState('');
  const [couponDraft, setCouponDraft] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const checkoutGuard = useRef(false);
  const cartRef = useRef(cart);
  const closePanel = useCallback(() => setPanel(null), []);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const totals = calculateTotals(cart, appliedCoupon);
  const visibleProducts = products.filter((product) => {
    const query = search.trim().toLocaleLowerCase();
    return (category === '全部好物' || product.category === category)
      && `${product.name} ${product.subtitle} ${product.category}`.toLocaleLowerCase().includes(query);
  }).sort((a, b) => sort === 'price-asc' ? a.priceCents - b.priceCents : sort === 'price-desc' ? b.priceCents - a.priceCents : 0);

  useEffect(() => { if (!writeLocal(CART_KEY, cart)) setStorageUnavailable(true); }, [cart]);
  useEffect(() => { if (!writeLocal(ORDERS_KEY, orders)) setStorageUnavailable(true); }, [orders]);
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 4500);
    return () => window.clearTimeout(timer);
  }, [message]);

  function updateQuantity(product: Product, quantity: number) {
    try {
      const next = setCartQuantity(cartRef.current, product.id, quantity);
      cartRef.current = next;
      setCart(next);
      setCartError('');
      setAcknowledged(false);
      return true;
    } catch (error) {
      const text = error instanceof Error ? error.message : '暂时无法更新购物袋，请重试。';
      setCartError(text);
      setMessage(text);
      return false;
    }
  }

  function addProduct(product: Product) {
    const current = cartRef.current.find((line) => line.productId === product.id)?.quantity ?? 0;
    if (updateQuantity(product, current + 1)) {
      checkoutGuard.current = false;
      setCompletedOrder(null);
      setMessage(`已将${product.name}加入购物袋。`);
    }
  }

  function openPanel(next: Panel) {
    if (next === 'cart') {
      setCompletedOrder(null);
      setAcknowledged(false);
      checkoutGuard.current = false;
    }
    setPanel(next);
  }

  function checkout() {
    if (!acknowledged || checkoutGuard.current) return;
    checkoutGuard.current = true;
    try {
      const order = createOrder(cartRef.current, appliedCoupon);
      setOrders((previous) => [order, ...previous]);
      cartRef.current = [];
      setCart([]);
      setCompletedOrder(order);
      setAcknowledged(false);
      setAppliedCoupon('');
      setCouponDraft('');
      setCouponMessage('');
      setCartError('');
      setMessage('模拟订单已创建，不会产生真实交易或配送。');
    } catch (error) {
      checkoutGuard.current = false;
      setCartError(error instanceof Error ? error.message : '模拟下单失败，请重试。');
    }
  }

  function resetFilters() { setSearch(''); setCategory('全部好物'); setSort('curated'); }
  function browse() {
    closePanel();
    document.getElementById('catalog')?.scrollIntoView?.({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  return (
    <>
      <div className="store-page" inert={panel !== null}>
        <a className="skip-link" href="#catalog">跳至商品列表</a>
        <div className="demo-strip"><span className="demo-dot" />轻量电商 SDLC 演示<span className="strip-divider">/</span>仅模拟购物，不产生真实交易</div>
        <header className="site-header shell">
          <a className="brand" href="#" aria-label="日常好物 DAYFORM 首页"><span className="brand-symbol" aria-hidden="true">d<span>.</span></span><span className="brand-type">日常好物<span className="brand-english">DAYFORM</span></span></a>
          <nav className="site-nav" aria-label="主要导航">
            <a className="catalog-nav" href="#catalog">好物选集</a>
            <button type="button" className="nav-button demo-nav" onClick={() => openPanel('demo')}>SDLC 演示<ArrowUpRight size={13} aria-hidden="true" /></button>
            <button type="button" className="nav-button orders-nav" onClick={() => openPanel('orders')}>我的订单</button>
            <button type="button" className="bag-button" aria-label={`购物袋，${count} 件商品`} onClick={() => openPanel('cart')}><ShoppingBag size={18} strokeWidth={1.5} aria-hidden="true" /><span>购物袋</span><span className="bag-count">{count}</span></button>
          </nav>
        </header>
        <main>
          <section className="hero shell" aria-labelledby="hero-title">
            <div className="hero-copy">
              <p className="overline hero-overline"><span className="fine-line" /> A LITTLE GOOD, EVERY DAY</p>
              <h1 id="hero-title">让日常，<br />多一点<span className="hero-loved">喜欢<svg viewBox="0 0 190 16" aria-hidden="true"><path d="M3 10Q85-4 185 7M22 14Q98 4 166 12" fill="none" stroke="currentColor" strokeWidth="2" /></svg></span>。</h1>
              <p className="hero-description">一盏灯，一只杯，一段留给自己的时间。<br />把平凡的日子，过成心里喜欢的模样。</p>
              <a className="primary-button hero-cta" href="#catalog">挑选好物<ArrowUpRight size={19} aria-hidden="true" /></a>
              <div className="hero-note"><span className="note-index">01 — 06</span><span>少一点选择，多一点用心。</span></div>
            </div>
            <div className="hero-visual"><div className="hero-art-frame"><StillLife /></div><span className="art-caption">THE ART OF ORDINARY DAYS</span><span className="vertical-caption">日 常 的 形 状 · DAYFORM</span><div className="hero-art-note"><span className="overline">A QUIET AFTERNOON</span><span>好好生活，从一件小事开始。</span></div></div>
          </section>
          <div className="promise-bar shell"><span><Leaf size={15} strokeWidth={1.5} aria-hidden="true" />用心选物，不赶生活</span><span>折后满 ¥199 模拟免运费</span><span>新客优惠 <b>WELCOME10</b> · 享九折</span><a href="#catalog" className="scroll-note">向下发现<ArrowDown size={13} aria-hidden="true" /></a></div>
          <section className="catalog shell" id="catalog" aria-labelledby="catalog-title">
            <div className="section-heading"><div><p className="overline">THE EVERYDAY EDIT / VOL. 01</p><h2 id="catalog-title">为日常，认真挑选。</h2></div><p className="section-description">不必拥有很多，<br />让每一件，都刚刚好。</p></div>
            <div className="catalog-toolbar">
              <div className="category-tabs" role="group" aria-label="商品分类">{categories.map((item) => <button key={item} type="button" aria-pressed={category === item} className={category === item ? 'category-tab active' : 'category-tab'} onClick={() => setCategory(item)}>{item}{item === '全部好物' && <span className="tab-number" aria-hidden="true">06</span>}</button>)}</div>
              <div className="catalog-controls"><label className="search-field"><Search size={16} strokeWidth={1.5} aria-hidden="true" /><input type="search" aria-label="搜索商品" placeholder="找一件心仪好物" value={search} onChange={(event) => setSearch(event.target.value)} /></label><label className="sort-field"><span className="sr-only">商品排序</span><select value={sort} onChange={(event) => setSort(event.target.value as Sort)}><option value="curated">精选排序</option><option value="price-asc">价格从低到高</option><option value="price-desc">价格从高到低</option></select></label></div>
            </div>
            <p className="results-count overline" aria-live="polite">{visibleProducts.length.toString().padStart(2, '0')} 件精选好物{search.trim() && ` / 搜索「${search.trim()}」`}</p>
            {visibleProducts.length > 0 ? <div className="product-grid">{visibleProducts.map((product) => {
              const quantity = cart.find((line) => line.productId === product.id)?.quantity ?? 0;
              return <article className="product-card" key={product.id}>
                <div className="product-image" style={{ backgroundColor: product.background }}><span className="product-tag">{product.tag}</span><span className="product-index overline">NO. {String(products.indexOf(product) + 1).padStart(2, '0')}</span><ProductArt kind={product.kind} color={product.color} /><span className="product-image-caption overline">DAYFORM ORIGINAL SELECTION</span></div>
                <div className="product-details"><div><p className="product-category">{product.category}</p><h3>{product.name}</h3><p className="product-subtitle">{product.subtitle}</p></div><button type="button" className="add-button" aria-label={`添加${product.name}到购物袋`} disabled={quantity >= product.stock} onClick={() => addProduct(product)}><Plus size={19} strokeWidth={1.5} aria-hidden="true" /></button></div>
                <div className="product-bottom"><span className="product-price">{formatMoney(product.priceCents)}</span><span className="stock-note">{quantity >= product.stock ? '已达库存上限' : `限量 ${product.stock} 件`}</span></div>
              </article>;
            })}</div> : <div className="empty-catalog"><Search size={30} strokeWidth={1} aria-hidden="true" /><h3>没有找到这件好物</h3><p>换个关键词，或重新看看全部选集。</p><button className="text-button" type="button" onClick={resetFilters}>重置筛选<ArrowRight size={16} aria-hidden="true" /></button></div>}
          </section>
          <section className="manifesto shell" aria-labelledby="manifesto-title"><span className="manifesto-mark" aria-hidden="true">d.</span><div><p className="overline">LESS, BUT LOVELIER.</p><h2 id="manifesto-title">好物不是生活的全部，<br />却能让生活多一点温度。</h2><p>我们相信，值得留下的，都是能陪你很久的。</p></div><span className="manifesto-side overline">CURATED WITH CARE<br />MADE FOR EVERYDAY</span></section>
        </main>
        <footer className="site-footer shell"><div className="footer-wordmark">DAYFORM<span>日常好物 · 日常的形状</span></div><p>本项目为软件开发生命周期演示。<br />无真实支付、无后台服务、无实际配送。</p><span className="overline footer-edition">© DAYFORM / DEMO EDITION</span></footer>
      </div>
      {storageUnavailable && <div className="storage-warning" role="status">{storageNotice}</div>}
      <div className={`shopping-feedback ${message ? 'visible' : ''}`} role="status" aria-live="polite" aria-atomic="true">{message && <><Check size={16} aria-hidden="true" /><span>{message}</span></>}</div>
      {panel === 'cart' && <Modal title="购物袋" onClose={closePanel}>
        {completedOrder ? <div className="order-success"><div className="success-seal"><Check size={32} strokeWidth={1.3} aria-hidden="true" /></div><p className="overline">A LITTLE GOOD IS ON ITS WAY — SIMULATED</p><h3>谢谢你的喜欢。</h3><p>模拟订单已创建，不产生真实交易。</p><div className="success-order"><span className="overline">ORDER NUMBER</span><strong>{completedOrder.id}</strong><span>模拟合计 {formatMoney(completedOrder.totals.totalCents)}</span></div><p className="mock-notice">没有真实扣款，也不会配送商品。<br />订单记录仅保存在当前浏览器中。</p><button type="button" className="primary-button full-width" onClick={browse}>继续逛逛<ArrowRight size={18} aria-hidden="true" /></button></div>
        : cart.length === 0 ? <div className="empty-panel"><ShoppingBag size={48} strokeWidth={1} aria-hidden="true" /><h3>购物袋还空着</h3><p>给日常，挑一点小小的喜欢。</p><button type="button" className="primary-button" onClick={browse}>去挑选好物<ArrowRight size={18} aria-hidden="true" /></button></div>
        : <>
          <p className="cart-intro">你的 {count} 件日常小美好。<span>仅模拟，不发货</span></p>
          <ul className="cart-lines">{cart.map((line) => {
            const product = products.find((item) => item.id === line.productId);
            if (!product) return null;
            return <li className="cart-line" key={line.productId}><div className="cart-art" style={{ backgroundColor: product.background }}><ProductArt kind={product.kind} color={product.color} /></div><div className="cart-line-details"><div className="cart-line-top"><h3>{product.name}</h3><button type="button" className="remove-button" aria-label={`移除${product.name}`} onClick={() => updateQuantity(product, 0)}>移除</button></div><p className="cart-line-subtitle">{product.subtitle}</p><div className="cart-line-bottom"><div className="quantity-control"><button type="button" aria-label={`减少${product.name}数量`} onClick={() => updateQuantity(product, line.quantity - 1)}><Minus size={13} aria-hidden="true" /></button><span aria-label={`${product.name}数量`} aria-live="polite">{line.quantity}</span><button type="button" aria-label={`增加${product.name}数量`} disabled={line.quantity >= product.stock} onClick={() => updateQuantity(product, line.quantity + 1)}><Plus size={13} aria-hidden="true" /></button></div><span className="line-price">{formatMoney(product.priceCents * line.quantity)}</span></div></div></li>;
          })}</ul>
          {cartError && <p className="inline-error" role="alert">{cartError}</p>}
          <form className="coupon-form" onSubmit={(event) => {
            event.preventDefault();
            const error = couponError(couponDraft);
            setCouponMessage(error);
            if (!error) { setAppliedCoupon(couponDraft.trim().toUpperCase()); setAcknowledged(false); }
          }}><label htmlFor="coupon">优惠码</label><div className="coupon-input-row"><input id="coupon" value={couponDraft} placeholder="WELCOME10" autoComplete="off" spellCheck={false} aria-invalid={!!couponMessage} aria-describedby={couponMessage ? 'coupon-error' : 'coupon-hint'} onChange={(event) => { setCouponDraft(event.target.value); setCouponMessage(''); }} /><button type="submit" className="secondary-button">应用优惠码</button></div><p id="coupon-hint" className="field-hint">输入 WELCOME10 享九折；清空后应用可移除优惠。</p>{couponMessage && <p id="coupon-error" className="inline-error" role="alert">{couponMessage}</p>}{appliedCoupon && <p className="coupon-applied" aria-live="polite"><Check size={13} aria-hidden="true" />已应用 {appliedCoupon} · 九折优惠</p>}</form>
          <dl className="totals"><div><dt>商品小计</dt><dd>{formatMoney(totals.subtotalCents)}</dd></div><div><dt>优惠{appliedCoupon && ` · ${appliedCoupon}`}</dt><dd>{totals.discountCents > 0 ? `−${formatMoney(totals.discountCents)}` : formatMoney(0)}</dd></div><div><dt>模拟运费</dt><dd>{totals.shippingCents === 0 ? '免运费' : formatMoney(totals.shippingCents)}</dd></div><div className="total-line"><dt>模拟合计</dt><dd>{formatMoney(totals.totalCents)}</dd></div></dl>
          <p className="delivery-hint">折后商品金额满 ¥199 免模拟运费，否则 ¥15。</p>
          <div className="checkout-box"><p className="mock-notice">演示结算：无需姓名、地址或支付信息。不会真实扣款或配送，订单仅保存在本地浏览器。</p><label className="acknowledgement"><input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} /><span>我了解这是模拟订单，不产生真实交易</span></label><button type="button" className="primary-button full-width" disabled={!acknowledged} onClick={checkout}>确认模拟下单<ArrowRight size={18} aria-hidden="true" /></button></div>
        </>}
      </Modal>}
      {panel === 'orders' && <Modal title="我的订单" onClose={closePanel}>
        {orders.length === 0 ? <div className="empty-panel"><span className="empty-order-mark" aria-hidden="true">01</span><h3>还没有模拟订单</h3><p>每一点喜欢，都值得留个记录。</p><button type="button" className="primary-button" onClick={browse}>去挑选好物<ArrowRight size={18} aria-hidden="true" /></button></div> : <><p className="history-note">仅此浏览器的模拟记录，无真实交易或配送。</p><ol className="order-list">{orders.map((order) => <li className="order-card" key={order.id}><div className="order-card-heading"><span className="overline">SIMULATED ORDER</span><span className="order-badge">模拟完成</span></div><h3>{order.id}</h3><time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleString('zh-CN')}</time><ul>{order.items.map((item) => <li key={item.productId}><span>{item.name}<small> × {item.quantity}</small></span><span>{formatMoney(item.unitPriceCents * item.quantity)}</span></li>)}</ul><dl className="order-summary"><div><dt>优惠</dt><dd>−{formatMoney(order.totals.discountCents)}</dd></div><div><dt>模拟运费</dt><dd>{formatMoney(order.totals.shippingCents)}</dd></div><div><dt>模拟合计</dt><dd>{formatMoney(order.totals.totalCents)}</dd></div></dl></li>)}</ol></>}
      </Modal>}
      {panel === 'demo' && <Modal title="SDLC 演示" onClose={closePanel} wide>
        <div className="sdlc-intro"><p className="overline">FROM AN IDEA TO A WORKING EXPERIENCE</p><h3>小小店铺，完整旅程。</h3><p>以一个轻量电商示例，展示软件从需求到验证与交付的开发生命周期。</p></div>
        <ol className="sdlc-steps">{[
          ['01', '定义需求', '明确商品、购物袋、优惠与模拟结算的边界，保留可验证的验收标准。'],
          ['02', '实现与测试', 'React / TypeScript 界面与独立领域逻辑，使用单元测试和浏览器测试验证行为。'],
          ['03', '评审与交付', '通过 Issue、PR 模板与 CI 配置支持可追溯的协作流程。实际结果需在仓库查看。'],
        ].map(([index, title, description]) => <li key={index}><span className="overline">{index}</span><div><h4>{title}</h4><p>{description}</p></div></li>)}</ol>
        <div className="sdlc-boundary"><h4>这是体验说明，不是操作面板。</h4><p>此界面不会创建 Issue、提交代码或触发部署，不展示未经验证的实时 CI 状态。没有网络请求、真实支付或后台服务。</p><p>购物袋与模拟订单使用浏览器本地存储；存储不可用时，会降级为当前页面的内存体验。</p></div>
        <button type="button" className="primary-button" onClick={closePanel}>了解了，继续体验<ArrowRight size={18} aria-hidden="true" /></button>
      </Modal>}
    </>
  );
}
