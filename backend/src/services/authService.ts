import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { userRepository } from "../repositories/userRepository.ts";
import { categoryService } from "./categoryService.ts";
import type { RegisterInput, LoginInput } from "../validation/authSchemas.ts";
import type { UserProfile } from "../models/user.ts";

const ACCESS_SECRET = new TextEncoder().encode(
  Deno.env.get("JWT_SECRET") ?? "dev-access-secret-min-32-chars-long!",
);
const REFRESH_SECRET = new TextEncoder().encode(
  Deno.env.get("JWT_REFRESH_SECRET") ?? "dev-refresh-secret-min-32-chars-long!",
);

async function hashToken(token: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function generateTokens(
  userId: string,
  name: string,
  email: string,
  rememberMe = false,
): Promise<{ accessToken: string; refreshToken: string }> {
  const accessToken = await new SignJWT({ name, email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(ACCESS_SECRET);

  const refreshToken = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(rememberMe ? "30d" : "7d")
    .setJti(crypto.randomUUID())
    .sign(REFRESH_SECRET);

  return { accessToken, refreshToken };
}

type AppError = { status: number; message: string };
function appError(status: number, message: string): AppError {
  return { status, message };
}

export const authService = {
  async register(input: RegisterInput) {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) throw appError(409, "Email already in use");

    const password = await bcrypt.hash(input.password, 12);
    const now = new Date();
    const user = await userRepository.create({
      name: input.name,
      email: input.email.toLowerCase(),
      password,
      refreshTokenHashes: [],
      createdAt: now,
      updatedAt: now,
    });

    const userId = user._id!.toString();
    const { accessToken, refreshToken } = await generateTokens(userId, user.name, user.email);
    await userRepository.addRefreshTokenHash(userId, await hashToken(refreshToken));
    await categoryService.seedDefaultCategories(userId);

    const profile: UserProfile = { id: userId, name: user.name, email: user.email };
    return { accessToken, refreshToken, user: profile };
  },

  async login(input: LoginInput) {
    const user = await userRepository.findByEmail(input.email);
    const credentialsError = appError(401, "Invalid credentials");

    if (!user) throw credentialsError;
    const valid = await bcrypt.compare(input.password, user.password);
    if (!valid) throw credentialsError;

    const userId = user._id!.toString();
    const { accessToken, refreshToken } = await generateTokens(
      userId,
      user.name,
      user.email,
      input.rememberMe,
    );
    await userRepository.addRefreshTokenHash(userId, await hashToken(refreshToken));

    const profile: UserProfile = { id: userId, name: user.name, email: user.email };
    return { accessToken, refreshToken, user: profile, rememberMe: input.rememberMe };
  },

  async refresh(refreshToken: string) {
    try {
      const { payload } = await jwtVerify(refreshToken, REFRESH_SECRET);
      const userId = payload.sub!;
      const tokenHash = await hashToken(refreshToken);

      const isValid = await userRepository.hasRefreshTokenHash(userId, tokenHash);
      if (!isValid) throw appError(401, "Invalid refresh token");

      const user = await userRepository.findById(userId);
      if (!user) throw appError(401, "User not found");

      const accessToken = await new SignJWT({ name: user.name, email: user.email })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(userId)
        .setIssuedAt()
        .setExpirationTime("15m")
        .sign(ACCESS_SECRET);

      const profile: UserProfile = { id: userId, name: user.name, email: user.email };
      return { accessToken, user: profile };
    } catch (err) {
      const e = err as AppError;
      if (e.status) throw e;
      throw appError(401, "Invalid or expired refresh token");
    }
  },

  async logout(refreshToken: string): Promise<void> {
    try {
      const { payload } = await jwtVerify(refreshToken, REFRESH_SECRET);
      const tokenHash = await hashToken(refreshToken);
      await userRepository.removeRefreshTokenHash(payload.sub!, tokenHash);
    } catch {
      // Token already invalid — nothing to clean up
    }
  },
};
