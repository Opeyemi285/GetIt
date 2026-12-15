const KEY = "token";

export const getToken = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export const setToken = (t: string) => {
  try {
    localStorage.setItem(KEY, t);
  } catch {}
};

export const clearToken = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {}
};

export const AUTH_ENTRY = "/login";

export const isLoggedIn = () => getToken() !== null;

const NEXT_KEY = "getit_runner_next";

export function setNext(path: string) {
  try {
    sessionStorage.setItem(NEXT_KEY, path);
  } catch {}
}

// returns the saved path once, and only if it is a local path (blocks "//evil.com" redirects)
export function takeNext(): string | null {
  try {
    const p = sessionStorage.getItem(NEXT_KEY);
    sessionStorage.removeItem(NEXT_KEY);
    return p && p.startsWith("/") && !p.startsWith("//") ? p : null;
  } catch {
    return null;
  }
}