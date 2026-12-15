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