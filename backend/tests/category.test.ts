import { assertEquals } from "@std/assert";
import { createCategorySchema, updateCategorySchema } from "../src/validation/categorySchemas.ts";

Deno.test("createCategorySchema - valid EXPENSE category", () => {
  const result = createCategorySchema.safeParse({
    name: "Food",
    type: "EXPENSE",
    color: "#ef4444",
    icon: "utensils",
  });
  assertEquals(result.success, true);
});

Deno.test("createCategorySchema - valid INCOME category", () => {
  const result = createCategorySchema.safeParse({
    name: "Salary",
    type: "INCOME",
    color: "#22c55e",
    icon: "briefcase",
  });
  assertEquals(result.success, true);
});

Deno.test("createCategorySchema - invalid type rejected", () => {
  const result = createCategorySchema.safeParse({
    name: "Test",
    type: "SAVINGS",
    color: "#ef4444",
    icon: "tag",
  });
  assertEquals(result.success, false);
});

Deno.test("createCategorySchema - invalid hex color rejected", () => {
  const result = createCategorySchema.safeParse({
    name: "Test",
    type: "EXPENSE",
    color: "red",
    icon: "tag",
  });
  assertEquals(result.success, false);
});

Deno.test("createCategorySchema - defaults applied when color/icon omitted", () => {
  const result = createCategorySchema.safeParse({
    name: "Test",
    type: "EXPENSE",
  });
  assertEquals(result.success, true);
  if (result.success) {
    assertEquals(result.data.color, "#6366f1");
    assertEquals(result.data.icon, "tag");
  }
});

Deno.test("createCategorySchema - empty name rejected", () => {
  const result = createCategorySchema.safeParse({
    name: "",
    type: "EXPENSE",
  });
  assertEquals(result.success, false);
});

Deno.test("updateCategorySchema - partial update valid", () => {
  const result = updateCategorySchema.safeParse({ name: "Updated Name" });
  assertEquals(result.success, true);
});

Deno.test("updateCategorySchema - empty object valid (no changes)", () => {
  const result = updateCategorySchema.safeParse({});
  assertEquals(result.success, true);
});

Deno.test("updateCategorySchema - invalid color format rejected", () => {
  const result = updateCategorySchema.safeParse({ color: "not-a-hex" });
  assertEquals(result.success, false);
});
