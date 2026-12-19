import jwt from "jsonwebtoken";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { customerIdFrom, jwtSecret, signCustomerToken, tokenFrom } from "./customer";

const SECRET = "test-secret-" + Math.random().toString(36).slice(2);
const request = ({ cookie, bearer }: { cookie?: string; bearer?: string }) => ({
  cookies: { get: (name: string) => (name === "token" && cookie ? { value: cookie } : undefined) },
  headers: new Headers(bearer ? { authorization: `Bearer ${bearer}` } : {}),
});
const customer = { id: "11111111-1111-4111-8111-111111111111", email: "ama@example.com", role: "USER" };

describe("customer sign-in", () => {
  const saved = process.env.JWT_SECRET;
  beforeEach(() => {
    process.env.JWT_SECRET = SECRET;
  });
  afterEach(() => {
    process.env.JWT_SECRET = saved;
  });

  it("knows the Customer from a token it signed, in the cookie or a Bearer header", () => {
    const token = signCustomerToken(customer);
    expect(customerIdFrom(request({ cookie: token }))).toBe(customer.id);
    expect(customerIdFrom(request({ bearer: token }))).toBe(customer.id);
  });

  it("refuses a token signed with the old fallback secret", () => {
    const forged = jwt.sign({ userId: customer.id }, "fallback-secret");
    expect(customerIdFrom(request({ cookie: forged }))).toBeNull();
  });

  it("refuses no token, a broken token and an expired one", () => {
    expect(customerIdFrom(request({}))).toBeNull();
    expect(customerIdFrom(request({ cookie: "not-a-token" }))).toBeNull();
    const expired = jwt.sign({ userId: customer.id, exp: Math.floor(Date.now() / 1000) - 60 }, SECRET);
    expect(customerIdFrom(request({ cookie: expired }))).toBeNull();
  });

  it("won't sign or accept anything when JWT_SECRET isn't set", () => {
    const token = signCustomerToken(customer);
    delete process.env.JWT_SECRET;
    expect(() => jwtSecret()).toThrow("JWT_SECRET is not set");
    expect(() => signCustomerToken(customer)).toThrow("JWT_SECRET is not set");
    expect(customerIdFrom(request({ cookie: token }))).toBeNull();
  });

  it("prefers the cookie to the header", () => {
    expect(tokenFrom(request({ cookie: "a", bearer: "b" }))).toBe("a");
    expect(tokenFrom(request({ bearer: "b" }))).toBe("b");
  });
});
