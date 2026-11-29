// App Maya DIY – Catalog + liên hệ Zalo/Facebook. Không giỏ hàng, không thanh toán, không tài khoản.
const $ = (s, el = document) => el.querySelector(s);
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const norm = (s = "") => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
const vnd = (n) => (n == null ? "" : n.toLocaleString("vi-VN") + "₫");

const S = { config: null, products: [], popular: [], pcats: [], postcats: [], posts: [], courses: [], shop: { cat: 0, q: "", limit: 24 }, lib: { group: -1 } };

const IC = {
  zalo: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3C6.5 3 2 6.8 2 11.5c0 2.6 1.4 4.9 3.6 6.5L5 21l3.4-1.7c1.1.3 2.3.5 3.6.5 5.5 0 10-3.8 10-8.5S17.5 3 12 3z"/></svg>',
  fb: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.5 2 2 6.1 2 11.2c0 2.9 1.4 5.5 3.7 7.2V22l3.4-1.9c.9.3 1.9.4 2.9.4 5.5 0 10-4.1 10-9.2S17.5 2 12 2zm1 12.4l-2.5-2.7-5 2.7 5.5-5.8 2.6 2.7 4.9-2.7z"/></svg>',
  corset: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width=".6" aria-hidden="true"><path d="M7 3c2 3 2 6 0 9 2 3 2 6 0 9h10c-2-3-2-6 0-9-2-3-2-6 0-9z"/><path d="M10 7l4 2M10 11l4 2M10 15l4 2"/></svg>',
  search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
};

/* ---------- tiện ích ---------- */
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2200); }
function copyText(text) {
  try { if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).then(() => true, () => fallbackCopy(text)); } catch {}
  return Promise.resolve(fallbackCopy(text));
}
function fallbackCopy(text) {
  const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch {} ta.remove(); return ok;
}
const img = (src, alt = "", eager = false) => src ? `<img src="${esc(src)}" alt="${esc(alt)}" ${eager ? "" : 'loading="lazy"'} decoding="async" onerror="this.remove()">` : "";
const fmtDate = (d) => { try { return new Date(d).toLocaleDateString("vi-VN"); } catch { return ""; } };

function priceHtml(p) {
  if (p.min != null && p.max != null && p.min !== p.max) return `${vnd(p.min)} – ${vnd(p.max)}`;
  if (p.sale != null && p.regular != null && p.sale < p.regular) return `${vnd(p.sale)}<s>${vnd(p.regular)}</s>`;
  if (p.price) return vnd(p.price);
  return "Liên hệ báo giá";
}

// Lọc HTML bài viết từ website: chỉ giữ thẻ an toàn để hiển thị.
const ALLOWED = new Set("p br b strong i em u h1 h2 h3 h4 h5 ul ol li a img figure figcaption blockquote table thead tbody tr td th span div hr".split(" "));
function sanitize(html = "") {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const walk = (node) => {
    [...node.children].forEach((el) => {
      const tag = el.tagName.toLowerCase();
      if (!ALLOWED.has(tag)) { if (["script", "style", "iframe", "object", "embed", "form", "input", "button", "svg", "video", "audio"].includes(tag)) el.remove(); else { walk(el); el.replaceWith(...el.childNodes); } return; }
      [...el.attributes].forEach((a) => {
        const n = a.name.toLowerCase();
        const keep = (tag === "a" && n === "href" && /^https?:/i.test(a.value)) || (tag === "img" && (n === "src" && /^https:/i.test(a.value) || n === "alt")) || (["td", "th"].includes(tag) && ["colspan", "rowspan"].includes(n));
        if (!keep) el.removeAttribute(a.name);
      });
      if (tag === "img" && !el.getAttribute("src")) { const ds = el.getAttribute("data-src"); if (ds) el.setAttribute("src", ds); else { el.remove(); return; } }
      if (tag === "img") { el.setAttribute("loading", "lazy"); el.setAttribute("decoding", "async"); }
      if (tag === "a") { el.setAttribute("target", "_blank"); el.setAttribute("rel", "noopener"); }
      walk(el);
    });
  };
  walk(doc.body.firstChild);
  return doc.body.firstChild.innerHTML.replace(/(<p>\s*(&nbsp;)?\s*<\/p>)+/g, "");
}

/* ---------- thành phần ---------- */
const head = () => `<div class="topbar">${S.config.brand.logo ? `<img class="logo" src="${esc(S.config.brand.logo)}" alt="MAYA DIY" onerror="this.outerHTML='<div class=wordmark>MAYA DIY<small>KHÉO TAY MAY VÁ</small></div>'">` : ""}<a class="round" href="#/lien-he" aria-label="Liên hệ" style="color:var(--zalo)">${IC.zalo}</a></div>`;
const productCard = (p) => `<a class="pcard" href="#/san-pham/${p.id}"><div class="ph">${img(p.images[0]?.thumb, p.name)}</div><div class="in"><span class="nm">${esc(p.name)}</span><span class="price">${priceHtml(p)}</span>${p.inStock ? "" : '<span class="oos">Tạm hết hàng</span>'}</div></a>`;
const courseOf = (c) => S.courses.find((x) => x.slug === c.slug) || {};
const courseCard = (c) => `<a class="ccard" href="#/khoa-hoc/${esc(c.slug)}"><div class="ph">${img(courseOf(c).image?.thumb, c.name)}</div><div class="in"><b>${esc(c.name)}</b><span class="pill">${esc(c.mode)}</span></div></a>`;
const courseRow = (c) => `<a class="row" href="#/khoa-hoc/${esc(c.slug)}"><div class="ph">${img(courseOf(c).image?.thumb, c.name)}</div><div class="in"><b>${esc(c.name)}</b><span>${esc(c.mode)} · Học phí: ${esc(c.fee || "liên hệ tư vấn")}</span></div></a>`;
const postRow = (p) => `<a class="row" href="#/bai-viet/${p.id}"><div class="ph">${img(p.image?.thumb, p.title)}</div><div class="in"><span>${fmtDate(p.date)}</span><b>${esc(p.title)}</b></div></a>`;
function contactCta(msg, zaloLabel = "Hỏi mua qua Zalo") {
  const c = S.config.contact;
  return `<div class="cta">
    <a class="btn zalo" href="${esc(c.zaloUrl)}" target="_blank" rel="noopener" data-ask="${esc(msg)}">${IC.zalo}${esc(zaloLabel)}</a>
    <a class="btn fb" href="${esc(c.messengerUrl)}" target="_blank" rel="noopener" data-ask="${esc(msg)}">${IC.fb}Liên hệ Facebook</a>
    <span class="hint">Nội dung hỏi được chép sẵn, bạn chỉ cần dán vào khung chat.</span></div>`;
}

/* ---------- các mục chính ---------- */
function renderHome() {
  const cfg = S.config;
  const featured = cfg.courses.items.filter((c) => c.featured);
  const pop = S.popular.map((id) => S.products.find((p) => p.id === id)).filter(Boolean);
  const best = (pop.length >= 4 ? pop : S.products).slice(0, 6);
  $("#v-home").innerHTML = `${head()}
    <div class="banners">${cfg.banners.map((b) => `<a class="hero" href="${esc(b.link || "#/")}">${IC.corset}<span class="eyebrow">${esc(b.eyebrow)}</span><h3>${esc(b.title)}</h3><p>${esc(b.text)}</p></a>`).join("")}</div>
    <div class="sec"><h2>Khóa học nổi bật</h2><a href="#/khoa-hoc">Xem tất cả</a></div>
    <div class="hscroll">${(featured.length ? featured : cfg.courses.items.slice(0, 4)).map(courseCard).join("")}</div>
    <div class="sec"><h2>Phụ liệu bán chạy</h2><a href="#/phu-lieu">Xem tất cả</a></div>
    <div class="grid">${best.map(productCard).join("")}</div>
    <div class="sec"><h2>Tin tức & hoạt động</h2><a href="#/thu-vien">Thư viện</a></div>
    ${S.posts.slice(0, 4).map(postRow).join("")}`;
}

function renderCourses() {
  const items = S.config.courses.items;
  const modes = ["Tất cả", ...new Set(items.map((c) => (c.mode.startsWith("Online") ? "Online" : "Trực tiếp")))];
  $("#v-courses").innerHTML = `<h1 class="ttl">Khóa học</h1>
    <div class="chips">${modes.map((m, i) => `<button class="chip" data-mode="${esc(m)}" aria-pressed="${i === 0}">${esc(m)}</button>`).join("")}</div>
    <div id="clist">${items.map(courseRow).join("")}</div>
    <p class="foot">Đăng ký học được Maya DIY tư vấn và xác nhận trực tiếp qua Zalo hoặc Facebook.</p>`;
  $("#v-courses").querySelectorAll(".chip").forEach((ch) => ch.addEventListener("click", () => {
    $("#v-courses").querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", x === ch));
    const m = ch.dataset.mode;
    $("#clist").innerHTML = items.filter((c) => m === "Tất cả" || (m === "Online") === c.mode.startsWith("Online")).map(courseRow).join("");
  }));
}

function renderShop() {
  const cats = [{ id: 0, name: "Tất cả" }, ...S.pcats.slice().sort((a, b) => b.count - a.count)];
  $("#v-shop").innerHTML = `<h1 class="ttl">Phụ liệu may</h1>
    <label class="search">${IC.search}<input id="q" type="search" enterkeyhint="search" placeholder="Tìm ren, gọng, khoen, kim…" aria-label="Tìm sản phẩm" autocomplete="off"></label>
    <div class="chips">${cats.map((c) => `<button class="chip" data-cat="${c.id}" aria-pressed="${c.id === S.shop.cat}">${esc(c.name)}</button>`).join("")}</div>
    <div class="grid" id="pgrid"></div><div id="pmore"></div>`;
  const q = $("#q"); q.value = S.shop.q;
  q.addEventListener("input", () => { S.shop.q = q.value; S.shop.limit = 24; fillShop(); });
  $("#v-shop").querySelectorAll(".chip").forEach((ch) => ch.addEventListener("click", () => {
    S.shop.cat = +ch.dataset.cat; S.shop.limit = 24;
    $("#v-shop").querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", x === ch)); fillShop();
  }));
  fillShop();
}
function fillShop() {
  const words = norm(S.shop.q).split(/\s+/).filter(Boolean);
  const list = S.products.filter((p) => (!S.shop.cat || p.cats.includes(S.shop.cat)) && words.every((w) => p._k.includes(w)));
  $("#pgrid").innerHTML = list.length ? list.slice(0, S.shop.limit).map(productCard).join("") : `<p class="empty" style="grid-column:1/-1">Không tìm thấy sản phẩm phù hợp. Bạn có thể hỏi trực tiếp Maya DIY qua Zalo.</p>`;
  $("#pmore").innerHTML = list.length > S.shop.limit ? `<button class="more" id="morebtn">Xem thêm (${list.length - S.shop.limit})</button>` : "";
  $("#morebtn")?.addEventListener("click", () => { S.shop.limit += 24; fillShop(); });
}

function libGroups() {
  return S.config.library.groups.map((g) => ({ label: g.label, ids: S.postcats.filter((c) => g.categories.some((n) => norm(n) === norm(c.name))).map((c) => c.id) }));
}
function renderLibrary() {
  const groups = libGroups();
  $("#v-library").innerHTML = `<h1 class="ttl">Thư viện</h1>
    <div class="chips"><button class="chip" data-g="-1" aria-pressed="${S.lib.group === -1}">Tất cả</button>${groups.map((g, i) => `<button class="chip" data-g="${i}" aria-pressed="${S.lib.group === i}">${esc(g.label)}</button>`).join("")}</div>
    <div id="lib"></div>`;
  $("#v-library").querySelectorAll(".chip").forEach((ch) => ch.addEventListener("click", () => {
    S.lib.group = +ch.dataset.g; $("#v-library").querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", x === ch)); fillLibrary(groups);
  }));
  fillLibrary(groups);
}
function fillLibrary(groups) {
  const g = groups[S.lib.group];
  const posts = g ? S.posts.filter((p) => p.cats.some((c) => g.ids.includes(c))) : S.posts;
  const withImg = posts.filter((p) => p.image).slice(0, 10);
  $("#lib").innerHTML = posts.length ? `
    <div class="masonry">${withImg.map((p) => `<a class="tile" href="#/bai-viet/${p.id}">${img(p.image.thumb, p.title)}<span class="cap">${esc(p.title)}</span></a>`).join("")}</div>
    <div class="sec"><h2>Bài viết</h2></div>${posts.slice(0, 30).map(postRow).join("")}` : `<p class="empty">Chưa có bài viết trong nhóm này.</p>`;
}

function renderContact() {
  const c = S.config.contact;
  const L = (bg, label, title, sub, href) => `<a class="li" href="${esc(href)}" target="_blank" rel="noopener"><span class="ic" style="background:${bg}">${label}</span><span class="in"><b>${esc(title)}</b><span>${esc(sub)}</span></span><span style="color:var(--mute)">›</span></a>`;
  $("#v-contact").innerHTML = `<h1 class="ttl">Liên hệ</h1>
    <div class="list">
      ${L("var(--zalo)", "Zalo", "Zalo Maya DIY", c.zaloDisplay, c.zaloUrl)}
      ${L("var(--fb)", "f", c.facebookName, "Nhắn tin qua Messenger", c.messengerUrl)}
      ${L("var(--deep)", "www", "Website", c.website.replace(/^https?:\/\//, ""), c.website)}
      ${c.instagram ? L("#c1355b", "IG", "Instagram", "@maya.bui", c.instagram) : ""}
      ${c.youtube ? L("#d33", "YT", "YouTube", "Kênh Maya DIY", c.youtube) : ""}
    </div>
    <div class="sec"><h2>Studio</h2></div>
    <div class="list">
      <a class="li" href="https://maps.apple.com/?q=${encodeURIComponent(c.address)}" target="_blank" rel="noopener"><span class="ic" style="background:var(--rose);color:var(--deep)">⌂</span><span class="in"><b>Địa chỉ</b><span>${esc(c.address)}</span></span><span style="color:var(--mute)">›</span></a>
      <div class="li"><span class="ic" style="background:var(--rose);color:var(--deep)">☎</span><span class="in"><b>Hotline</b><span>${esc(c.hotline)}</span></span><a class="smallbtn" href="tel:${esc(c.zaloPhone)}">Gọi</a><button class="smallbtn" data-copy="${esc(c.zaloPhone)}">Chép số</button></div>
    </div>
    <p class="foot">Dữ liệu cập nhật tự động từ mayadiy.vn${S.updated ? ` · lần cuối ${fmtDate(S.updated)}` : ""}</p>`;
}

/* ---------- trang chi tiết ---------- */
function detail(html) {
  const d = $("#detail"); d.innerHTML = `<div class="dhead"><a class="round" href="#" data-back aria-label="Quay lại">‹</a><button class="round" data-share aria-label="Chia sẻ">⤴</button></div>${html}`;
  d.hidden = false; d.scrollTop = 0;
}
function showProduct(id) {
  const p = S.products.find((x) => x.id === +id);
  if (!p) return detail(`<div class="dbody"><p class="empty">Không tìm thấy sản phẩm này. Có thể sản phẩm đã ngừng bán.</p></div>`);
  const ref = `${p.name}${p.sku ? ` (mã ${p.sku})` : ` (mã ${p.id})`}`;
  const catNames = p.cats.map((c) => S.pcats.find((x) => x.id === c)?.name).filter(Boolean);
  const imgs = p.images.length ? p.images : [{}];
  detail(`<div class="gallery">${imgs.map((i, k) => `<div class="ph">${img(i.src, i.alt || p.name, k === 0)}</div>`).join("")}</div>
    ${imgs.length > 1 ? `<div class="gcount">Vuốt để xem ${imgs.length} ảnh</div>` : ""}
    <div class="dbody">${catNames.slice(0, 2).map((n) => `<span class="pill">${esc(n)}</span>`).join(" ")}
      <h1>${esc(p.name)}</h1><div class="price">${priceHtml(p)}</div>${p.inStock ? "" : '<div class="oos">Tạm hết hàng, hỏi Maya DIY để đặt trước</div>'}
      <div class="code"><span>Mã sản phẩm <b>${esc(p.sku || String(p.id))}</b></span><button class="smallbtn" data-copy="${esc(ref)}">Sao chép</button></div>
      ${p.short ? `<h4>Mô tả</h4><p class="prose">${esc(p.short)}</p>` : ""}
      ${p.html ? `<h4>Chi tiết</h4><div class="prose">${sanitize(p.html)}</div>` : ""}
      <h4>Cách mua</h4><p class="prose">Bấm nút Zalo hoặc Facebook để nhắn cho Maya DIY. Nhân viên sẽ xác nhận mẫu, số lượng, giá và phí giao hàng trực tiếp với bạn.</p>
    </div>${contactCta(`Chào Maya DIY, mình muốn hỏi mua: ${ref}`)}`);
}
function showCourse(slug) {
  const c = S.config.courses.items.find((x) => x.slug === slug);
  if (!c) return detail(`<div class="dbody"><p class="empty">Không tìm thấy khóa học này.</p></div>`);
  const d = courseOf(c);
  detail(`<div class="gallery"><div class="ph">${img(d.image?.src, c.name, true)}</div></div>
    <div class="dbody"><span class="pill">${esc(c.mode)}</span><h1>${esc(c.name)}</h1>
      <div class="code"><span>Học phí <b>${esc(c.fee || "Liên hệ tư vấn")}</b></span></div>
      <h4>Nội dung khóa học</h4>
      ${d.html ? `<div class="prose">${sanitize(d.html)}</div>` : `<p class="prose">${esc(d.excerpt || "Xem chi tiết chương trình trên website Maya DIY.")}</p>`}
      ${d.link ? `<a class="weblink" href="${esc(d.link)}" target="_blank" rel="noopener">Xem trang khóa học trên website ›</a>` : ""}
      <h4>Đăng ký học</h4><p class="prose">Bạn nhắn Zalo hoặc Facebook để được tư vấn. Maya DIY sẽ xem xét, xác minh thông tin và xác nhận trực tiếp. App không tự đăng ký hay thu tiền.</p>
    </div>${contactCta(`Chào Maya DIY, mình muốn được tư vấn: ${c.name} (${c.mode})`, "Tư vấn qua Zalo")}`);
}
function showPost(id) {
  const p = S.posts.find((x) => x.id === +id);
  if (!p) return detail(`<div class="dbody"><p class="empty">Không tìm thấy bài viết này.</p></div>`);
  detail(`${p.image ? `<div class="gallery"><div class="ph" style="aspect-ratio:4/3">${img(p.image.src, p.title, true)}</div></div>` : '<div style="height:20px"></div>'}
    <div class="dbody"><span class="pill">${fmtDate(p.date)}</span><h1>${esc(p.title)}</h1><div class="prose">${sanitize(p.html)}</div>
    <a class="weblink" href="${esc(p.link)}" target="_blank" rel="noopener">Xem bài trên website ›</a><div style="height:30px"></div></div>`);
}

/* ---------- điều hướng ---------- */
const TABS = { "": "home", "khoa-hoc": "courses", "phu-lieu": "shop", "thu-vien": "library", "lien-he": "contact", "san-pham": "shop", "bai-viet": "library" };
let current = "home", navCount = 0;
function route() {
  const [, a = "", b] = location.hash.replace(/^#/, "").split("/");
  const tab = TABS[a] || "home";
  current = tab;
  document.querySelectorAll(".view").forEach((v) => (v.hidden = v.dataset.tab !== tab));
  document.querySelectorAll(".tab").forEach((t) => (t.dataset.tab === tab ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
  const d = $("#detail");
  if (a === "san-pham" && b) showProduct(b);
  else if (a === "khoa-hoc" && b) showCourse(decodeURIComponent(b));
  else if (a === "bai-viet" && b) showPost(b);
  else { d.hidden = true; d.innerHTML = ""; }
}
window.addEventListener("hashchange", () => { navCount++; route(); });

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-ask],[data-copy],[data-back],[data-share],.tab");
  if (!t) return;
  if (t.matches(".tab") && location.hash === t.getAttribute("href")) { $(`#v-${t.dataset.tab}`).scrollTo({ top: 0, behavior: "smooth" }); return; }
  if (t.dataset.ask) { copyText(t.dataset.ask).then((ok) => toast(ok ? "Đã chép nội dung hỏi. Dán vào khung chat để gửi." : "Đang mở chat…")); return; }
  if (t.dataset.copy) { e.preventDefault(); copyText(t.dataset.copy).then((ok) => toast(ok ? "Đã sao chép" : "Không sao chép được, bạn hãy giữ và chọn chữ")); return; }
  if (t.hasAttribute("data-back")) {
    e.preventDefault();
    if (navCount > 0) history.back();
    else location.hash = { home: "#/", courses: "#/khoa-hoc", shop: "#/phu-lieu", library: "#/thu-vien", contact: "#/lien-he" }[current];
    return;
  }
  if (t.hasAttribute("data-share")) {
    const title = $("#detail h1")?.textContent || "Maya DIY";
    if (navigator.share) navigator.share({ title, url: location.href }).catch(() => {});
    else copyText(location.href).then(() => toast("Đã chép đường dẫn"));
  }
});

/* ---------- khởi động ---------- */
async function load(path) { const r = await fetch(path, { cache: "no-cache" }); if (!r.ok) throw new Error(path); return r.json(); }
async function start() {
  $("#v-home").innerHTML = `<div class="skeleton" style="margin-top:60px"></div><div class="skeleton" style="margin-top:16px"></div>`;
  try {
    const [config, products, cats, posts, courses] = await Promise.all([load("config/site.json"), load("data/products.json"), load("data/categories.json"), load("data/posts.json"), load("data/courses.json")]);
    S.config = config; S.products = products.items; S.popular = products.popular || []; S.updated = products.updated;
    S.products.forEach((p) => (p._k = norm(`${p.name} ${p.sku} ${p.short}`)));
    S.pcats = cats.product.filter((c) => S.products.some((p) => p.cats.includes(c.id)));
    S.postcats = cats.post; S.posts = posts.items; S.courses = courses.items;
  } catch (e) {
    $("#v-home").innerHTML = `<p class="empty" style="margin-top:80px">Không tải được dữ liệu. Bạn kiểm tra kết nối mạng rồi mở lại app nhé.</p><button class="more" onclick="location.reload()">Thử lại</button>`;
    return;
  }
  renderHome(); renderCourses(); renderShop(); renderLibrary(); renderContact(); route();
}
start();

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
