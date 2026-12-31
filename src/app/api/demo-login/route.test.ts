import axios, { AxiosError, AxiosHeaders } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

vi.mock("axios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("axios")>();
  return {
    ...actual,
    default: {
      ...actual.default,
      post: vi.fn(),
      isAxiosError: actual.default.isAxiosError,
    },
  };
});

const postMock = vi.mocked(axios.post);

describe("POST /api/demo-login", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    postMock.mockReset();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("returns 503 when demo login env vars are missing", async () => {
    delete process.env.DEMO_LOGIN_EMAIL;
    delete process.env.DEMO_LOGIN_PASSWORD;

    const response = await POST();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "Demo login is not configured" });
  });

  it("forwards credentials to upstream signin endpoint and returns response", async () => {
    process.env.DEMO_LOGIN_EMAIL = "demo@example.com";
    process.env.DEMO_LOGIN_PASSWORD = "placeholder-value";
    postMock.mockResolvedValueOnce({
      status: 200,
      data: { message: "success", token: "demo-jwt" },
    });

    const response = await POST();
    expect(postMock).toHaveBeenCalledWith("https://linked-posts.routemisr.com/users/signin", {
      email: "demo@example.com",
      password: "placeholder-value",
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ message: "success", token: "demo-jwt" });
  });

  it("returns upstream status and body on Axios error", async () => {
    process.env.DEMO_LOGIN_EMAIL = "demo@example.com";
    process.env.DEMO_LOGIN_PASSWORD = "placeholder-value";
    postMock.mockRejectedValueOnce(
      new AxiosError("Unauthorized", "ERR_BAD_REQUEST", undefined, undefined, {
        status: 401,
        statusText: "Unauthorized",
        data: { error: "invalid credentials" },
        headers: {},
        config: { headers: new AxiosHeaders() },
      })
    );

    const response = await POST();
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "invalid credentials" });
  });

  it("returns 502 on unexpected failure", async () => {
    process.env.DEMO_LOGIN_EMAIL = "demo@example.com";
    process.env.DEMO_LOGIN_PASSWORD = "placeholder-value";
    postMock.mockRejectedValueOnce(new Error("socket hang up"));

    const response = await POST();
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "Demo login request failed" });
  });
});
