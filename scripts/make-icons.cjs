// Tạo biểu tượng tạm cho app (chữ MAYA DIY trên nền hồng). Sẽ thay bằng logo chính thức khi có file gốc.
const { chromium } = require("playwright");
const path = require("path");
(async () => {
  const b = await chromium.launch();
  for (const [name, size] of [["icon-512.png", 512], ["icon-192.png", 192], ["apple-touch-icon.png", 180]]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<body style="margin:0;width:${size}px;height:${size}px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(150deg,#f9e3e6,#e9b8bf);font-family:Georgia,'Times New Roman',serif;color:#8f4a5a">
      <div style="font-size:${size*0.2}px;letter-spacing:.06em;font-weight:600;line-height:1">MAYA</div>
      <div style="font-size:${size*0.11}px;letter-spacing:.35em;margin-top:${size*0.04}px;padding-left:.35em">DIY</div></body>`);
    await p.screenshot({ path: path.join(__dirname, "../public/icons", name) });
    await p.close();
  }
  await b.close();
})();
