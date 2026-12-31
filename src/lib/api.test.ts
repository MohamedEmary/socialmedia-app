import axios, { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";
import { api, API_BASE_URL, getApiErrorMessage } from "./api";

describe("api client", () => {
  it("uses default API base URL", () => {
    expect(API_BASE_URL).toBe("https://linked-posts.routemisr.com");
    expect(api.defaults.baseURL).toBe(API_BASE_URL);
  });

  it("attaches token from localStorage when header is absent and preserves explicit header", () => {
    const handlers = (
      api.interceptors.request as unknown as {
        handlers: Array<{
          fulfilled: (config: { headers: AxiosHeaders }) => { headers: AxiosHeaders };
        }>;
      }
    ).handlers;
    const interceptor = handlers[0].fulfilled;

    localStorage.setItem("token", "stored-jwt");
    const withStored = interceptor({ headers: new AxiosHeaders() });
    expect(withStored.headers.get("token")).toBe("stored-jwt");

    const explicitHeaders = new AxiosHeaders({ token: "explicit-jwt" });
    const preserved = interceptor({ headers: explicitHeaders });
    expect(preserved.headers.get("token")).toBe("explicit-jwt");

    localStorage.clear();
    const withoutToken = interceptor({ headers: new AxiosHeaders() });
    expect(withoutToken.headers.get("token")).toBeUndefined();
  });
});

describe("getApiErrorMessage", () => {
  it("extracts axios response error, message, or error.message, with fallback", () => {
    const makeAxiosError = (data: unknown, msg = "Request failed") =>
      new AxiosError(msg, "ERR_BAD_REQUEST", undefined, undefined, {
        data,
        status: 400,
        statusText: "Bad Request",
        headers: {},
        config: { headers: new AxiosHeaders() },
      });

    expect(getApiErrorMessage(makeAxiosError({ error: "API error" }), "fallback")).toBe(
      "API error"
    );
    expect(getApiErrorMessage(makeAxiosError({ message: "API message" }), "fallback")).toBe(
      "API message"
    );
    expect(getApiErrorMessage(makeAxiosError({}, "Axios msg"), "fallback")).toBe("Axios msg");
    expect(getApiErrorMessage(new Error("Plain error"), "fallback")).toBe("Plain error");
    expect(getApiErrorMessage("unknown", "fallback")).toBe("fallback");
    expect(axios.isAxiosError(makeAxiosError({}))).toBe(true);
  });
});
