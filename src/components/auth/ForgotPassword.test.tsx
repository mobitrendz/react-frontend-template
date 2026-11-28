import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import ForgotPassword from "./ForgotPassword";
import { recoverPasswordApiV1LoginPasswordRecoveryPost } from "../../client/sdk.gen";

vi.mock("../../client/sdk.gen", () => ({
  recoverPasswordApiV1LoginPasswordRecoveryPost: vi.fn(),
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <ForgotPassword />
    </MemoryRouter>,
  );

const submitEmail = (email: string) => {
  fireEvent.change(screen.getByLabelText(/Email Address/i), {
    target: { value: email },
  });
  fireEvent.click(screen.getByRole("button", { name: /Send Reset Link/i }));
};

describe("ForgotPassword", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends the email and shows the backend's neutral message", async () => {
    vi.mocked(recoverPasswordApiV1LoginPasswordRecoveryPost).mockResolvedValue({
      data: {
        message:
          "If that email is registered, we sent a password recovery link",
      },
    } as any);
    renderPage();

    submitEmail("someone@example.com");

    expect(await screen.findByRole("status")).toHaveTextContent(
      /If that email is registered, we sent a password recovery link\. Check your inbox/,
    );
    expect(recoverPasswordApiV1LoginPasswordRecoveryPost).toHaveBeenCalledWith({
      body: { email: "someone@example.com" },
    });
    expect(screen.queryByLabelText(/Email Address/i)).not.toBeInTheDocument();
  });

  it("shows the API error, e.g. when rate limited", async () => {
    vi.mocked(recoverPasswordApiV1LoginPasswordRecoveryPost).mockResolvedValue({
      error: { status: 429, detail: "Rate limit exceeded: 3 per 1 minute" },
    } as any);
    renderPage();

    submitEmail("someone@example.com");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Rate limit exceeded: 3 per 1 minute",
    );
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
  });

  it("shows a network error", async () => {
    vi.mocked(recoverPasswordApiV1LoginPasswordRecoveryPost).mockRejectedValue(
      new TypeError("Failed to fetch"),
    );
    renderPage();

    submitEmail("someone@example.com");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to fetch",
    );
  });

  it("links back to sign in", () => {
    renderPage();
    expect(
      screen.getByRole("link", { name: /Back to sign in/i }),
    ).toHaveAttribute("href", "/login");
  });
});
