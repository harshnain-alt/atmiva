/**
 * Atmiva storefront chat widget.
 *
 * Drop this into a Shopify theme with one line, just before </body>:
 *
 *   <script
 *     src="https://YOUR-VERCEL-APP.vercel.app/atmiva-chat.js"
 *     data-api="https://YOUR-VERCEL-APP.vercel.app/api/chat"
 *     data-whatsapp="https://wa.me/91XXXXXXXXXX"
 *     defer
 *   ></script>
 *
 * In Shopify admin: Online Store -> Themes -> ... -> Edit code ->
 * layout/theme.liquid, immediately above the closing </body> tag.
 *
 * The launcher is an animated monkey who hops, waves and blinks, with a speech
 * bubble inviting the visitor to chat. Everything is hand-drawn SVG and CSS —
 * no image files, no animation library, nothing to load.
 *
 * Dependency-free and rendered into a shadow root, so the Shopify theme's CSS
 * cannot reach in and break it and this script cannot leak styles back out.
 */
(function () {
  "use strict";

  if (window.__atmivaChatLoaded) return;
  window.__atmivaChatLoaded = true;

  var script = document.currentScript;
  var API_URL = (script && script.dataset.api) || "/api/chat";
  var WHATSAPP = (script && script.dataset.whatsapp) || "";

  /**
   * Fallback escalation target, used when no WhatsApp number is configured.
   *
   * The assistant is instructed to hand off for orders, returns, refunds and
   * anything it does not know, so those replies all end in "message us". If the
   * script tag omits data-whatsapp there has to be something else to click, or
   * the single most common outcome of a support bot is a dead end. Relative by
   * default so it resolves against whichever storefront embeds the widget.
   */
  var CONTACT_URL = (script && script.dataset.contact) || "/pages/contact";
  var GREETING =
    (script && script.dataset.greeting) ||
    "Ask me anything about the diffusers, the oils, or how any of it works.";
  var CALL_TO_ACTION = (script && script.dataset.cta) || "Chat with me!";

  var STORAGE_KEY = "atmiva.chat.history.v1";
  var MAX_STORED = 20;

  /* ---------------------------------------------------------------- state */

  var messages = [];
  var busy = false;
  var everOpened = false;

  try {
    var saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) messages = JSON.parse(saved) || [];
  } catch (e) {
    messages = [];
  }

  function persist() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_STORED)));
    } catch (e) {
      /* private mode — the transcript just won't survive a reload */
    }
  }

  /* ------------------------------------------------------------- scaffold */

  var host = document.createElement("div");
  host.id = "atmiva-chat-root";

  /**
   * Pin the host's own layout with inline !important.
   *
   * Shadow DOM protects what is *inside* the widget, but the host element
   * itself is still an ordinary div in the page and subject to the theme's
   * CSS. Shopify's Dawn ships `div:empty { display: none }` in base.css, and
   * an element whose only content is a shadow root counts as :empty to the CSS
   * engine — so the entire widget gets hidden by a rule that was never aimed
   * at it, with no error anywhere.
   *
   * Inline styles with !important are the one thing a page stylesheet cannot
   * override, so set the handful that decide whether the widget exists at all.
   */
  var HOST_STYLE = {
    display: "block",
    position: "fixed",
    inset: "auto 0 0 auto",
    "z-index": "2147483000",
    width: "auto",
    height: "auto",
    margin: "0",
    padding: "0",
    border: "0",
    background: "none",
    opacity: "1",
    visibility: "visible",
    transform: "none",
    "pointer-events": "auto",
  };
  Object.keys(HOST_STYLE).forEach(function (prop) {
    host.style.setProperty(prop, HOST_STYLE[prop], "important");
  });

  document.body.appendChild(host);
  var root = host.attachShadow({ mode: "open" });

  var style = document.createElement("style");
  style.textContent = [
    ":host{all:initial}",
    "*{box-sizing:border-box;margin:0;padding:0}",
    ":host{",
    "  --bg:#F6F1E4;--surface:#FFFDF8;--ink:#26201B;--ink-soft:#6E6355;",
    "  --accent:#A9822E;--accent-deep:#7A5C1E;--accent-soft:#DCC48B;--line:#DFD2B0;",
    "  --on-accent:#FFFDF8;",
    /* Monkey palette, deliberately NOT inverted in dark mode — he stays a warm
       brown monkey in both themes, just lightened enough to read on dark. */
    "  --fur:#8A6A24;--fur-soft:#E4CF9C;--fur-dark:#5E4616;--eye:#2A2119;",
    "  font-family:'Work Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;",
    "}",
    "@media (prefers-color-scheme:dark){:host{",
    "  --bg:#1E1712;--surface:#29211A;--ink:#F2E9D8;--ink-soft:#B7A98C;",
    "  --accent:#E3BE6E;--accent-deep:#F0CE7E;--accent-soft:#4B3B24;--line:#3B3021;",
    "  --on-accent:#1E1712;",
    "  --fur:#C9A152;--fur-soft:#F2E0B4;--fur-dark:#8A6A24;--eye:#241C14;",
    "}}",

    /* ----------------------------------------------------------- launcher */
    ".launch{position:fixed;right:16px;bottom:10px;z-index:1;display:flex;",
    "  flex-direction:column;align-items:center;gap:2px;background:none;border:0;",
    "  padding:0;cursor:pointer;font-family:inherit}",
    ".launch:focus-visible{outline:2px solid var(--accent-deep);outline-offset:6px;",
    "  border-radius:16px}",

    ".bubble{position:relative;background:var(--surface);color:var(--ink);",
    "  border:1.5px solid var(--accent-deep);border-radius:14px;padding:7px 13px;",
    "  font-size:13.5px;font-weight:600;white-space:nowrap;line-height:1.3;",
    "  box-shadow:0 8px 22px -12px rgba(0,0,0,.5);",
    "  animation:pop .42s cubic-bezier(.2,1.5,.4,1) both}",
    ".bubble::after{content:'';position:absolute;left:50%;bottom:-7px;width:10px;height:10px;",
    "  margin-left:-5px;background:var(--surface);border-right:1.5px solid var(--accent-deep);",
    "  border-bottom:1.5px solid var(--accent-deep);transform:rotate(45deg)}",
    ".bubble[hidden]{display:none}",
    "@keyframes pop{from{opacity:0;transform:translateY(8px) scale(.8)}to{opacity:1;transform:none}}",

    ".monkey{width:88px;height:102px;display:block;overflow:visible;",
    "  filter:drop-shadow(0 10px 14px rgba(0,0,0,.22))}",
    ".launch:hover .monkey{animation:excited .5s ease-in-out}",
    "@keyframes excited{0%,100%{transform:scale(1)}50%{transform:scale(1.09) rotate(-3deg)}}",

    /* Everything below animates inside the SVG's own coordinate system. */
    ".hop{transform-box:view-box;transform-origin:60px 132px;animation:hop 4.6s ease-in-out infinite}",
    "@keyframes hop{",
    "  0%,62%,100%{transform:translateY(0) scaleY(1)}",
    "  66%{transform:translateY(2px) scaleY(.93)}",
    "  72%{transform:translateY(-16px) scaleY(1.05)}",
    "  78%{transform:translateY(0) scaleY(.95)}",
    "  83%{transform:translateY(-6px) scaleY(1.02)}",
    "  89%{transform:translateY(0) scaleY(1)}}",

    ".arm-wave{transform-box:view-box;transform-origin:83px 93px;",
    "  animation:wave 1.15s ease-in-out infinite}",
    "@keyframes wave{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(-42deg)}}",

    ".eyes{transform-box:view-box;transform-origin:60px 55px;",
    "  animation:blink 4.1s ease-in-out infinite}",
    "@keyframes blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}",

    ".tail{transform-box:view-box;transform-origin:84px 108px;",
    "  animation:sway 2.7s ease-in-out infinite}",
    "@keyframes sway{0%,100%{transform:rotate(0)}50%{transform:rotate(8deg)}}",

    "@media (prefers-reduced-motion:reduce){",
    "  .hop,.arm-wave,.eyes,.tail,.bubble{animation:none!important}",
    "  .launch:hover .monkey{animation:none!important}}",

    /* -------------------------------------------------------------- panel */
    ".panel{position:fixed;right:18px;bottom:18px;width:min(394px,calc(100vw - 24px));",
    "  height:min(594px,calc(100vh - 36px));display:flex;flex-direction:column;",
    "  background:var(--bg);border:1px solid var(--line);border-radius:17px;overflow:hidden;",
    "  box-shadow:0 28px 70px -26px rgba(0,0,0,.55);",
    "  animation:rise .26s cubic-bezier(.2,.9,.3,1) both}",
    "@keyframes rise{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}",
    "@media (max-width:420px){.panel{right:8px;left:8px;bottom:8px;width:auto;",
    "  height:min(80vh,calc(100vh - 16px))}}",
    "[hidden]{display:none!important}",

    ".head{display:flex;align-items:center;gap:10px;padding:11px 14px;",
    "  border-bottom:1px solid var(--line);background:var(--surface)}",
    ".head .mini{width:36px;height:36px;flex:0 0 auto;overflow:visible}",
    ".title{font-size:15px;font-weight:600;color:var(--ink);letter-spacing:.01em}",
    ".sub{font-size:11.5px;color:var(--ink-soft);margin-top:1px}",
    ".x{margin-left:auto;background:none;border:0;color:var(--ink-soft);cursor:pointer;",
    "  padding:5px;border-radius:7px;line-height:0}",
    ".x:hover{color:var(--ink);background:var(--bg)}",
    ".x svg{width:16px;height:16px}",

    ".log{flex:1;overflow-y:auto;padding:15px;display:flex;flex-direction:column;gap:11px}",
    ".row{display:flex;animation:fade .22s ease-out both}",
    "@keyframes fade{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}",
    ".row.me{justify-content:flex-end}",
    ".bub{max-width:85%;padding:9px 13px;border-radius:14px;font-size:14.2px;line-height:1.52;",
    "  white-space:pre-wrap;overflow-wrap:anywhere}",
    ".row.me .bub{background:var(--accent-soft);color:var(--ink);border-bottom-right-radius:5px}",
    ".row.bot .bub{background:var(--surface);color:var(--ink);border:1px solid var(--line);",
    "  border-bottom-left-radius:5px}",
    ".row.err .bub{background:var(--surface);border:1px solid var(--accent-deep);color:var(--ink)}",

    /* rich reply content */
    ".bub p{margin:0}",
    ".bub p + p,.bub ul + p,.bub p + ul{margin-top:8px}",
    ".bub ul{margin:0;padding-left:0;list-style:none;display:flex;flex-direction:column;gap:5px}",
    ".bub ol{margin:0;padding-left:0;list-style:none;display:flex;flex-direction:column;gap:7px;counter-reset:atmiva}",
    ".bub ol li{counter-increment:atmiva;padding-left:21px}",
    ".bub ol li::before{content:counter(atmiva);position:absolute;left:0;top:0;width:15px;height:15px;",
    "  border-radius:50%;background:var(--accent-soft);color:var(--accent-deep);",
    "  font-size:9.5px;font-weight:700;display:grid;place-items:center;line-height:1;",
    "  font-family:ui-monospace,SFMono-Regular,Menlo,monospace}",
    ".bub li{position:relative;padding-left:14px}",
    ".bub ul li::before{content:'';position:absolute;left:3px;top:.62em;width:4px;height:4px;",
    "  border-radius:50%;background:var(--accent-deep);opacity:.65}",
    ".bub strong{font-weight:650;color:var(--ink)}",

    /* a rupee amount, in the mono face the rest of the brand uses for numbers */
    ".money{font-family:ui-monospace,SFMono-Regular,'IBM Plex Mono',Menlo,monospace;",
    "  font-variant-numeric:tabular-nums;font-weight:600;font-size:.94em;",
    "  color:var(--accent-deep);background:var(--accent-soft);border-radius:4px;",
    "  padding:1px 5px;white-space:nowrap}",

    /* a product link, as a tappable pill */
    "a.pill{display:inline-flex;align-items:center;gap:5px;margin:3px 3px 0 0;",
    "  border:1px solid var(--accent-deep);border-radius:999px;padding:4px 11px;",
    "  font-size:12.6px;font-weight:600;color:var(--accent-deep);text-decoration:none;",
    "  background:transparent;transition:background .15s ease}",
    "a.pill::after{content:'→';font-weight:400;opacity:.75}",
    "a.pill:hover{background:var(--accent-soft)}",
    "a.link{color:var(--accent-deep);text-decoration:underline;text-underline-offset:2px;",
    "  overflow-wrap:anywhere}",
    "a.pill:focus-visible,a.link:focus-visible{outline:2px solid var(--accent-deep);outline-offset:2px}",

    ".cites{margin-top:7px;padding-top:7px;border-top:1px dashed var(--line);",
    "  font-size:11px;color:var(--ink-soft);line-height:1.5}",
    ".cites b{font-weight:600;letter-spacing:.07em;text-transform:uppercase;font-size:9.5px}",

    ".dots{display:inline-flex;gap:4px;padding:3px 0}",
    ".dots i{width:6px;height:6px;border-radius:50%;background:var(--ink-soft);opacity:.45;",
    "  animation:b 1.3s infinite}",
    ".dots i:nth-child(2){animation-delay:.18s}.dots i:nth-child(3){animation-delay:.36s}",
    "@keyframes b{0%,60%,100%{opacity:.25;transform:translateY(0)}30%{opacity:.85;transform:translateY(-3px)}}",

    ".seed{display:flex;flex-wrap:wrap;gap:6px;padding:0 15px 11px}",
    ".seed button{border:1px solid var(--line);background:var(--surface);color:var(--ink-soft);",
    "  border-radius:999px;padding:6px 11px;font-size:12.2px;cursor:pointer;font-family:inherit}",
    ".seed button:hover{border-color:var(--accent-deep);color:var(--ink)}",

    ".foot{border-top:1px solid var(--line);background:var(--surface);padding:10px 11px}",
    ".bar{display:flex;gap:8px;align-items:flex-end}",
    "textarea{flex:1;resize:none;border:1px solid var(--line);background:var(--bg);color:var(--ink);",
    "  border-radius:11px;padding:9px 11px;font:inherit;font-size:14px;line-height:1.45;",
    "  max-height:112px;min-height:38px;font-family:inherit}",
    "textarea:focus{outline:none;border-color:var(--accent-deep)}",
    ".send{flex:0 0 auto;border:0;background:var(--accent-deep);color:var(--on-accent);",
    "  width:38px;height:38px;border-radius:11px;cursor:pointer;display:grid;place-items:center}",
    ".send:disabled{opacity:.45;cursor:not-allowed}",
    ".send svg{width:16px;height:16px}",
    ".fine{margin-top:7px;font-size:10.5px;color:var(--ink-soft);text-align:center;line-height:1.45}",
    ".fine a{color:var(--ink-soft)}",
    ".sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
  ].join("");
  root.appendChild(style);

  /* ------------------------------------------------------------- the monkey */

  /**
   * Built from plain shapes so it scales cleanly and costs nothing to load.
   * `animated` adds the hop/wave/blink/sway classes; the small header copy
   * leaves them off so a static portrait sits next to the title.
   */
  function monkeySvg(className, animated) {
    var hop = animated ? " hop" : "";
    var arm = animated ? " arm-wave" : "";
    var eyes = animated ? " eyes" : "";
    var tail = animated ? " tail" : "";
    return [
      '<svg class="' + className + '" viewBox="0 8 120 132" fill="none" aria-hidden="true">',
      '<g class="' + hop.trim() + '">',

      /* tail, curling out to the right */
      '<path class="' + tail.trim() + '" d="M84 108c14 3 20-3 19-13-1-7-7-9-11-5"',
      ' stroke="var(--fur)" stroke-width="5" stroke-linecap="round"/>',

      /* feet */
      '<ellipse cx="48" cy="130" rx="9" ry="6" fill="var(--fur-dark)"/>',
      '<ellipse cx="72" cy="130" rx="9" ry="6" fill="var(--fur-dark)"/>',

      /* body + belly */
      '<ellipse cx="60" cy="108" rx="26" ry="23" fill="var(--fur)"/>',
      '<ellipse cx="60" cy="112" rx="17" ry="16" fill="var(--fur-soft)"/>',

      /* left arm, resting */
      '<path d="M38 96c-9 4-14 11-14 19" stroke="var(--fur)" stroke-width="9" stroke-linecap="round"/>',
      '<circle cx="24" cy="117" r="6.5" fill="var(--fur-soft)"/>',

      /* right arm, waving hello */
      '<g class="' + arm.trim() + '">',
      '<path d="M83 97c7-4 11-11 11-18" stroke="var(--fur)" stroke-width="9" stroke-linecap="round"/>',
      '<circle cx="95" cy="76" r="7" fill="var(--fur-soft)"/>',
      "</g>",

      /* ears */
      '<circle cx="28" cy="56" r="12" fill="var(--fur)"/>',
      '<circle cx="28" cy="56" r="6.5" fill="var(--fur-soft)"/>',
      '<circle cx="92" cy="56" r="12" fill="var(--fur)"/>',
      '<circle cx="92" cy="56" r="6.5" fill="var(--fur-soft)"/>',

      /* head + face */
      '<circle cx="60" cy="56" r="31" fill="var(--fur)"/>',
      '<path d="M60 27c-13 0-23 7-27 17 6-5 16-8 27-8s21 3 27 8c-4-10-14-17-27-17z" fill="var(--fur-dark)"/>',
      '<ellipse cx="60" cy="52" rx="25" ry="23" fill="var(--fur-soft)"/>',

      /* muzzle */
      '<ellipse cx="60" cy="68" rx="19" ry="14" fill="var(--fur-soft)"/>',
      '<ellipse cx="54.5" cy="64" rx="1.7" ry="2.1" fill="var(--fur-dark)"/>',
      '<ellipse cx="65.5" cy="64" rx="1.7" ry="2.1" fill="var(--fur-dark)"/>',
      '<path d="M51 71c4 6 14 6 18 0" stroke="var(--fur-dark)" stroke-width="2.6" stroke-linecap="round"/>',

      /* eyes, with a highlight each */
      '<g class="' + eyes.trim() + '">',
      '<circle cx="50" cy="51" r="4.6" fill="var(--eye)"/>',
      '<circle cx="70" cy="51" r="4.6" fill="var(--eye)"/>',
      '<circle cx="51.6" cy="49.4" r="1.5" fill="#FFFDF8"/>',
      '<circle cx="71.6" cy="49.4" r="1.5" fill="#FFFDF8"/>',
      "</g>",

      "</g></svg>",
    ].join("");
  }

  var wrap = document.createElement("div");
  wrap.innerHTML = [
    '<button class="launch" aria-label="Chat with the Atmiva assistant">',
    '<span class="bubble" hidden>' + CALL_TO_ACTION + "</span>",
    monkeySvg("monkey", true),
    "</button>",

    '<section class="panel" hidden role="dialog" aria-label="Atmiva assistant" aria-modal="false">',
    '<header class="head">',
    monkeySvg("mini", false),
    '<div><div class="title">Ask Atmiva</div><div class="sub">Answers from our product pages</div></div>',
    '<button class="x" aria-label="Close chat">',
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    "</button></header>",

    '<div class="log" role="log" aria-live="polite" aria-atomic="false"></div>',
    '<div class="seed"></div>',

    '<footer class="foot"><div class="bar">',
    '<label class="sr" for="atmiva-input">Your question</label>',
    '<textarea id="atmiva-input" rows="1" placeholder="Ask a question..." autocomplete="off"></textarea>',
    '<button class="send" aria-label="Send message">',
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.5 12h13m0 0-5.2-5.2M17.5 12l-5.2 5.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    "</button></div>",
    '<p class="fine"></p>',
    "</footer></section>",
  ].join("");
  root.appendChild(wrap);

  var launcher = root.querySelector(".launch");
  var bubble = root.querySelector(".bubble");
  var panel = root.querySelector(".panel");
  var log = root.querySelector(".log");
  var seed = root.querySelector(".seed");
  var input = root.querySelector("textarea");
  var sendBtn = root.querySelector(".send");
  var closeBtn = root.querySelector(".x");
  var fine = root.querySelector(".fine");

  // Built as nodes rather than innerHTML so a URL containing a quote cannot
  // break out of the attribute.
  (function renderFinePrint() {
    var handoff = document.createElement("a");

    if (WHATSAPP) {
      handoff.href = WHATSAPP;
      handoff.target = "_blank";
      handoff.rel = "noopener";
      handoff.textContent = "message us on WhatsApp";
    } else {
      handoff.href = CONTACT_URL;
      handoff.textContent = "contact us here";
    }

    fine.textContent =
      "Automated assistant — it can be wrong. For orders, returns or anything urgent, ";
    fine.appendChild(handoff);
    fine.appendChild(document.createTextNode("."));
  })();

  /* ------------------------------------------- the "chat with me" prompting */

  var nagTimer = null;

  function showBubble() {
    if (everOpened || !panel.hidden) return;
    bubble.hidden = false;
    // Replay the pop animation each time it reappears.
    bubble.style.animation = "none";
    void bubble.offsetWidth;
    bubble.style.animation = "";
    window.setTimeout(function () {
      bubble.hidden = true;
    }, 7000);
  }

  function startNagging() {
    window.setTimeout(showBubble, 1400);
    nagTimer = window.setInterval(showBubble, 26000);
  }

  function stopNagging() {
    if (nagTimer) window.clearInterval(nagTimer);
    nagTimer = null;
    bubble.hidden = true;
  }

  /* -------------------------------------------------------------- render */

  /**
   * Only links to the shop itself (or a WhatsApp handoff) become clickable.
   *
   * The reply text is model output. Turning any URL it emits into a live
   * anchor would mean a prompt-injected document could plant a link to
   * anywhere; restricting the host means the worst case is an inert string.
   */
  var bare = function (h) {
    return String(h || "").replace(/^www\./, "").toLowerCase();
  };

  /**
   * Hosts whose links may become clickable: the page itself, the storefront
   * (which is NOT always the page — the widget is served from Vercel and can
   * be previewed from localhost), and WhatsApp.
   */
  var LINK_HOSTS = (function () {
    var hosts = [bare(location.hostname), "wa.me"];
    var declared = script && script.dataset.shop;
    if (declared) {
      try {
        hosts.push(bare(new URL(/^https?:/.test(declared) ? declared : "https://" + declared).hostname));
      } catch (e) {
        /* a malformed data-shop simply contributes nothing */
      }
    }
    return hosts;
  })();

  function safeHref(url) {
    try {
      var parsed = new URL(url);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
      return LINK_HOSTS.indexOf(bare(parsed.hostname)) !== -1 ? parsed.href : null;
    } catch (e) {
      return null;
    }
  }

  /** A product link becomes a tappable pill rather than a bare blue link. */
  function appendLink(target, label, url) {
    var href = safeHref(url);
    if (!href) {
      target.appendChild(document.createTextNode(label));
      return;
    }
    var a = document.createElement("a");
    a.href = href;
    a.textContent = label;
    a.className = /\/products\//.test(href) ? "pill" : "link";
    if (a.className === "pill") a.setAttribute("aria-label", label + " — open product page");
    // Shop links stay in the tab the customer is already shopping in;
    // WhatsApp is a different app, so it gets its own.
    if (/(^|\.)wa\.me$/.test(new URL(href).hostname)) {
      a.target = "_blank";
      a.rel = "noopener";
    }
    target.appendChild(a);
  }

  /**
   * Inline formatting: bold, markdown and bare links, and rupee amounts.
   *
   * Everything is built with createElement/createTextNode. The model's reply
   * never goes near innerHTML, so there is no path from a poisoned document to
   * script execution in the storefront.
   */
  var INLINE = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|(https?:\/\/[^\s<>"')]+)|(₹\s?[\d,]+(?:\.\d{1,2})?)/g;

  function appendInline(target, text) {
    var last = 0;
    var match;
    INLINE.lastIndex = 0;
    while ((match = INLINE.exec(text)) !== null) {
      if (match.index > last) {
        target.appendChild(document.createTextNode(text.slice(last, match.index)));
      }
      if (match[1] && match[2]) {
        appendLink(target, match[1], match[2]);
      } else if (match[3]) {
        var strong = document.createElement("strong");
        strong.textContent = match[3];
        target.appendChild(strong);
      } else if (match[4]) {
        // A bare product URL reads as a wall of slug; the product's name is
        // already in the sentence above it, so label the pill by its action.
        // Anything else shows its address minus the scheme.
        var pretty = /\/products\//.test(match[4])
          ? "View product"
          : match[4].replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
        appendLink(target, pretty, match[4]);
      } else if (match[5]) {
        var price = document.createElement("span");
        price.className = "money";
        price.textContent = match[5].replace(/\s/g, "");
        target.appendChild(price);
      }
      last = INLINE.lastIndex;
    }
    if (last < text.length) target.appendChild(document.createTextNode(text.slice(last)));
  }

  var BULLET = /^\s*[-*•]\s+/;
  var NUMBERED = /^\s*\d+[.)]\s+/;

  function lineKind(line) {
    if (BULLET.test(line)) return "ul";
    if (NUMBERED.test(line)) return "ol";
    return "p";
  }

  /**
   * Renders the reply as paragraphs and lists.
   *
   * Lines are grouped into runs of the same kind rather than judged per block,
   * because the assistant mixes them freely — a numbered product followed by
   * indented bullet details. Judging the block as a whole left those bullets
   * as paragraphs with a literal "-" hanging off the front.
   *
   * A block of entirely numbered lines becomes a real <ol>. A *mixed* block
   * keeps its numbers as text instead: splitting it into several <ol> elements
   * would restart the counter at 1 on each one.
   */
  function renderRich(target, text) {
    target.textContent = "";

    text.split(/\n{2,}/).forEach(function (block) {
      var lines = block.split("\n").filter(function (l) {
        return l.trim() !== "";
      });
      if (lines.length === 0) return;

      var pureNumbered =
        lines.length > 1 &&
        lines.every(function (l) {
          return lineKind(l) === "ol";
        });

      var index = 0;
      while (index < lines.length) {
        var kind = lineKind(lines[index]);
        var run = [];
        while (index < lines.length && lineKind(lines[index]) === kind) {
          run.push(lines[index]);
          index += 1;
        }

        if (kind === "ul" || (kind === "ol" && pureNumbered)) {
          var list = document.createElement(kind);
          run.forEach(function (line) {
            var li = document.createElement("li");
            appendInline(li, line.replace(kind === "ol" ? NUMBERED : BULLET, ""));
            list.appendChild(li);
          });
          target.appendChild(list);
        } else {
          var p = document.createElement("p");
          run.forEach(function (line, i) {
            if (i > 0) p.appendChild(document.createElement("br"));
            appendInline(p, line);
          });
          target.appendChild(p);
        }
      }
    });
  }

  /**
   * The answer text lives in its own child of the bubble so that re-rendering
   * it on every streamed chunk cannot wipe the citations appended alongside.
   */
  function answerBody(bubble) {
    var body = bubble.querySelector(".answer");
    if (!body) {
      body = document.createElement("div");
      body.className = "answer";
      bubble.insertBefore(body, bubble.firstChild);
    }
    return body;
  }

  function bubbleMsg(role, text) {
    var row = document.createElement("div");
    row.className = "row " + (role === "user" ? "me" : role === "error" ? "bot err" : "bot");
    var el = document.createElement("div");
    el.className = "bub";
    if (role === "assistant") renderRich(answerBody(el), text);
    else el.textContent = text;
    row.appendChild(el);
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  var SEEDS = [
    "Which diffuser should I get?",
    "Is it safe in a hostel?",
    "How do I use it?",
    "What oils do you have?",
  ];

  function showSeeds() {
    seed.innerHTML = "";
    SEEDS.forEach(function (text) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.addEventListener("click", function () {
        input.value = text;
        submit();
      });
      seed.appendChild(b);
    });
  }

  function renderHistory() {
    log.innerHTML = "";
    if (messages.length === 0) {
      bubbleMsg("assistant", GREETING);
      showSeeds();
    } else {
      messages.forEach(function (m) {
        bubbleMsg(m.role, m.content);
      });
      seed.innerHTML = "";
    }
  }

  /* ------------------------------------------------------------ networking */

  function submit() {
    var text = input.value.trim();
    if (!text || busy) return;

    busy = true;
    sendBtn.disabled = true;
    seed.innerHTML = "";
    input.value = "";
    input.style.height = "auto";

    messages.push({ role: "user", content: text });
    bubbleMsg("user", text);
    persist();

    var typing = document.createElement("div");
    typing.className = "row bot";
    typing.innerHTML = '<div class="bub"><span class="dots"><i></i><i></i><i></i></span></div>';
    log.appendChild(typing);
    log.scrollTop = log.scrollHeight;

    var answer = "";
    var target = null;
    var citeBox = null;
    var failed = null;

    function ensureTarget() {
      if (!target) {
        typing.remove();
        target = bubbleMsg("assistant", "");
      }
      return target;
    }

    fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: messages.slice(-12) }),
    })
      .then(function (res) {
        if (!res.ok || !res.body) {
          return res
            .json()
            .catch(function () {
              return {};
            })
            .then(function (body) {
              throw new Error(body.error || "The assistant is unavailable right now.");
            });
        }

        var reader = res.body.getReader();
        var decoder = new TextDecoder();
        var buffer = "";

        function pump() {
          return reader.read().then(function (result) {
            if (result.done) return;
            buffer += decoder.decode(result.value, { stream: true });

            var frames = buffer.split("\n\n");
            buffer = frames.pop() || "";

            frames.forEach(function (frame) {
              var line = frame.split("\n").find(function (l) {
                return l.indexOf("data: ") === 0;
              });
              if (!line) return;

              var event;
              try {
                event = JSON.parse(line.slice(6));
              } catch (e) {
                return;
              }

              if (event.type === "text") {
                answer += event.text;
                // Re-render the whole reply each chunk so bold, links and
                // prices appear as they stream, not in a jump at the end.
                // Citations live in their own node so this can't wipe them.
                renderRich(answerBody(ensureTarget()), answer);
                log.scrollTop = log.scrollHeight;
              } else if (event.type === "citations" && event.citations && event.citations.length) {
                if (!citeBox) {
                  citeBox = document.createElement("div");
                  citeBox.className = "cites";
                  ensureTarget().appendChild(citeBox);
                }
                citeBox.innerHTML =
                  "<b>Sources</b><br>" +
                  event.citations
                    .map(function (c) {
                      return String(c.name || "")
                        .replace(/\.md$/, "")
                        .replace(/[-_]/g, " ");
                    })
                    .join(" · ");
              } else if (event.type === "error") {
                // Remember it; don't throw mid-stream and lose the partial text.
                failed = event.message;
              }
            });

            return pump();
          });
        }

        return pump();
      })
      .then(function () {
        typing.remove();
        if (answer) {
          messages.push({ role: "assistant", content: answer });
          persist();
        }
        if (failed) bubbleMsg("error", failed);
        else if (!answer) {
          bubbleMsg("error", "I didn't get an answer back. Try asking that again.");
        }
      })
      .catch(function (error) {
        typing.remove();
        if (answer) {
          messages.push({ role: "assistant", content: answer });
          persist();
        }
        bubbleMsg("error", (error && error.message) || "Something went wrong. Try again in a moment.");
      })
      .then(function () {
        busy = false;
        sendBtn.disabled = false;
        input.focus();
      });
  }

  /* --------------------------------------------------------------- events */

  function open() {
    everOpened = true;
    stopNagging();
    panel.hidden = false;
    launcher.hidden = true;
    renderHistory();
    input.focus();
  }

  function close() {
    panel.hidden = true;
    launcher.hidden = false;
    launcher.focus();
  }

  launcher.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  sendBtn.addEventListener("click", submit);

  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  });

  input.addEventListener("input", function () {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 112) + "px";
  });

  root.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !panel.hidden) close();
  });

  startNagging();
})();
