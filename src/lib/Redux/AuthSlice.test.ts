import { describe, expect, it, vi, beforeEach } from "vitest";
import axios from "axios";
import { configureStore } from "@reduxjs/toolkit";
import authReducer, { clearUserData, login, signup } from "./AuthSlice";

vi.mock("axios", () => ({
  default: {
    request: vi.fn(),
  },
}));

const requestMock = vi.mocked(axios.request);

describe("AuthSlice", () => {
  beforeEach(() => {
    requestMock.mockReset();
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
        isError: false,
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

  it("handles login thunk fulfilled and stores token", async () => {
    requestMock.mockResolvedValueOnce({
      data: { message: "success", token: "jwt-123" },
    });
    const store = configureStore({ reducer: { auth: authReducer } });

    await store.dispatch(
      login({ email: "alice@example.com", password: "secret" })
    );

    expect(requestMock).toHaveBeenCalledWith({
      method: "post",
      url: "https://linked-posts.routemisr.com/users/signin",
      headers: { "Content-Type": "application/json" },
      data: { email: "alice@example.com", password: "secret" },
    });
    expect(store.getState().auth.isAuth).toBe(true);
    expect(store.getState().auth.userToken).toBe("jwt-123");
    expect(localStorage.getItem("token")).toBe("jwt-123");
  });

  it("returns axios error object when login request fails", async () => {
    const err = new Error("Network Error");
    requestMock.mockRejectedValueOnce(err);
    const store = configureStore({ reducer: { auth: authReducer } });

    const action = await store.dispatch(
      login({ email: "alice@example.com", password: "wrong" })
    );

    expect(action.payload).toBe(err);
  });

  it("handles login pending and rejected reducer transitions", () => {
    const base = {
      userData: null,
      userToken: null,
      isAuth: false,
      isError: true,
      isLoading: false,
    };
    const pending = authReducer(base, { type: login.pending.type });
    expect(pending.isLoading).toBe(true);
    expect(pending.isError).toBe(false);

    const rejected = authReducer(pending, { type: login.rejected.type });
    expect(rejected.isLoading).toBe(false);
    expect(rejected.isError).toBe(true);
  });

  it("handles signup thunk fulfilled, error catch, pending, and rejected", async () => {
    const payload = {
      name: "Alice",
      email: "alice@example.com",
      password: "Password1!",
      rePassword: "Password1!",
      dateOfBirth: "05-15-1995",
      gender: "female",
    };

    requestMock.mockResolvedValueOnce({ data: { message: "success" } });
    const store = configureStore({ reducer: { auth: authReducer } });

    const res = await store.dispatch(signup(payload));
    expect(res.payload).toEqual({ message: "success" });
    expect(requestMock).toHaveBeenCalledWith({
      method: "post",
      url: "https://linked-posts.routemisr.com/users/signup",
      headers: { "Content-Type": "application/json" },
      data: payload,
    });
    expect(store.getState().auth.isLoading).toBe(false);
    expect(store.getState().auth.isError).toBe(false);

    const err = new Error("Signup failed");
    requestMock.mockRejectedValueOnce(err);
    const failed = await store.dispatch(signup(payload));
    expect(failed.payload).toBe(err);

    const pending = authReducer(store.getState().auth, {
      type: signup.pending.type,
    });
    expect(pending.isLoading).toBe(true);

    const rejected = authReducer(pending, { type: signup.rejected.type });
    expect(rejected.isError).toBe(true);
    expect(rejected.isLoading).toBe(false);
  });
});
