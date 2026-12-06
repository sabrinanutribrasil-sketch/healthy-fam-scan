import { describe, it, expect } from "vitest";
import { isStrongPassword } from "@/lib/password-rules";

describe("regras de senha", () => {
  it("aceita senha com 8+, maiúscula, minúscula e número", () => expect(isStrongPassword("Casa2024")).toBe(true));
  it("recusa sem número", () => expect(isStrongPassword("CasaVerde")).toBe(false));
  it("recusa sem maiúscula", () => expect(isStrongPassword("casa2024")).toBe(false));
  it("recusa curta", () => expect(isStrongPassword("Ca2")).toBe(false));
});
