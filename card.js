const CARD_CONFIG = {
  coverTitle: "A Small Wish From Someone Who Cares",
  coverSubtitle: "Someone made this letter just for you.",
  greeting: "Dear Olive,",
  date: "December 24, 2026",
  signatureLabel: "Always in your corner,",
  signatureName: "Kristal",
  // Put your song path(s) here in code.
  // 1 song  -> loops endlessly by itself.
  // 2+ songs -> plays in order and loops back to song 1 endlessly.
  songs: [
    "./song1.mp3"
    // "./music/song2.mp3"
  ],
  coverPhotos: [
    { src: "./1.jpeg", caption: "Unique Style" },
    { src: "./2.jpeg", caption: "New Looks" },
    { src: "./3.jpeg", caption: "Festival Pic" },
    { src: "./4.jpeg", caption: "Favorite days" }
    
  ],
  letterSidePhotos: [
    { src: "./1.jpeg", caption: "Dashing", tilt: "-9deg", x: "-10px", y: "0px" },
    { src: "./2.jpeg", caption: "Wonderful", tilt: "11deg", x: "18px", y: "-6px" },
    { src: "./3.jpeg", caption: "Fabolous", tilt: "-6deg", x: "-16px", y: "4px" },
    { src: "./4.jpeg", caption: "Stylish", tilt: "14deg", x: "12px", y: "-4px" },
    { src: "./5.jpg", caption: "KinderJoy!!" }
  ],
  message: `Merry Christmas to one of my favorite person i have ever met! As this year is winding down and coming to an end, I just want to take a moment to realize and remind myself that how much grateful i am to have you in my life and how much i appreciate you. Honestly speaking, you are undoubtedly the only person that had made my year much better and probably the best, allowing me to end this year with many manyy wonderful memories with you that even though it's not stored anywhere else, will always be there in my mind forever which i'll never want to forget..... keep scrolling...

I know things can feel a little heavy or overwhelming sometimes, so I really hope tonight gives you a greatt chance to breathe, relax, take care of yourself, and feel completely wrapped in warmth and peace. Please be gentle with yourself. You deserve every bit of kindness, love, and happiness coming your way this Krishmas and into the new year. Life may be harsh to you sometimes, someone can hurt your feelings but for such a powerful and independent girl like you, all of that doesn't stand a chance. I also want to remind you that you deserve the best of the best for the type of person you are...

Don't you ever think that you are alone. I will be always there for you in all of your difficult times. I will celebrate your each and every victory and also will be there by your side from your smallest to your biggest problems.  May all of your problems along with each & every confusions that you have, come to an end with the end of this year. Wishing you a veryyy veryyy merry Christmas eve to you.

Thank you for always being my safe space, my biggest supporter, and my closest friend. Have the best and the most peaceful Christmas Eve.`
};

// --- URL Hash Compression Helpers ---
function bytesToBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(base64Url) {
  const padded = base64Url.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (base64Url.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function compressPayload(payloadObj) {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
  if (typeof CompressionStream === "undefined") return bytesToBase64Url(jsonBytes);
  const stream = new Blob([jsonBytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
  return `z.${bytesToBase64Url(compressed)}`;
}

async function decompressPayload(encoded) {
  if (!encoded) return null;
  if (encoded.startsWith("z.") && typeof DecompressionStream !== "undefined") {
    const bytes = base64UrlToBytes(encoded.slice(2));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return JSON.parse(await new Response(stream).text());
  }
  return JSON.parse(new TextDecoder().decode(base64UrlToBytes(encoded)));
}

async function buildShareUrl(overrides = {}) {
  const payload = {
    t: overrides.coverTitle ?? CARD_CONFIG.coverTitle,
    s: overrides.coverSubtitle ?? CARD_CONFIG.coverSubtitle,
    g: overrides.greeting ?? CARD_CONFIG.greeting,
    d: overrides.date ?? CARD_CONFIG.date,
    sl: overrides.signatureLabel ?? CARD_CONFIG.signatureLabel,
    sn: overrides.signatureName ?? CARD_CONFIG.signatureName,
    m: overrides.message ?? CARD_CONFIG.message
  };
  const hashData = await compressPayload(payload);
  return `${location.origin}${location.pathname}#msg=${hashData}`;
}
window.buildShareUrl = buildShareUrl;

// --- Photos ---
function makePolaroid(photo) {
  const card = document.createElement("figure");
  card.className = "polaroid";

  const img = document.createElement("img");
  img.src = photo.src;
  img.alt = photo.caption || "Memory photo";
  img.loading = "lazy";
  img.onerror = () => {
    card.style.display = "none";
  };
  card.appendChild(img);

  if (photo.caption) {
    const cap = document.createElement("figcaption");
    cap.className = "polaroid-caption";
    cap.textContent = photo.caption;
    card.appendChild(cap);
  }
  return card;
}

function renderPhotos(config) {
  const coverEl = document.getElementById("coverPhotos");
  const sideEl = document.getElementById("sidePhotos");
  coverEl.innerHTML = "";
  sideEl.innerHTML = "";

  (config.coverPhotos || []).forEach((photo) => {
    coverEl.appendChild(makePolaroid(photo));
  });

  (config.letterSidePhotos || []).forEach((photo, idx) => {
    const card = makePolaroid(photo);
    card.style.setProperty("--tilt", photo.tilt || `${(idx % 2 === 0 ? -1 : 1) * (5 + idx * 3)}deg`);
    card.style.setProperty("--pop-x", photo.x || `${(idx % 2 === 0 ? -1 : 1) * 14}px`);
    card.style.setProperty("--pop-y", photo.y || "0px");
    card.style.setProperty("--delay", `${0.25 + idx * 0.14}s`);
    sideEl.appendChild(card);
  });
}

// --- Code-Only Endless Playlist ---
const bgMusic = document.getElementById("bgMusic");
const playlist = (CARD_CONFIG.songs || []).filter(Boolean);
let trackIndex = 0;

function loadTrack(index) {
  if (!playlist.length) return;
  trackIndex = ((index % playlist.length) + playlist.length) % playlist.length;
  bgMusic.loop = playlist.length === 1;
  bgMusic.src = playlist[trackIndex];
  bgMusic.load();
}

async function startEndlessMusic() {
  if (!playlist.length) return;
  if (!bgMusic.src) loadTrack(0);
  try {
    await bgMusic.play();
  } catch {
    // Autoplay blocked until next user gesture
  }
}

bgMusic.addEventListener("ended", async () => {
  if (playlist.length > 1) {
    loadTrack(trackIndex + 1);
    try {
      await bgMusic.play();
    } catch {
      // Ignore if paused by browser policy
    }
  }
});

// Start on first user tap anywhere if opening didn't trigger it
document.addEventListener("pointerdown", () => {
  if (playlist.length && bgMusic.paused) {
    startEndlessMusic();
  }
}, { once: true });

// --- Card Content ---
async function applyCardContent() {
  let config = { ...CARD_CONFIG };

  try {
    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ""));
    const rawMsg = hashParams.get("msg");
    if (rawMsg) {
      const decoded = await decompressPayload(rawMsg);
      if (decoded && typeof decoded === "object") {
        config = {
          ...config,
          coverTitle: decoded.t ?? config.coverTitle,
          coverSubtitle: decoded.s ?? config.coverSubtitle,
          greeting: decoded.g ?? config.greeting,
          date: decoded.d ?? config.date,
          signatureLabel: decoded.sl ?? config.signatureLabel,
          signatureName: decoded.sn ?? config.signatureName,
          message: typeof decoded.m === "string" ? decoded.m : config.message
        };
      }
    }
  } catch (err) {
    console.warn("Could not decode #msg hash; falling back to CARD_CONFIG.", err);
  }

  document.getElementById("coverTitle").textContent = config.coverTitle;
  document.getElementById("coverSubtitle").textContent = config.coverSubtitle;
  document.getElementById("letterGreeting").textContent = config.greeting;
  document.getElementById("letterDate").textContent = config.date;
  document.getElementById("letterBody").textContent = config.message;
  document.getElementById("signatureLabel").textContent = config.signatureLabel;
  document.getElementById("signatureName").textContent = config.signatureName;

  loadTrack(0);
  renderPhotos(config);
}

applyCardContent();
window.addEventListener("hashchange", applyCardContent);

// --- Envelope, Petal Burst & Replay ---
const stage = document.getElementById("stage");
const envelope = document.getElementById("envelope");
const replayBtn = document.getElementById("replayBtn");
const bouquetWrap = document.querySelector(".bouquet-wrap");
const PETAL_COLORS = ["#e87a96", "#f29b88", "#ffa6bc", "#fff2e8", "#d96b88"];

function triggerPetalBurst(count = 24) {
  const anchor = bouquetWrap || stage;
  if (!anchor) return;
  if (getComputedStyle(anchor).position === "static") anchor.style.position = "relative";

  const burstLayer = document.createElement("div");
  burstLayer.setAttribute("aria-hidden", "true");
  Object.assign(burstLayer.style, {
    position: "absolute",
    inset: "0",
    pointerEvents: "none",
    overflow: "visible",
    zIndex: "5"
  });
  anchor.appendChild(burstLayer);

  const rect = anchor.getBoundingClientRect();
  const originX = rect.width * 0.5;
  const originY = rect.height * 0.48;
  let longest = 0;

  for (let i = 0; i < count; i++) {
    const petal = document.createElement("span");
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const distance = 75 + Math.random() * 115;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance - 18;
    const size = 9 + Math.random() * 8;
    const rotStart = Math.random() * 180;
    const rotEnd = rotStart + (Math.random() > 0.5 ? 1 : -1) * (140 + Math.random() * 180);
    const duration = 700 + Math.random() * 450;
    const delay = Math.random() * 110;
    longest = Math.max(longest, duration + delay);

    Object.assign(petal.style, {
      position: "absolute",
      left: `${originX}px`,
      top: `${originY}px`,
      width: `${size}px`,
      height: `${size * 1.25}px`,
      background: PETAL_COLORS[i % PETAL_COLORS.length],
      borderRadius: "70% 0 70% 30%",
      opacity: "0",
      transform: `translate(-50%, -50%) rotate(${rotStart}deg) scale(0.35)`
    });
    burstLayer.appendChild(petal);

    const anim = petal.animate(
      [
        { opacity: 0, transform: `translate(-50%, -50%) rotate(${rotStart}deg) scale(0.35)` },
        { opacity: 0.95, offset: 0.22, transform: `translate(calc(-50% + ${dx * 0.45}px), calc(-50% + ${dy * 0.55}px)) rotate(${(rotStart + rotEnd) * 0.45}deg) scale(1.05)` },
        { opacity: 0, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 26}px)) rotate(${rotEnd}deg) scale(0.65)` }
      ],
      { duration, delay, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" }
    );
    anim.onfinish = () => petal.remove();
  }
  setTimeout(() => burstLayer.remove(), longest + 120);
}

function openCard() {
  if (envelope.classList.contains("opening")) return;
  startEndlessMusic();
  envelope.classList.add("opening");
  setTimeout(() => {
    stage.classList.add("opened");
    triggerPetalBurst(26);
  }, 550);
}

function replayCard() {
  stage.classList.remove("opened");
  setTimeout(() => envelope.classList.remove("opening"), 350);
}

envelope.addEventListener("click", openCard);
envelope.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") openCard();
});
replayBtn.addEventListener("click", replayCard);

const petalsContainer = document.getElementById("ambientPetals");
const petalColors = ["#e58ca0", "#f0a79a", "#f5c6c6", "#fce5d8"];

for (let i = 0; i < 16; i++) {
  const petal = document.createElement("div");
  petal.className = "floating-petal";
  petal.style.left = `${Math.random() * 100}vw`;
  petal.style.animationDuration = `${9 + Math.random() * 10}s`;
  petal.style.animationDelay = `${Math.random() * 10}s`;
  petal.style.background = petalColors[i % petalColors.length];
  petal.style.transform = `scale(${0.6 + Math.random() * 0.7})`;
  petalsContainer.appendChild(petal);
}
