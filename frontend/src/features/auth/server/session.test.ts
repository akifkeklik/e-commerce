import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));

const { accessMaxAge, writeSession, clearSession, readUser, ACCESS_COOKIE, REFRESH_COOKIE, USER_COOKIE } = await import(
  "./session"
);

type Stored = { value: string; options?: Record<string, unknown> };

type CookieStore = Parameters<typeof writeSession>[0];
const asStore = (store: ReturnType<typeof memoryStore>) => store as unknown as CookieStore;

function memoryStore() {
  const jar = new Map<string, Stored>();
  return {
    jar,
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)!.value } : undefined),
    set: (name: string, value: string, options?: Record<string, unknown>) => void jar.set(name, { value, options }),
    delete: (name: string) => void jar.delete(name),
  };
}

const auth = {
  accessToken: "access",
  refreshToken: "refresh",
  expiresIn: 900,
  user: { id: "1", username: "demo", firstName: "Demo", role: "CUSTOMER" },
};

describe("accessMaxAge", () => {
  it("expires the cookie shortly before the API rejects the token (expiresIn is in seconds)", () => {
    expect(accessMaxAge(900)).toBe(870);
  });

  it("never goes below 30 seconds", () => {
    expect(accessMaxAge(10)).toBe(30);
  });
});

describe("session cookies", () => {
  it("stores both tokens and the profile as httpOnly cookies", () => {
    const store = memoryStore();
    expect(writeSession(asStore(store), auth)).toEqual(auth.user);
    for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, USER_COOKIE]) {
      expect(store.jar.get(name)?.options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
    }
    expect(store.jar.get(ACCESS_COOKIE)?.options?.maxAge).toBe(870);
    expect(readUser(asStore(store))).toEqual(auth.user);
  });

  it("writes nothing for a response without tokens", () => {
    const store = memoryStore();
    expect(writeSession(asStore(store), { user: auth.user })).toBeNull();
    expect(store.jar.size).toBe(0);
  });

  it("clears every session cookie", () => {
    const store = memoryStore();
    writeSession(asStore(store), auth);
    clearSession(asStore(store));
    expect(store.jar.size).toBe(0);
  });

  it("treats a tampered profile cookie as signed out", () => {
    const store = memoryStore();
    store.set(USER_COOKIE, "%7Bnot-json");
    expect(readUser(asStore(store))).toBeNull();
  });
});
