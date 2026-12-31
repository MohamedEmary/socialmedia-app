import axios from "axios";
import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api";

export async function POST() {
  const email = process.env.DEMO_LOGIN_EMAIL;
  const password = process.env.DEMO_LOGIN_PASSWORD;

  if (!email || !password) {
    return NextResponse.json({ error: "Demo login is not configured" }, { status: 503 });
  }

  try {
    const response = await axios.post(`${API_BASE_URL}/users/signin`, { email, password });
    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json(error.response.data, { status: error.response.status });
    }
    return NextResponse.json({ error: "Demo login request failed" }, { status: 502 });
  }
}
