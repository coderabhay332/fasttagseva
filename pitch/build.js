const pptxgen = require("pptxgenjs");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require(process.env.SKILL + "/scripts/apply_theme.js");

// Brand from frontend/my-app: navy gradient hero, yellow-400 accent, neo-brutalist cards
// (border-2 slate-900 + hard offset shadow), Baloo 2 headings, Inter body.
const THEME = {
  name: "TagSeva",
  headFontFace: "Baloo 2",
  bodyFontFace: "Inter",
  colors: {
    dk1: "0F172A", lt1: "FFFFFF", dk2: "0B1F4B", lt2: "EFF6FF",
    accent1: "1D4ED8", accent2: "FACC15", accent3: "76B900",
    accent4: "34D399", accent5: "475569", accent6: "F87171",
    hlink: "1D4ED8", folHlink: "475569",
  },
};
const HEX = THEME.colors;
const INK = HEX.dk1;

async function icon(Comp, color) {
  const svg = renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: 256 }));
  return "image/png;base64," + (await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer()).toString("base64");
}
async function gradientBg() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0B1F4B"/><stop offset="0.55" stop-color="#123A86"/><stop offset="1" stop-color="#1D4ED8"/>
    </linearGradient></defs>
    <rect width="1920" height="1080" fill="url(#g)"/>
    <circle cx="1700" cy="160" r="260" fill="#FACC15" opacity="0.10"/>
    <circle cx="1820" cy="980" r="380" fill="#FFFFFF" opacity="0.05"/>
    <path d="M0 960 Q960 900 1920 960" stroke="#FACC15" stroke-width="10" fill="none" stroke-dasharray="44 30" opacity="0.6"/>
  </svg>`;
  return "image/png;base64," + (await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9"; // 10 x 5.625
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.title = "TagSeva Pitch Deck";
  pres.author = "TagSeva";
  const C = pres.SchemeColor;
  const BG = await gradientBg();

  pres.defineSlideMaster({
    title: "Hero",
    background: { data: BG },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 1.55, w: 8.8, h: 1.3, fontSize: 60, bold: true, color: C.background1, align: "left", valign: "bottom", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "body", type: "body", x: 0.6, y: 2.95, w: 7.6, h: 1.1, fontSize: 20, color: C.background2, align: "left", valign: "top", margin: 0 }, text: "" } },
    ],
  });
  pres.defineSlideMaster({
    title: "Content",
    background: { color: C.background1 },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.28, w: 9, h: 0.8, fontSize: 34, bold: true, color: C.text1, align: "left", valign: "middle", margin: 0 }, text: "" } },
      { text: { text: "TagSeva  ·  tagseva.com", options: { x: 0.5, y: 5.2, w: 4, h: 0.3, fontSize: 10, color: C.accent5, margin: 0 } } },
    ],
    slideNumber: { x: 9.0, y: 5.2, w: 0.5, h: 0.3, fontSize: 10, color: C.accent5, align: "right" },
  });

  const names = ["FaFileAlt", "FaCar", "FaShieldAlt", "FaClock", "FaUserTie", "FaSearch", "FaCheckCircle", "FaUpload", "FaTruck", "FaBolt", "FaMicrochip", "FaRoad", "FaRupeeSign", "FaArrowRight"];
  const I = {};
  for (const n of names) I[n] = await icon(fa[n], INK);

  // Neo-brutalist primitives, matching `rounded-3xl border-2 border-slate-900 shadow-[6px_6px_0_0_#0F172A]`.
  const card = (s, x, y, w, h, name, fill = C.background1, shadow = 5) => {
    const o = shadow / 72;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + o, y: y + o, w, h, rectRadius: 0.18, fill: { color: C.text1 }, line: { color: C.text1, width: 2 }, objectName: name + " shadow" });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.18, fill: { color: fill }, line: { color: C.text1, width: 2 }, objectName: name });
  };
  const badge = (s, img, x, y, d, fill, name) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.04, y: y + 0.04, w: d, h: d, rectRadius: d * 0.28, fill: { color: C.text1 }, line: { color: C.text1, width: 2 }, objectName: name + " badge shadow" });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: d, h: d, rectRadius: d * 0.28, fill: { color: fill }, line: { color: C.text1, width: 2 }, objectName: name + " badge" });
    const p = d * 0.24;
    s.addImage({ data: img, x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, objectName: name + " icon" });
  };
  const pill = (s, text, x, y, w, fill, name) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.36, rectRadius: 0.18, fill: { color: fill }, line: { color: INK, width: 1.5 }, objectName: name });
    s.addText(text, { isTextBox: true, x, y, w, h: 0.36, margin: 0, align: "center", valign: "middle", fontSize: 11, bold: true, color: C.text1 });
  };
  const txt = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, valign: "top", fontSize: 14, color: C.text1, ...o });
  const head = (o) => ({ fontFace: THEME.headFontFace, bold: true, color: C.text1, ...o });

  // 1. Title
  pres.addSection({ title: "Intro" });
  let s = pres.addSlide({ masterName: "Hero", sectionTitle: "Intro" });
  pill(s, "AI-POWERED FASTAG PLATFORM", 0.6, 0.85, 2.9, C.accent2, "eyebrow");
  s.addText([{ text: "Tag" }, { text: "Seva", options: { color: C.accent2 } }], { placeholder: "title" });
  s.addText("FASTag onboarding with AI document verification and vehicle history checks — in minutes, not days.", { placeholder: "body" });
  txt(s, "tagseva.com", { x: 0.6, y: 4.45, w: 4, h: 0.35, fontSize: 16, bold: true, color: C.accent2 });

  // 2. Problem
  pres.addSection({ title: "Problem & Solution" });
  s = pres.addSlide({ masterName: "Content", sectionTitle: "Problem & Solution" });
  s.addText([{ text: "Getting a FASTag is " }, { text: "slow and risky", options: { color: C.accent1 } }], { placeholder: "title" });
  [[I.FaClock, "Slow KYC", "Agents check RC, ID and vehicle photos by hand. Customers wait days."],
   [I.FaShieldAlt, "Easy fraud", "Forged or mismatched documents pass a visual check."],
   [I.FaCar, "No history check", "Pending challans, expired insurance or blacklisted vehicles go unseen."],
  ].forEach(([ic, h, b], i) => {
    const x = 0.5 + i * 3.05;
    card(s, x, 1.35, 2.8, 3.45, "problem card " + (i + 1));
    badge(s, ic, x + 0.3, 1.65, 0.75, C.accent6, "problem " + (i + 1));
    txt(s, h, head({ x: x + 0.3, y: 2.6, w: 2.25, h: 0.5, fontSize: 19 }));
    txt(s, b, { x: x + 0.3, y: 3.15, w: 2.25, h: 1.5, fontSize: 13, color: C.accent5 });
  });

  // 3. Solution
  s = pres.addSlide({ masterName: "Content", sectionTitle: "Problem & Solution" });
  s.addText([{ text: "One platform, " }, { text: "two AI engines", options: { color: C.accent1 } }], { placeholder: "title" });
  [[I.FaFileAlt, "AI Document Verification", "OCR reads RC and ID, cross-checks with user input, flags tampering, scores confidence.", C.accent2],
   [I.FaSearch, "AI Vehicle History", "Challans, insurance, PUC, ownership and blacklist status rolled into one risk score.", C.accent4],
   [I.FaTruck, "End-to-end Operations", "UPI payments, doorstep delivery tracking and an admin dashboard.", C.background2],
  ].forEach(([ic, h, b, fill], i) => {
    const y = 1.3 + i * 1.25;
    card(s, 0.5, y, 8.9, 1.05, "solution row " + (i + 1), C.background1, 4);
    badge(s, ic, 0.72, y + 0.17, 0.7, fill, "solution " + (i + 1));
    txt(s, h, head({ x: 1.65, y: y + 0.13, w: 7.5, h: 0.4, fontSize: 18 }));
    txt(s, b, { x: 1.65, y: y + 0.55, w: 7.5, h: 0.4, fontSize: 13, color: C.accent5 });
  });

  // 4. How it works
  pres.addSection({ title: "Product" });
  s = pres.addSlide({ masterName: "Content", sectionTitle: "Product" });
  s.addText("How it works", { placeholder: "title" });
  [[I.FaUpload, "Upload", "RC, ID and vehicle photos"],
   [I.FaFileAlt, "AI reads", "OCR extracts and cross-checks fields"],
   [I.FaSearch, "AI checks history", "Challans, insurance, PUC, blacklist"],
   [I.FaCheckCircle, "Decision", "Clean cases auto-approved, risky ones flagged"],
  ].forEach(([ic, h, b], i) => {
    const x = 0.5 + i * 2.32;
    card(s, x, 1.3, 2.0, 2.75, "step card " + (i + 1), i === 3 ? C.accent2 : C.background1, 4);
    txt(s, String(i + 1).padStart(2, "0"), head({ x: x + 0.22, y: 1.42, w: 1, h: 0.5, fontSize: 22, color: C.accent1 }));
    badge(s, ic, x + 1.17, 1.48, 0.6, i === 3 ? C.background1 : C.background2, "step " + (i + 1));
    txt(s, h, head({ x: x + 0.22, y: 2.3, w: 1.6, h: 0.75, fontSize: 17 }));
    txt(s, b, { x: x + 0.22, y: 3.05, w: 1.6, h: 0.9, fontSize: 12, color: C.text1 });
  });
  card(s, 0.5, 4.38, 8.9, 0.6, "outcome band", C.text2, 4);
  txt(s, [{ text: "Result  ", options: { bold: true, color: C.accent2 } }, { text: "faster onboarding · less fraud · lower cost per tag", options: { color: C.background1 } }], { x: 0.8, y: 4.38, w: 8.4, h: 0.6, valign: "middle", fontSize: 15 });

  // 5. Engines
  s = pres.addSlide({ masterName: "Content", sectionTitle: "Product" });
  s.addText("Inside the AI engines", { placeholder: "title" });
  [["Document Verification", I.FaFileAlt, C.accent2, ["Extracts reg. no., owner, chassis/engine no., validity", "Matches across documents and user input", "Detects tampered, blurry or invalid uploads", "Confidence score + human review for edge cases"]],
   ["Vehicle History", I.FaCar, C.accent4, ["Pending and past traffic challans", "Insurance and PUC validity", "Ownership history and hypothecation", "Blacklist flags and overall risk score"]],
  ].forEach(([h, ic, fill, items], i) => {
    const x = 0.5 + i * 4.6;
    card(s, x, 1.3, 4.3, 3.65, "engine card " + (i + 1));
    badge(s, ic, x + 0.3, 1.55, 0.65, fill, "engine " + (i + 1));
    txt(s, h, head({ x: x + 1.1, y: 1.55, w: 3.0, h: 0.65, fontSize: 20, valign: "middle" }));
    txt(s, items.map((t, j) => ({ text: t, options: { bullet: { indent: 14 }, breakLine: j < items.length - 1, paraSpaceAfter: 8 } })), { x: x + 0.3, y: 2.45, w: 3.75, h: 2.4, fontSize: 13 });
  });

  // 6. Market
  pres.addSection({ title: "Market" });
  s = pres.addSlide({ masterName: "Content", sectionTitle: "Market" });
  s.addText([{ text: "Every vehicle in India " }, { text: "needs a FASTag", options: { color: C.accent1 } }], { placeholder: "title" });
  [["30+ cr", "registered vehicles in India", C.accent2], ["100%", "FASTag mandatory at national highway tolls since Feb 2021", C.background2], ["Every", "new vehicle, replacement and fleet sign-up needs KYC", C.accent4]]
    .forEach(([n, l, fill], i) => {
      const x = 0.5 + i * 3.05;
      card(s, x, 1.3, 2.8, 1.95, "stat card " + (i + 1), fill);
      txt(s, n, head({ x: x + 0.25, y: 1.4, w: 2.3, h: 0.9, fontSize: 44 }));
      txt(s, l, { x: x + 0.25, y: 2.35, w: 2.3, h: 0.8, fontSize: 12 });
    });
  txt(s, "Who we serve", head({ x: 0.5, y: 3.6, w: 4, h: 0.4, fontSize: 18 }));
  ["Vehicle owners", "Fleet operators", "Issuing banks", "Insurers", "Used-car platforms", "Vehicle lenders"].forEach((t, i) =>
    pill(s, t, 0.5 + i * 1.5, 4.15, 1.38, i < 3 ? C.accent2 : C.background2, "segment " + (i + 1)));
  txt(s, "Yellow: today  ·  Blue: next", { x: 0.5, y: 4.65, w: 4, h: 0.3, fontSize: 10, color: C.accent5 });

  // 7. Differentiators
  s = pres.addSlide({ masterName: "Content", sectionTitle: "Market" });
  s.addText("Why TagSeva wins", { placeholder: "title" });
  const H = (t, fill, color) => ({ text: t, options: { bold: true, fill: { color: fill }, color, fontFace: THEME.headFontFace, fontSize: 15 } });
  const rows = [
    [H("", C.background1, C.text1), H("Agent-led / manual", C.background2, C.text1), H("TagSeva", C.accent2, C.text1)],
    ...[["Onboarding time", "Days", "Minutes"], ["Document check", "Visual, by an agent", "AI OCR + cross-checks"], ["Fraud detection", "Inconsistent", "Tamper and mismatch flags"], ["Vehicle history", "Not checked", "Challans, insurance, PUC, blacklist"], ["Scale", "Hire more agents", "Software + GPU inference"]]
      .map(r => r.map((c, j) => ({ text: c, options: { bold: j !== 1, color: j === 1 ? C.accent5 : C.text1 } }))),
  ];
  card(s, 0.5, 1.3, 9, 3.6, "table frame");
  s.addTable(rows, { x: 0.6, y: 1.4, w: 8.8, colW: [2.3, 3.0, 3.5], fontSize: 13, rowH: 0.56, border: { type: "solid", pt: 1, color: "CBD5E1" }, valign: "middle", margin: 0.1, color: C.text1 });

  // 8. NVIDIA
  pres.addSection({ title: "Technology" });
  s = pres.addSlide({ masterName: "Content", sectionTitle: "Technology" });
  s.addText([{ text: "Built to scale on " }, { text: "NVIDIA", options: { color: C.accent3 } }], { placeholder: "title" });
  [["NVIDIA NIM", "Serve OCR, vision and LLM verification models", I.FaMicrochip],
   ["TAO Toolkit LPRNet", "Read number plates and match them to the RC", I.FaCar],
   ["TensorRT + Triton", "Low-latency GPU inference as volume grows", I.FaBolt],
   ["DGX Cloud", "Fine-tune document models on Indian RC/ID formats", I.FaMicrochip],
  ].forEach(([h, b, ic], i) => {
    const x = 0.5 + (i % 2) * 4.6, y = 1.3 + Math.floor(i / 2) * 1.5;
    card(s, x, y, 4.3, 1.25, "nvidia card " + (i + 1), C.background1, 4);
    badge(s, ic, x + 0.25, y + 0.28, 0.7, C.accent3, "nvidia " + (i + 1));
    txt(s, h, head({ x: x + 1.15, y: y + 0.17, w: 3.0, h: 0.45, fontSize: 17 }));
    txt(s, b, { x: x + 1.15, y: y + 0.62, w: 3.0, h: 0.55, fontSize: 12, color: C.accent5 });
  });
  txt(s, "Current stack: React + TypeScript · Node.js / Express · AWS Elastic Beanstalk + CloudFront · UPI payments", { x: 0.5, y: 4.4, w: 9, h: 0.5, fontSize: 12, color: C.accent5, valign: "middle" });

  // 9. Business model
  pres.addSection({ title: "Business" });
  s = pres.addSlide({ masterName: "Content", sectionTitle: "Business" });
  s.addText("Business model", { placeholder: "title" });
  [["Per-tag fee", "Earn on every FASTag issued through the platform", I.FaRoad, C.accent2],
   ["Verification API", "Banks and issuers pay per AI document + history check", I.FaShieldAlt, C.accent4],
   ["Risk reports", "Insurers, lenders and used-car platforms buy vehicle scores", I.FaRupeeSign, C.background2],
  ].forEach(([h, b, ic, fill], i) => {
    const x = 0.5 + i * 3.05;
    card(s, x, 1.3, 2.8, 3.1, "model card " + (i + 1));
    badge(s, ic, x + 0.3, 1.6, 0.75, fill, "model " + (i + 1));
    txt(s, h, head({ x: x + 0.3, y: 2.55, w: 2.25, h: 0.5, fontSize: 19 }));
    txt(s, b, { x: x + 0.3, y: 3.1, w: 2.25, h: 1.1, fontSize: 13, color: C.accent5 });
  });
  txt(s, [{ text: "Pricing  ", options: { bold: true } }, { text: "₹300 – ₹1,000 per FASTag" }], { x: 0.5, y: 4.6, w: 9, h: 0.35, fontSize: 14, color: C.text1 });

  // 10. Traction & roadmap
  s = pres.addSlide({ masterName: "Content", sectionTitle: "Business" });
  s.addText("Where we are and what is next", { placeholder: "title" });
  [["Live", "platform built and deployed"], ["Bootstrapped", "no external funding"], ["Pre-launch", "onboarding first customers"]].forEach(([n, l], i) => {
    const y = 1.3 + i * 1.22;
    card(s, 0.5, y, 2.7, 1.0, "traction card " + (i + 1), i === 0 ? C.accent2 : C.background1, 4);
    txt(s, n, head({ x: 0.75, y: y + 0.05, w: 2.3, h: 0.6, fontSize: 24 }));
    txt(s, l, { x: 0.75, y: y + 0.62, w: 2.3, h: 0.3, fontSize: 11, color: C.text1 });
  });
  s.addShape(pres.shapes.LINE, { x: 3.95, y: 1.5, w: 0, h: 3.2, line: { color: INK, width: 2, dashType: "dash" }, objectName: "timeline" });
  [["NOW", "Live platform: payments, delivery, admin dashboard"], ["NEXT", "AI document verification and vehicle history at scale"], ["THEN", "Number-plate recognition, verification API for banks"], ["LATER", "Risk reports for insurers, lenders, used-car platforms"]]
    .forEach(([h, b], i) => {
      const y = 1.3 + i * 0.93;
      s.addShape(pres.shapes.OVAL, { x: 3.8, y: y + 0.1, w: 0.3, h: 0.3, fill: { color: i === 0 ? C.accent2 : C.background1 }, line: { color: INK, width: 2 }, objectName: "milestone " + (i + 1) });
      pill(s, h, 4.35, y + 0.07, 0.85, i === 0 ? C.accent2 : C.background2, "phase " + (i + 1));
      txt(s, b, { x: 5.35, y: y + 0.07, w: 4.1, h: 0.36, fontSize: 13, valign: "middle" });
    });

  // 11. Team & ask
  s = pres.addSlide({ masterName: "Content", sectionTitle: "Business" });
  s.addText("Founder and ask", { placeholder: "title" });
  card(s, 0.5, 1.3, 4.5, 3.6, "founder card");
  badge(s, I.FaUserTie, 0.8, 1.6, 0.95, C.accent2, "founder");
  txt(s, "Abhay Kumar Gupta", head({ x: 0.8, y: 2.75, w: 4.0, h: 0.5, fontSize: 22 }));
  pill(s, "FOUNDER & DEVELOPER", 0.8, 3.3, 2.2, C.accent2, "founder role");
  txt(s, "Solo founder. Designed and built the full TagSeva platform — frontend, backend, payments and AWS deployment.", { x: 0.8, y: 3.85, w: 4.0, h: 0.9, fontSize: 13, color: C.accent5 });
  card(s, 5.3, 1.3, 4.1, 3.6, "ask card", C.text2);
  txt(s, [{ text: "Our ask to " }, { text: "NVIDIA Inception", options: { color: C.accent2 } }], head({ x: 5.6, y: 1.5, w: 3.6, h: 0.55, fontSize: 20, color: C.background1 }));
  const ask = ["GPU credits to train document models", "Inference tuning with NIM and TensorRT", "Access to NVIDIA's VC network", "Co-marketing as an Inception member"];
  txt(s, ask.map((t, j) => ({ text: t, options: { bullet: { indent: 14 }, breakLine: j < ask.length - 1, paraSpaceAfter: 10 } })), { x: 5.6, y: 2.25, w: 3.55, h: 2.5, fontSize: 14, color: C.background1 });

  // 12. Close
  pres.addSection({ title: "Close" });
  s = pres.addSlide({ masterName: "Hero", sectionTitle: "Close" });
  s.addText([{ text: "Thank " }, { text: "you", options: { color: C.accent2 } }], { placeholder: "title" });
  s.addText("tagseva.com  ·  dev@tagseva.com  ·  +91 82867 06594", { placeholder: "body" });

  await pres.writeFile({ fileName: "TagSeva-Pitch-Deck.pptx" });
  await applyTheme("TagSeva-Pitch-Deck.pptx", THEME);
  console.log("done");
})();
