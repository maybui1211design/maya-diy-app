// Lấy dữ liệu từ mayadiy.vn (chỉ đọc) và ghi ra public/data/*.json cho app.
// Chạy: node scripts/fetch-data.mjs   (GitHub Actions chạy tự động mỗi vài giờ)
import { readFile, writeFile, mkdir } from "node:fs/promises";

const SITE = process.env.SITE_URL || "https://mayadiy.vn";
const OUT = new URL("../public/data/", import.meta.url);
const CONFIG = new URL("../public/config/site.json", import.meta.url);
const UA = "MayaDIY-App-DataSync/1.0";

async function getJSON(path, { allow404 = false } = {}) {
  const url = SITE + path;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
      if (allow404 && (res.status === 404 || res.status === 400)) return { data: null, res };
      if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
      return { data: await res.json(), res };
    } catch (e) {
      if (attempt === 3) throw new Error(`${url}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

async function getAll(pathBase, perPage = 100, maxPages = 40, { keepPartial = false } = {}) {
  const out = [];
  for (let page = 1; page <= maxPages; page++) {
    const sep = pathBase.includes("?") ? "&" : "?";
    let data, res;
    try {
      ({ data, res } = await getJSON(`${pathBase}${sep}per_page=${perPage}&page=${page}`, { allow404: true }));
    } catch (e) {
      if (keepPartial && out.length) { console.log(`::warning::Dừng ở trang ${page}: ${e.message}`); break; }
      throw e;
    }
    if (!Array.isArray(data) || data.length === 0) break;
    out.push(...data);
    const total = Number(res.headers.get("x-wp-totalpages") || 0);
    if ((total && page >= total) || data.length < perPage) break;
  }
  return out;
}

const decode = (s = "") =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
   .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
   .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'")
   .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
   .replace(/&ndash;/g, "–").replace(/&mdash;/g, "—").replace(/&hellip;/g, "…");
const stripTags = (h = "") => decode(h.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
// Bỏ shortcode của WPBakery ([vc_row] ...) và thẻ nguy hiểm; phần còn lại app sẽ lọc thêm khi hiển thị.
const cleanHtml = (h = "") =>
  h.replace(/\[\/?[a-z_]+[^\]]*\]/gi, "")
   .replace(/<(script|style|iframe|form|noscript)[\s\S]*?<\/\1>/gi, "")
   .replace(/\son\w+="[^"]*"/gi, "")
   .trim();

function money(raw, minor = 0) {
  if (raw === undefined || raw === null || raw === "") return null;
  return Math.round(Number(raw) / Math.pow(10, minor));
}

function mapStoreProduct(p) {
  const pr = p.prices || {};
  const minor = pr.currency_minor_unit ?? 0;
  const range = pr.price_range || null;
  return {
    id: p.id,
    sku: p.sku || "",
    name: decode(p.name),
    link: p.permalink,
    price: money(pr.price, minor),
    regular: money(pr.regular_price, minor),
    sale: pr.sale_price && pr.sale_price !== pr.regular_price ? money(pr.sale_price, minor) : null,
    min: range ? money(range.min_amount, minor) : null,
    max: range ? money(range.max_amount, minor) : null,
    short: stripTags(p.short_description).slice(0, 600),
    html: cleanHtml(p.description || ""),
    images: (Array.isArray(p.images) ? p.images : Object.values(p.images || {})).filter((i) => i && i.src).map((i) => ({ thumb: i.thumbnail || i.src, src: i.src, alt: decode(i.alt || "") })),
    cats: (Array.isArray(p.categories) ? p.categories : Object.values(p.categories || {})).map((c) => c.id),
    inStock: p.is_in_stock !== false,
  };
}

async function fetchProducts() {
  try {
    const list = await getAll("/wp-json/wc/store/products?orderby=date&order=desc", 25, 40, { keepPartial: true });
    if (list.length) return { source: "store", items: list.map(mapStoreProduct) };
  } catch (e) {
    console.log(`::warning::Store API lỗi, chuyển sang wp/v2/product (không có giá): ${e.message}`);
  }
  const list = await getAll("/wp-json/wp/v2/product?_embed=wp:featuredmedia");
  return {
    source: "wp",
    items: list.map((p) => {
      const m = p._embedded?.["wp:featuredmedia"]?.[0];
      const sizes = m?.media_details?.sizes || {};
      const src = m?.source_url;
      return {
        id: p.id, sku: "", name: decode(p.title?.rendered), link: p.link,
        price: null, regular: null, sale: null, min: null, max: null,
        short: stripTags(p.excerpt?.rendered).slice(0, 600), html: cleanHtml(p.content?.rendered),
        images: src ? [{ thumb: (sizes.woocommerce_thumbnail || sizes.medium || {}).source_url || src, src, alt: "" }] : [],
        cats: p.product_cat || [], inStock: true,
      };
    }),
  };
}

async function fetchPopularIds() {
  try {
    const { data } = await getJSON("/wp-json/wc/store/products?orderby=popularity&order=desc&per_page=8");
    return Array.isArray(data) ? data.map((p) => p.id) : [];
  } catch { return []; }
}

function mediaOf(p) {
  const m = p._embedded?.["wp:featuredmedia"]?.[0];
  if (!m?.source_url) return null;
  const s = m.media_details?.sizes || {};
  return {
    thumb: (s.medium_large || s.medium || s.large || {}).source_url || m.source_url,
    src: (s.large || s.full || {}).source_url || m.source_url,
  };
}

function mapPost(p) {
  return {
    id: p.id, slug: p.slug, date: p.date, link: p.link,
    title: decode(p.title?.rendered), excerpt: stripTags(p.excerpt?.rendered).slice(0, 300),
    html: cleanHtml(p.content?.rendered), image: mediaOf(p), cats: p.categories || [],
  };
}

async function fetchCourse(c) {
  for (const type of ["pages", "posts"]) {
    const { data } = await getJSON(`/wp-json/wp/v2/${type}?slug=${encodeURIComponent(c.slug)}&_embed=wp:featuredmedia`, { allow404: true });
    if (Array.isArray(data) && data[0]) {
      const p = data[0];
      return { slug: c.slug, found: true, link: p.link, title: decode(p.title?.rendered), html: cleanHtml(p.content?.rendered), excerpt: stripTags(p.excerpt?.rendered).slice(0, 300), image: mediaOf(p) };
    }
  }
  console.warn("Không tìm thấy trang khóa học:", c.slug);
  return { slug: c.slug, found: false, link: `${SITE}/${c.slug}/` };
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const config = JSON.parse(await readFile(CONFIG, "utf8"));

  const [products, popular, productCats, posts, postCats] = await Promise.all([
    fetchProducts(),
    fetchPopularIds(),
    getAll("/wp-json/wp/v2/product_cat?hide_empty=true"),
    getAll("/wp-json/wp/v2/posts?_embed=wp:featuredmedia", 50, 4),
    getAll("/wp-json/wp/v2/categories?hide_empty=true"),
  ]);
  const courses = [];
  for (const c of config.courses.items) courses.push(await fetchCourse(c));

  if (!products.items.length) throw new Error("Không lấy được sản phẩm nào, dừng để giữ bản cũ.");

  const write = (name, obj) => writeFile(new URL(name, OUT), JSON.stringify(obj));
  const updated = new Date().toISOString();
  await write("products.json", { updated, source: products.source, popular, items: products.items });
  await write("categories.json", {
    product: productCats.filter((c) => c.count > 0 && c.slug !== "uncategorized").map((c) => ({ id: c.id, name: decode(c.name), parent: c.parent, count: c.count })),
    post: postCats.map((c) => ({ id: c.id, name: decode(c.name), count: c.count })),
  });
  await write("posts.json", { updated, items: posts.map(mapPost) });
  await write("courses.json", { updated, items: courses });
  console.log(`::notice::Xong: ${products.items.length} sản phẩm (${products.source}), ${posts.length} bài viết, ${courses.filter((c) => c.found).length}/${courses.length} trang khóa học.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
