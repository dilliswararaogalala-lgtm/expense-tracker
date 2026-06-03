import { assertEquals } from "@std/assert";
import { registerSchema, loginSchema } from "../src/validation/authSchemas.ts";

Deno.test("registerSchema - valid input passes", () => {
  const result = registerSchema.safeParse({
    name: "Jane Doe",
    email: "jane@example.com",
    password: "password123",
  });
  assertEquals(result.success, true);
});

Deno.test("registerSchema - weak password rejected (< 8 chars)", () => {
  const result = registerSchema.safeParse({
    name: "Jane Doe",
    email: "jane@example.com",
    password: "short",
  });
  assertEquals(result.success, false);
  if (!result.success) {
    assertEquals(result.error.issues[0].message, "Password must be at least 8 characters");
  }
});

Deno.test("registerSchema - invalid email rejected", () => {
  const result = registerSchema.safeParse({
    name: "Jane Doe",
    email: "not-an-email",
    password: "password123",
  });
  assertEquals(result.success, false);
});

Deno.test("registerSchema - empty name rejected", () => {
  const result = registerSchema.safeParse({
    name: "",
    email: "jane@example.com",
    password: "password123",
  });
  assertEquals(result.success, false);
});

Deno.test("loginSchema - valid credentials pass", () => {
  const result = loginSchema.safeParse({
    email: "jane@example.com",
    password: "password123",
  });
  assertEquals(result.success, true);
});

Deno.test("loginSchema - rememberMe defaults to false", () => {
  const result = loginSchema.safeParse({
    email: "jane@example.com",
    password: "password123",
  });
  assertEquals(result.success, true);
  if (result.success) {
    assertEquals(result.data.rememberMe, false);
  }
});

Deno.test("loginSchema - rememberMe: true accepted", () => {
  const result = loginSchema.safeParse({
    email: "jane@example.com",
    password: "password123",
    rememberMe: true,
  });
  assertEquals(result.success, true);
  if (result.success) {
    assertEquals(result.data.rememberMe, true);
  }
});
