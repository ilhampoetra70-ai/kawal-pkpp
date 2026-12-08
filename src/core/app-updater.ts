import { getNativeAppInfo } from "./native-android";

export const GITHUB_REPO_SLUG = "ilhampoetra70-ai/kawal-pkpp";
export const RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPO_SLUG}/releases`;
export const LATEST_RELEASE_API_URL = `https://api.github.com/repos/${GITHUB_REPO_SLUG}/releases/latest`;

const CACHE_KEY = "kawal_pkpp_update_cache_v1";
const DISMISSED_KEY = "kawal_pkpp_dismissed_update_v1";
const AUTO_CHECK_TTL_MS = 12 * 60 * 60 * 1000;

export const APP_BUNDLED_VERSION = __APP_VERSION__;

export interface UpdateCheckResult {
  status: "update_available" | "up_to_date" | "offline" | "error";
  currentVersion: string;
  currentBuild: string | null;
  isNativeAndroid: boolean;
  latestVersion: string | null;
  releaseTitle: string | null;
  releaseNotes: string | null;
  releaseUrl: string;
  publishedAt: string | null;
  apkDownloadUrl: string | null;
  apkFileName: string | null;
  apkSizeBytes: number | null;
  checkedAt: string;
  errorMessage?: string;
}

interface GitHubReleaseAsset {
  name?: string;
  size?: number;
  browser_download_url?: string;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  published_at?: string;
  assets?: GitHubReleaseAsset[];
}

function parseSemverParts(version: string): number[] {
  const cleaned = version.trim().replace(/^v/i, "").split("-")[0] ?? "0.0.0";
  return cleaned
    .split(".")
    .slice(0, 3)
    .map((part) => {
      const n = Number.parseInt(part.replace(/[^\d]/g, ""), 10);
      return Number.isFinite(n) ? n : 0;
    });
}

/**
 * Bandingkan dua versi semver (mengembalikan 1 jika a > b, -1 jika a < b, 0 jika sama).
 */
export function compareSemver(a: string, b: string): number {
  const pa = parseSemverParts(a);
  const pb = parseSemverParts(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i += 1) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function formatBytesMb(bytes: number | null): string | null {
  if (bytes == null || !Number.isFinite(bytes) || bytes <= 0) return null;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace(".", ",")} MB`;
}

export function getCachedUpdateResult(): UpdateCheckResult | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UpdateCheckResult;
    if (!parsed || typeof parsed.checkedAt !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveCachedUpdateResult(result: UpdateCheckResult): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(result));
  } catch {
    // Abaikan jika localStorage penuh atau diblokir
  }
}

export function isUpdateBannerDismissed(version: string | null): boolean {
  if (!version) return false;
  try {
    return localStorage.getItem(DISMISSED_KEY) === version;
  } catch {
    return false;
  }
}

export function dismissUpdateBanner(version: string): void {
  try {
    localStorage.setItem(DISMISSED_KEY, version);
  } catch {
    // Abaikan jika localStorage diblokir
  }
}

function pickApkAsset(assets: GitHubReleaseAsset[] | undefined): GitHubReleaseAsset | null {
  if (!Array.isArray(assets) || assets.length === 0) return null;
  const apks = assets.filter(
    (asset) =>
      typeof asset.name === "string" &&
      /\.apk$/i.test(asset.name) &&
      typeof asset.browser_download_url === "string"
  );
  if (apks.length === 0) return null;
  return apks.find((asset) => !/debug/i.test(asset.name ?? "")) ?? apks[0];
}

export async function checkForAppUpdate(options?: {
  force?: boolean;
}): Promise<UpdateCheckResult> {
  const installed = await getNativeAppInfo(APP_BUNDLED_VERSION);
  const nowIso = new Date().toISOString();

  if (!options?.force) {
    const cached = getCachedUpdateResult();
    if (cached && cached.currentVersion === installed.version) {
      const ageMs = Date.now() - Date.parse(cached.checkedAt);
      if (Number.isFinite(ageMs) && ageMs >= 0 && ageMs < AUTO_CHECK_TTL_MS) {
        return cached;
      }
    }
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {
      status: "offline",
      currentVersion: installed.version,
      currentBuild: installed.build,
      isNativeAndroid: installed.isNative,
      latestVersion: null,
      releaseTitle: null,
      releaseNotes: null,
      releaseUrl: RELEASES_PAGE_URL,
      publishedAt: null,
      apkDownloadUrl: null,
      apkFileName: null,
      apkSizeBytes: null,
      checkedAt: nowIso,
    };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(LATEST_RELEASE_API_URL, {
      headers: {
        Accept: "application/vnd.github+json",
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      let message = `Gagal memeriksa pembaruan (HTTP ${response.status}).`;
      if (response.status === 404) {
        message = "Rilis publik belum tersedia atau repositori belum dapat diakses.";
      } else if (response.status === 403) {
        message = "Batas permintaan GitHub sementara tercapai. Coba buka halaman Rilis langsung.";
      }
      return {
        status: "error",
        currentVersion: installed.version,
        currentBuild: installed.build,
        isNativeAndroid: installed.isNative,
        latestVersion: null,
        releaseTitle: null,
        releaseNotes: null,
        releaseUrl: RELEASES_PAGE_URL,
        publishedAt: null,
        apkDownloadUrl: null,
        apkFileName: null,
        apkSizeBytes: null,
        checkedAt: nowIso,
        errorMessage: message,
      };
    }

    const data = (await response.json()) as GitHubReleaseResponse;
    const rawTag = data.tag_name?.trim() ?? "";
    const latestVersion = rawTag.replace(/^v/i, "") || installed.version;
    const apkAsset = pickApkAsset(data.assets);
    const hasNewer = compareSemver(latestVersion, installed.version) > 0;

    const result: UpdateCheckResult = {
      status: hasNewer ? "update_available" : "up_to_date",
      currentVersion: installed.version,
      currentBuild: installed.build,
      isNativeAndroid: installed.isNative,
      latestVersion,
      releaseTitle: data.name?.trim() || `Kawal PKPP v${latestVersion}`,
      releaseNotes: data.body?.trim() || null,
      releaseUrl: data.html_url?.trim() || RELEASES_PAGE_URL,
      publishedAt: data.published_at ?? null,
      apkDownloadUrl: apkAsset?.browser_download_url ?? null,
      apkFileName: apkAsset?.name ?? null,
      apkSizeBytes: typeof apkAsset?.size === "number" ? apkAsset.size : null,
      checkedAt: nowIso,
    };

    saveCachedUpdateResult(result);
    return result;
  } catch (err) {
    const aborted = err instanceof DOMException && err.name === "AbortError";
    return {
      status: "error",
      currentVersion: installed.version,
      currentBuild: installed.build,
      isNativeAndroid: installed.isNative,
      latestVersion: null,
      releaseTitle: null,
      releaseNotes: null,
      releaseUrl: RELEASES_PAGE_URL,
      publishedAt: null,
      apkDownloadUrl: null,
      apkFileName: null,
      apkSizeBytes: null,
      checkedAt: nowIso,
      errorMessage: aborted
        ? "Koneksi pemeriksaan pembaruan melewati batas waktu (10 detik)."
        : "Tidak dapat terhubung ke server GitHub Releases.",
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
