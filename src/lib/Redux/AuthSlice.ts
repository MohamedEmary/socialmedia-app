import {
  authState,
  loginData,
  LoginResponse,
  signupData,
  SignupResponse,
} from "@/app/types/auth.types";
import { api, getApiErrorMessage } from "@/lib/api";
import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";

const getInitialToken = () => {
  if (typeof window !== "undefined") {
    return localStorage.getItem("token") || null;
  }
  return null;
};

const getInitialAuth = () => getInitialToken() !== null;

const initialState: authState = {
  userData: null,
  userToken: getInitialToken(),
  isAuth: getInitialAuth(),
  isError: false,
  isLoading: false,
};

export const login = createAsyncThunk<LoginResponse, loginData, { rejectValue: string }>(
  "auth/login",
  async (data, { rejectWithValue }) => {
    try {
      const response = await api.post<LoginResponse>("/users/signin", data);
      return response.data;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Incorrect email or password"));
    }
  }
);

export const demoLogin = createAsyncThunk<LoginResponse, void, { rejectValue: string }>(
  "auth/demoLogin",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.post<LoginResponse>("/api/demo-login");
      return response.data;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Demo login is unavailable"));
    }
  }
);

export const signup = createAsyncThunk<SignupResponse, signupData, { rejectValue: string }>(
  "auth/signup",
  async (data, { rejectWithValue }) => {
    try {
      const response = await api.post<SignupResponse>("/users/signup", data);
      return response.data;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Something went wrong! please try again"));
    }
  }
);

function applyAuthenticatedState(state: authState, action: PayloadAction<LoginResponse>) {
  state.isLoading = false;
  if (!action.payload.token) {
    state.isError = true;
    return;
  }

  state.isError = false;
  state.userToken = action.payload.token;
  state.isAuth = true;
  if (typeof window !== "undefined") {
    localStorage.setItem("token", action.payload.token);
  }
}

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearUserData: (state) => {
      state.userData = null;
      state.userToken = null;
      state.isAuth = false;
      state.isError = false;
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(login.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(login.fulfilled, applyAuthenticatedState);
    builder.addCase(login.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });

    builder.addCase(demoLogin.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(demoLogin.fulfilled, applyAuthenticatedState);
    builder.addCase(demoLogin.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });

    builder.addCase(signup.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(signup.fulfilled, (state) => {
      state.isError = false;
      state.isLoading = false;
    });
    builder.addCase(signup.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });
  },
});

export const { clearUserData } = authSlice.actions;
export default authSlice.reducer;
