import { configureStore } from "@reduxjs/toolkit";
import axios from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import authReducer, { clearUserData, demoLogin, login, signup } from "./AuthSlice";

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: {
      post: vi.fn(),
    },
  };
});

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

const apiPostMock = vi.mocked(api.post);
const axiosPostMock = vi.mocked(axios.post);

describe("AuthSlice", () => {
  beforeEach(() => {
    apiPostMock.mockReset();
    axiosPostMock.mockReset();
    localStorage.clear();
  });

  it("reads initial auth state from localStorage on module load", async () => {
    vi.resetModules();
    localStorage.setItem("token", "stored-token");
    const modWithToken = await import("./AuthSlice");
    const stateWithToken = modWithToken.default(undefined, { type: "init" });
    expect(stateWithToken.userToken).toBe("stored-token");
    expect(stateWithToken.isAuth).toBe(true);

    vi.resetModules();
    localStorage.clear();
    const modNoToken = await import("./AuthSlice");
    const stateNoToken = modNoToken.default(undefined, { type: "init" });
    expect(stateNoToken.userToken).toBeNull();
    expect(stateNoToken.isAuth).toBe(false);
  });

  it("clears user data and removes token from localStorage", () => {
    localStorage.setItem("token", "abc");
    const next = authReducer(
      {
        userData: "user",
        userToken: "abc",
        isAuth: true,
        isError: true,
        isLoading: false,
      },
      clearUserData()
    );
    expect(next).toEqual({
      userData: null,
      userToken: null,
      isAuth: false,
      isError: false,
      isLoading: false,
    });
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("handles login fulfilled and stores token", async () => {
    apiPostMock.mockResolvedValueOnce({
      data: { message: "success", token: "jwt-123" },
    });
    const store = configureStore({ reducer: { auth: authReducer } });

    await store.dispatch(login({ email: "alice@example.com", password: "secret" }));

    expect(apiPostMock).toHaveBeenCalledWith("/users/signin", {
      email: "alice@example.com",
      password: "secret",
    });
    expect(store.getState().auth.isAuth).toBe(true);
    expect(store.getState().auth.userToken).toBe("jwt-123");
    expect(localStorage.getItem("token")).toBe("jwt-123");
  });

  it("does not authenticate when login succeeds without a token", async () => {
    apiPostMock.mockResolvedValueOnce({
      data: { message: "error", token: "" },
    });
    const store = configureStore({ reducer: { auth: authReducer } });

    await store.dispatch(login({ email: "alice@example.com", password: "secret" }));

    expect(store.getState().auth.isAuth).toBe(false);
    expect(store.getState().auth.isError).toBe(true);
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("rejects failed login without setting isAuth or writing localStorage", async () => {
    apiPostMock.mockRejectedValueOnce(new Error("Invalid credentials"));
    const store = configureStore({ reducer: { auth: authReducer } });

    const action = await store.dispatch(login({ email: "alice@example.com", password: "wrong" }));

    expect(login.rejected.match(action)).toBe(true);
    expect(action.payload).toBe("Invalid credentials");
    expect(store.getState().auth.isAuth).toBe(false);
    expect(store.getState().auth.userToken).toBeNull();
    expect(store.getState().auth.isError).toBe(true);
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("handles demoLogin fulfilled and rejected transitions", async () => {
    axiosPostMock.mockResolvedValueOnce({
      data: { message: "success", token: "demo-jwt" },
    });
    const store = configureStore({ reducer: { auth: authReducer } });

    await store.dispatch(demoLogin());
    expect(axiosPostMock).toHaveBeenCalledWith("/api/demo-login");
    expect(store.getState().auth.isAuth).toBe(true);
    expect(localStorage.getItem("token")).toBe("demo-jwt");

    store.dispatch(clearUserData());
    axiosPostMock.mockRejectedValueOnce(new Error("Not configured"));
    const failed = await store.dispatch(demoLogin());
    expect(demoLogin.rejected.match(failed)).toBe(true);
    expect(store.getState().auth.isAuth).toBe(false);
    expect(store.getState().auth.isError).toBe(true);
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("handles signup fulfilled and rejected transitions", async () => {
    const payload = {
      name: "Alice",
      email: "alice@example.com",
      password: "Password1!",
      rePassword: "Password1!",
      dateOfBirth: "05-15-1995",
      gender: "female",
    };

    apiPostMock.mockResolvedValueOnce({ data: { message: "success" } });
    const store = configureStore({ reducer: { auth: authReducer } });

    const ok = await store.dispatch(signup(payload));
    expect(signup.fulfilled.match(ok)).toBe(true);
    expect(apiPostMock).toHaveBeenCalledWith("/users/signup", payload);
    expect(store.getState().auth.isError).toBe(false);

    apiPostMock.mockRejectedValueOnce(new Error("Signup failed"));
    const failed = await store.dispatch(signup(payload));
    expect(signup.rejected.match(failed)).toBe(true);
    expect(failed.payload).toBe("Signup failed");
    expect(store.getState().auth.isError).toBe(true);
  });
});
