"use client";

/**
 * Device/browser fingerprint used as the userId for progress tracking.
 *
 * Strategy: the id is computed once from stable browser + device signals and
 * then cached in localStorage. localStorage is the primary source (survives
 * browser updates that change the signals); the fingerprint is the fallback
 * so that a user who clears site data gets the same id back and keeps the
 * words they already marked as learned.
 */

const ID_KEY = "vocab:deviceId";
const NAME_KEY = "vocab:deviceName";
const ADOPT_KEY = "vocab:legacyAdoptOffered";

export const USER_ID_RE = /^[A-Za-z0-9_-]{3,64}$/;

function fnv1aHex(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  // 8 hex chars, doubled with a second pass for a bit more width
  let h2 = 0x811c9dc5 ^ input.length;
  for (let i = input.length - 1; i >= 0; i--) {
    h2 ^= input.charCodeAt(i);
    h2 = Math.imul(h2, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
}

async function hashHex(input: string): Promise<string> {
  try {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
      return Array.from(new Uint8Array(buf))
        .slice(0, 8)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    /* falls through to the non-crypto hash */
  }
  return fnv1aHex(input);
}

function canvasSignal(): string {
  try {
    const c = document.createElement("canvas");
    c.width = 220;
    c.height = 40;
    const ctx = c.getContext("2d");
    if (!ctx) return "no-canvas";
    const grad = ctx.createLinearGradient(0, 0, 220, 40);
    grad.addColorStop(0, "#22d3ee");
    grad.addColorStop(1, "#818cf8");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 220, 40);
    ctx.font = "16px 'Arial'";
    ctx.fillStyle = "rgba(20,20,40,0.85)";
    ctx.fillText("Vokabeln ÄÖÜ äöüß 1234", 4, 26);
    ctx.beginPath();
    ctx.arc(190, 20, 14, 0, Math.PI * 2);
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    return fnv1aHex(c.toDataURL());
  } catch {
    return "canvas-err";
  }
}

function webglSignal(): string {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl") || c.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (!gl) return "no-webgl";
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    const vendor = dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
    const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return `${vendor}~${renderer}`;
  } catch {
    return "webgl-err";
  }
}

/**
 * Only signals that stay stable for the same browser on the same machine.
 * Window/screen size and devicePixelRatio are deliberately left out: they
 * change when an external monitor is plugged in.
 */
function collectSignals(): string {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return [
    nav.userAgent,
    nav.platform,
    nav.language,
    (nav.languages || []).join(","),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    String(screen.colorDepth),
    String(nav.hardwareConcurrency ?? 0),
    String(nav.deviceMemory ?? 0),
    String(nav.maxTouchPoints ?? 0),
    canvasSignal(),
    webglSignal(),
  ].join("|");
}

export type DeviceIdentity = {
  id: string;
  label: string;
  /** true when the id had to be derived from the fingerprint in this session */
  derived: boolean;
};

export function describeDevice(): string {
  const ua = navigator.userAgent;
  let browser = "Browser";
  if (/Edg\//.test(ua)) browser = "Edge";
  else if (/OPR\//.test(ua)) browser = "Opera";
  else if (/Firefox\//.test(ua)) browser = "Firefox";
  else if (/Chrome\//.test(ua)) browser = "Chrome";
  else if (/Safari\//.test(ua)) browser = "Safari";

  let os = "";
  if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
  else if (/Android/.test(ua)) os = "Android";
  else if (/Mac OS X/.test(ua)) os = "macOS";
  else if (/Windows/.test(ua)) os = "Windows";
  else if (/Linux/.test(ua)) os = "Linux";

  return os ? `${browser} · ${os}` : browser;
}

export async function resolveDeviceIdentity(): Promise<DeviceIdentity> {
  const label = getDeviceName() || describeDevice();

  let stored: string | null = null;
  try {
    stored = localStorage.getItem(ID_KEY);
  } catch {
    /* private mode without storage access */
  }

  if (stored && USER_ID_RE.test(stored)) {
    return { id: stored, label, derived: false };
  }

  const id = "fp_" + (await hashHex(collectSignals()));
  try {
    localStorage.setItem(ID_KEY, id);
  } catch {
    /* ignore: the fingerprint is recomputed on every visit instead */
  }
  return { id, label, derived: true };
}

export function getDeviceName(): string {
  try {
    return localStorage.getItem(NAME_KEY) || "";
  } catch {
    return "";
  }
}

export function setDeviceName(name: string): void {
  try {
    if (name.trim()) localStorage.setItem(NAME_KEY, name.trim());
    else localStorage.removeItem(NAME_KEY);
  } catch {
    /* ignore */
  }
}

/** Replace the device id by hand (lets one person share progress across browsers). */
export function overrideDeviceId(id: string): boolean {
  if (!USER_ID_RE.test(id)) return false;
  try {
    localStorage.setItem(ID_KEY, id);
    return true;
  } catch {
    return false;
  }
}

export function legacyAdoptOffered(): boolean {
  try {
    return localStorage.getItem(ADOPT_KEY) === "1";
  } catch {
    return true;
  }
}

export function markLegacyAdoptOffered(): void {
  try {
    localStorage.setItem(ADOPT_KEY, "1");
  } catch {
    /* ignore */
  }
}
