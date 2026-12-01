import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { passwordResetUrl, recoveryLinkState } from "@/lib/password-recovery";
import ResetPassword from "@/pages/ResetPassword";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(), getUser: vi.fn(), updateUser: vi.fn(), signOut: vi.fn(),
  recovering: false, success: vi.fn(), error: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: mocks } }));
vi.mock("@/hooks/use-auth", () => ({ useAuth: () => ({ recovering: mocks.recovering, signOut: mocks.signOut }) }));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.error } }));

function openReset() {
  render(<MemoryRouter initialEntries={["/reset-password"]}><Routes>
    <Route path="/reset-password" element={<ResetPassword />} />
    <Route path="/login" element={<div>Login após recuperação</div>} />
  </Routes></MemoryRouter>);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.recovering = false;
  mocks.getSession.mockResolvedValue({ data: { session: { user: { id: "test-user" } } }, error: null });
  mocks.getUser.mockResolvedValue({ data: { user: { id: "test-user" } }, error: null });
  mocks.updateUser.mockResolvedValue({ error: null });
  mocks.signOut.mockResolvedValue(undefined);
  window.history.replaceState(null, "", "/reset-password");
});
afterEach(cleanup);

describe("password recovery", () => {
  it("sends native requests to the public HTTPS reset page, never localhost", () => {
    expect(passwordResetUrl("https://localhost", true)).toBe("https://nutricasascan.app/reset-password");
  });
  it("keeps web recovery on the requesting origin", () => {
    expect(passwordResetUrl("https://www.nutricasascan.app", false)).toBe("https://www.nutricasascan.app/reset-password");
  });
  it("recognizes hash recovery and PKCE codes, prioritizing expired-link errors", () => {
    expect(recoveryLinkState("https://nutricasascan.app/reset-password#type=recovery")).toBe("recovery");
    expect(recoveryLinkState("https://nutricasascan.app/reset-password?code=example")).toBe("recovery");
    expect(recoveryLinkState("https://nutricasascan.app/reset-password#error_code=otp_expired&type=recovery")).toBe("error");
  });
  it("does not enable recovery just because an ordinary user is signed in", async () => {
    openReset();
    await screen.findByRole("alert");
    expect(mocks.getUser).not.toHaveBeenCalled();
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
  it("rejects a recovery URL when Auth rejects its session", async () => {
    window.history.replaceState(null, "", "/reset-password#type=recovery");
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: new Error("expired") });
    openReset();
    await screen.findByRole("alert");
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
  it("saves a confirmed password through Auth, signs out and returns to login", async () => {
    mocks.recovering = true;
    openReset();
    fireEvent.change(await screen.findByLabelText("Nova senha"), { target: { value: "SenhaNova123" } });
    fireEvent.change(screen.getByLabelText("Confirme a nova senha"), { target: { value: "SenhaNova123" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));
    await screen.findByText("Login após recuperação");
    expect(mocks.updateUser).toHaveBeenCalledWith({ password: "SenhaNova123" });
    expect(mocks.signOut).toHaveBeenCalledOnce();
  });
  it("rejects failed token exchange even when an older session exists", async () => {
    window.history.replaceState(null, "", "/reset-password?code=expired");
    mocks.getSession.mockResolvedValue({ data: { session: { user: { id: "old-session" } } }, error: new Error("invalid code") });
    openReset();
    await screen.findByRole("alert");
    expect(mocks.getUser).not.toHaveBeenCalled();
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
  it("rejects passwords shorter than eight characters", async () => {
    mocks.recovering = true;
    openReset();
    const input = await screen.findByLabelText("Nova senha");
    fireEvent.change(input, { target: { value: "1234567" } });
    fireEvent.change(screen.getByLabelText("Confirme a nova senha"), { target: { value: "1234567" } });
    const form = input.closest("form");
    if (!form) throw new Error("Missing recovery form");
    fireEvent.submit(form);
    expect(mocks.updateUser).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalled();
  });
  it("never updates Auth with mismatched passwords", async () => {
    mocks.recovering = true;
    openReset();
    fireEvent.change(await screen.findByLabelText("Nova senha"), { target: { value: "SenhaNova123" } });
    fireEvent.change(screen.getByLabelText("Confirme a nova senha"), { target: { value: "OutraSenha123" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalled());
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
});