import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const signIn = vi.fn();
vi.mock("next-auth/react", () => ({ signIn: (...a: unknown[]) => signIn(...a) }));

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock("sonner", () => ({
  toast: {
    success: (...a: unknown[]) => toastSuccess(...a),
    error: (...a: unknown[]) => toastError(...a),
  },
}));

import LoginPage from "./page";

beforeEach(() => vi.clearAllMocks());

describe("LoginPage", () => {
  it("validates the form before calling signIn", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);
    // Valid email but a too-short password trips the schema; signIn must not fire.
    await user.type(screen.getByPlaceholderText(/you@example/i), "admin@acme.com");
    await user.type(screen.getByPlaceholderText("••••••••"), "123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText(/at least 6 characters/i)).toBeInTheDocument();
    expect(signIn).not.toHaveBeenCalled();
  });

  it("signs in and routes to /members on success", async () => {
    signIn.mockResolvedValueOnce({ error: null });
    const user = userEvent.setup();
    render(<LoginPage />);
    await user.type(screen.getByPlaceholderText(/you@example/i), "admin@acme.com");
    await user.type(screen.getByPlaceholderText("••••••••"), "password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() =>
      expect(signIn).toHaveBeenCalledWith("credentials", {
        email: "admin@acme.com",
        password: "password123",
        redirect: false,
      }),
    );
    expect(push).toHaveBeenCalledWith("/members");
    expect(toastSuccess).toHaveBeenCalledWith("Signed in");
  });

  it("surfaces an error toast on bad credentials and stays put", async () => {
    signIn.mockResolvedValueOnce({ error: "CredentialsSignin" });
    const user = userEvent.setup();
    render(<LoginPage />);
    await user.type(screen.getByPlaceholderText(/you@example/i), "admin@acme.com");
    await user.type(screen.getByPlaceholderText("••••••••"), "wrongpass");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Invalid email or password"));
    expect(push).not.toHaveBeenCalled();
  });
});
