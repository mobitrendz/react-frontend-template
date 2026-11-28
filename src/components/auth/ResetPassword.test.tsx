import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import ResetPassword from "./ResetPassword";
import { resetPasswordApiV1LoginResetPasswordPost } from "../../client/sdk.gen";
import { useAuth } from "../../contexts/AuthContext";

vi.mock("../../client/sdk.gen", () => ({
  resetPasswordApiV1LoginResetPasswordPost: vi.fn(),
}));

vi.mock("../../contexts/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const LocationProbe = () => {
  const location = useLocation();
  return (
    <div data-testid="location">{location.pathname + location.search}</div>
  );
};

const renderPage = (url = "/reset-password?token=reset-token-123") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path="/reset-password"
          element={
            <>
              <ResetPassword />
              <LocationProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );

const fillAndSubmit = (password: string, confirm = password) => {
  fireEvent.change(screen.getByLabelText(/^New Password$/i), {
    target: { value: password },
  });
  fireEvent.change(screen.getByLabelText(/Confirm New Password/i), {
    target: { value: confirm },
  });
  fireEvent.click(screen.getByRole("button", { name: /Set New Password/i }));
};

describe("ResetPassword", () => {
  const mockLogout = vi.fn(async () => {});

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({ logout: mockLogout } as any);
  });

  it("removes the token from the address bar", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByTestId("location")).toHaveTextContent(
        /^\/reset-password$/,
      );
    });
  });

  it("resets the password with the token and signs out", async () => {
    vi.mocked(resetPasswordApiV1LoginResetPasswordPost).mockResolvedValue({
      data: { message: "Password updated successfully" },
    } as any);
    renderPage();

    fillAndSubmit("new-password-1");

    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledWith("password_changed");
    });
    expect(resetPasswordApiV1LoginResetPasswordPost).toHaveBeenCalledWith({
      body: { token: "reset-token-123", new_password: "new-password-1" },
    });
  });

  it("rejects a short password before calling the API", async () => {
    renderPage();
    fillAndSubmit("short");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /at least 8 characters/,
    );
    expect(resetPasswordApiV1LoginResetPasswordPost).not.toHaveBeenCalled();
  });

  it("rejects mismatched passwords before calling the API", async () => {
    renderPage();
    fillAndSubmit("new-password-1", "new-password-2");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Passwords do not match/,
    );
    expect(resetPasswordApiV1LoginResetPasswordPost).not.toHaveBeenCalled();
  });

  it("offers a new link when the token is invalid or expired", async () => {
    vi.mocked(resetPasswordApiV1LoginResetPasswordPost).mockResolvedValue({
      error: { status: 400, detail: "Invalid or expired password reset token" },
    } as any);
    renderPage();

    fillAndSubmit("new-password-1");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Invalid or expired password reset token");
    expect(
      screen.getByRole("link", { name: /Request a new link/i }),
    ).toHaveAttribute("href", "/forgot-password");
    expect(mockLogout).not.toHaveBeenCalled();
  });

  it("shows other API errors without the new-link hint", async () => {
    vi.mocked(resetPasswordApiV1LoginResetPasswordPost).mockResolvedValue({
      error: {
        status: 400,
        detail: "New password must be different from your recent passwords",
      },
    } as any);
    renderPage();

    fillAndSubmit("new-password-1");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "New password must be different from your recent passwords",
    );
    expect(
      screen.queryByRole("link", { name: /Request a new link/i }),
    ).not.toBeInTheDocument();
  });

  it("shows a network error", async () => {
    vi.mocked(resetPasswordApiV1LoginResetPasswordPost).mockRejectedValue(
      new TypeError("Failed to fetch"),
    );
    renderPage();
    fillAndSubmit("new-password-1");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to fetch",
    );
  });

  it("explains a link without a token", () => {
    renderPage("/reset-password");
    expect(screen.getByRole("alert")).toHaveTextContent(
      /This reset link is incomplete/,
    );
    expect(screen.queryByLabelText(/^New Password$/i)).not.toBeInTheDocument();
  });
});
