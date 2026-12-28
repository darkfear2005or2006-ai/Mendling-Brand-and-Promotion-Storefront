const $ = id => document.getElementById(id);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const money = n => 'Rs ' + Math.round(n).toLocaleString('en-IN');

// id: [emoji, name, price, description, cross-sell id, on flash sale]
const P = {
  sneaker: ['👟','Sneaker Revival Kit',349,'Brush, foam and sole pen','lace',true],
  pro: ['✨','Sneaker Revival Pro',549,'Adds repaint pens and protector spray','lace'],
  denim: ['👖','Denim Patch Kit',299,'Iron-on patches and thread','sew',true],
  sew: ['🧵','Hostel Sewing Tin',199,'Needles, buttons and safety pins','denim'],
  cable: ['🔌','Cable Rescue Sleeves',149,'Heat-shrink sleeves for frayed chargers','tech'],
  tech: ['🎧','Gadget Cleaning Pen',249,'For earbuds, ports and screens','cable'],
  rain: ['🌧️','Rain Kit',399,'Seam tape and umbrella fixers','sneaker'],
  lace: ['🎀','Spare Lace Trio',129,'Three colours of flat laces','sneaker']
};

const personas = [
  {name:'Aarav, hostel student',geo:'Pune, college area',demo:'19, male, allowance',psy:'Frugal, practical',beh:'Buys during sales',picks:['sew','cable','denim','lace']},
  {name:'Meera, sneaker fan',geo:'Mumbai, metro',demo:'22, female, intern',psy:'Style-conscious, expressive',beh:'Follows drops, repeat buyer',picks:['pro','sneaker','lace','rain']},
  {name:'Kabir, young techie',geo:'Bengaluru, tech corridor',demo:'26, male, salaried',psy:'Values convenience',beh:'Orders online when something breaks',picks:['tech','cable','rain','pro']},
  {name:'Nisha, eco-minded',geo:'Kochi, rainy coast',demo:'24, female, designer',psy:'Cares about reducing waste',beh:'Researches first, brand loyal',picks:['rain','denim','sew','sneaker']}
];

let cart = load('cart', {}), points = 0, persona = load('persona', 0);
let coupon = false;
let user = load('user', null);
const pointsKey = () => user ? 'points:' + user : 'points';
let saleEnd = load('saleEnd', 0);
if (!saleEnd) { saleEnd = Date.now() + 6 * 3600e3; save('saleEnd', saleEnd); }
const onSale = id => P[id][5] && Date.now() < saleEnd;
const price = id => onSale(id) ? Math.round(P[id][2] * .8) : P[id][2];

const card = id => {
  const [icon, name, base, desc] = P[id];
  return `<article class="card"><div class="pic" aria-hidden="true">${icon}</div><h3>${name}</h3><p>${desc}</p>
  <p>${onSale(id) ? `<del>${money(base)}</del>` : ''}<b>${money(price(id))}</b></p><button data-add="${id}">Add to cart</button></article>`;
};

function renderStore() {
  $('featured').innerHTML = personas[persona].picks.map(card).join('');
  $('forWho').textContent = 'Showing picks for ' + personas[persona].name + '.';
  $('products').innerHTML = Object.keys(P).map(card).join('');
}

function totals() {
  const sub = Object.entries(cart).reduce((s, [id, q]) => s + price(id) * q, 0);
  const off = coupon ? Math.round(sub * .1) : 0;
  const ship = !sub || sub - off >= 999 ? 0 : 79;
  const used = $('redeem').checked ? Math.min(points, sub - off) : 0;
  return {sub, off, ship, used, total: sub - off - used + ship};
}

function renderCart() {
  const ids = Object.keys(cart), t = totals();
  $('cart').innerHTML = ids.map(id => `<div class="line"><span>${P[id][1]}: ${money(price(id))} × ${cart[id]}</span>
    <span><button data-less="${id}" aria-label="Remove one">−</button> <button data-add="${id}" aria-label="Add one">+</button></span></div>`).join('') || '<p>Your cart is empty. Add a kit above.</p>';
  $('upsell').innerHTML = cart.sneaker ? `<div class="offer">Upgrade to Sneaker Revival Pro for ${money(price('pro') - price('sneaker'))} more. <button data-upgrade>Upgrade kit</button></div>` : '';
  const cross = [...new Set(ids.map(id => P[id][4]))].filter(id => !cart[id]).slice(0, 2);
  $('cross').innerHTML = cross.length ? '<p>Goes well with your kits:</p>' + cross.map(id => `<div class="line">${P[id][0]} ${P[id][1]}, ${money(price(id))}<button data-add="${id}">Add</button></div>`).join('') : '';
  const left = 999 - (t.sub - t.off);
  $('shipText').textContent = left > 0 ? `Add ${money(left)} more for free shipping.` : 'You have free shipping.';
  $('shipBar').value = t.sub - t.off;
  $('points').textContent = points;
  $('count').textContent = Object.values(cart).reduce((a, b) => a + b, 0);
  $('totals').innerHTML = `Subtotal ${money(t.sub)}<br>Coupon −${money(t.off)}<br>Points −${money(t.used)}<br>Shipping ${money(t.ship)}<br><b>Total ${money(t.total)}</b><br>You’ll earn ${Math.floor(t.total / 10)} points.`;
  $('checkout').disabled = !ids.length;
  save('cart', cart);
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const {add, less, upgrade, persona: p} = b.dataset;
  if (add) { cart[add] = (cart[add] || 0) + 1; $('orderMsg').textContent = '';
    if (!$('store').hidden) {
      $('toastText').textContent = P[add][1] + ' added.';
      $('toast').hidden = false;
      clearTimeout(window.toastTimer);
      window.toastTimer = setTimeout(() => $('toast').hidden = true, 3000);
    }
  }
  else if (less) { if (--cart[less] < 1) delete cart[less]; }
  else if (upgrade !== undefined) { if (--cart.sneaker < 1) delete cart.sneaker; cart.pro = (cart.pro || 0) + 1; }
  else if (p !== undefined) { persona = +p; save('persona', persona); renderPersonas(); renderStore(); }
  else return;
  renderCart();
});

$('apply').onclick = () => {
  coupon = $('coupon').value.trim().toUpperCase() === 'MEND10';
  $('couponMsg').textContent = coupon ? 'MEND10 applied: 10% off.' : 'That code is not valid. Try MEND10.';
  renderCart();
};
$('redeem').onchange = renderCart;
$('checkout').onclick = () => {
  const t = totals();
  points += Math.floor(t.total / 10) - t.used;
  save(pointsKey(), points);
  cart = {}; coupon = false; $('redeem').checked = false; $('coupon').value = ''; $('couponMsg').textContent = '';
  $('orderMsg').textContent = `Demo order placed. You now have ${points} points.`;
  renderCart();
};
async function hash(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map(n => n.toString(16).padStart(2, '0')).join('');
}
function renderAccount() {
  $('fields').hidden = !!user;
  $('logout').hidden = !user;
  $('accTitle').textContent = user ? 'Your account' : 'Log in or sign up';
  $('navAccount').textContent = user ? 'My account' : 'Log in';
  $('signMsg').textContent = user ? 'Logged in as ' + user + '. You have ' + load(pointsKey(), 0) + ' points.' : 'Demo only: accounts stay in this browser. Don’t use a real password.';
  points = load(pointsKey(), 0);
  $('redeem').checked = false;
  renderCart();
}
$('account').onsubmit = async e => {
  e.preventDefault();
  const action = e.submitter?.value || 'login';
  const email = $('email').value.trim().toLowerCase();
  const pass = await hash(email + $('password').value);
  const users = load('users', {});
  if (action === 'signup') {
    if (users[email]) return $('signMsg').textContent = 'That email already has an account. Log in instead.';
    users[email] = pass;
    save('users', users);
  } else if (users[email] !== pass) {
    return $('signMsg').textContent = 'Wrong email or password. New here? Press Sign up.';
  }
  if ($('tips').checked) save('emails', [...new Set([...load('emails', []), email])]);
  user = email; save('user', user);
  e.target.reset();
  renderAccount();
};
$('logout').onclick = () => { user = null; save('user', user); renderAccount(); };

let saleOver = Date.now() >= saleEnd;
function tick() {
  const s = Math.max(0, Math.floor((saleEnd - Date.now()) / 1000));
  $('timer').textContent = s ? 'Ends in ' + [s / 3600, s % 3600 / 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':') : 'Sale ended.';
  if (!s && !saleOver) { saleOver = true; renderStore(); renderAccount(); }
}

// Marketer page
function renderPersonas() {
  $('personas').innerHTML = personas.map((p, i) => `<button class="card persona" data-persona="${i}" aria-pressed="${i === persona}">
  <h3>${p.name}</h3><p><b>Geographic:</b> ${p.geo}</p><p><b>Demographic:</b> ${p.demo}</p><p><b>Psychographic:</b> ${p.psy}</p><p><b>Behavioural:</b> ${p.beh}</p></button>`).join('');
}

const tools = load('tools', [
  ['Advertising','ATL','Metro posters and YouTube ads'],
  ['Sales promotion','BTL','Flash sales and MEND10'],
  ['Personal selling','BTL','Stall with live repairs at college fests'],
  ['Public relations','BTL','Free mending drive with a local newspaper story'],
  ['Direct marketing','BTL','Weekly repair-tip email'],
  ['Sponsorship','BTL','Sponsor a campus sustainability week']
]);
function renderMix() {
  const atl = tools.filter(t => t[1] === 'ATL').length;
  $('mix').textContent = `Current mix: ${atl} ATL, ${6 - atl} BTL.`;
}
$('planner').innerHTML = tools.map(([n, type, plan], i) => `<div class="line"><b>${n}</b>
  <input type="text" data-tool="${i}" data-field="2" value="${plan.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" aria-label="${n} plan">
  <select data-tool="${i}" data-field="1" aria-label="${n} line">${['ATL','BTL'].map(x => `<option ${x === type ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`).join('');
$('planner').oninput = e => {
  tools[e.target.dataset.tool][e.target.dataset.field] = e.target.value;
  save('tools', tools); renderMix();
};

const sales = [['Mendling',12],['Competitor A',40],['Competitor B',28],['All others',70]];
$('shareInputs').innerHTML = sales.map(([n, v], i) => `<label class="line">${n} sales<input type="number" min="0" value="${v}" data-i="${i}"></label>`).join('');
function renderChart() {
  const total = sales.reduce((s, x) => s + x[1], 0);
  $('chart').innerHTML = total ? sales.map(([n, v], i) => `<p>${n}: <b>${(v / total * 100).toFixed(1)}%</b></p><div class="bar ${i ? '' : 'us'}" style="width:${v / total * 100}%"></div>`).join('') + `<p>Total market: Rs ${total} lakh</p>` : '<p>Enter at least one sales figure above zero.</p>';
}
$('shareInputs').oninput = e => { sales[e.target.dataset.i][1] = Math.max(0, +e.target.value || 0); renderChart(); };

function route() {
  const h = location.hash;
  const page = h === '#market' ? 'market' : h === '#login' ? 'loginPage' : h === '#cartBox' ? 'cartPage' : 'store';
  ['store', 'market', 'loginPage', 'cartPage'].forEach(id => $(id).hidden = id !== page);
  document.querySelectorAll('nav a').forEach(a => a.toggleAttribute('aria-current', a.hash === (page === 'store' ? '#store' : h)));
  $('toast').hidden = true;
  scrollTo(0, 0);
}
addEventListener('hashchange', route);

renderStore(); renderCart(); renderPersonas(); renderMix(); renderChart(); route(); tick();
setInterval(tick, 1000);
