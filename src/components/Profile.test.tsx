import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import Profile from "./Profile";
import * as sdk from "../client/sdk.gen";
import { useAuth, Role } from "../contexts/AuthContext";

// Mock the entire SDK
vi.mock("../client/sdk.gen", () => ({
  readMeApiV1UsersMeGet: vi.fn(() => Promise.resolve({ data: {} })),
  updateMeApiV1UsersMePatch: vi.fn(() => Promise.resolve({ data: {} })),
  updatePasswordApiV1UsersPasswordPatch: vi.fn(() =>
    Promise.resolve({ data: {} }),
  ),
}));

vi.mock("../lib/auth", () => ({
  auth: {
    initialize: vi.fn(),
    isAuthenticated: vi.fn(),
    clearToken: vi.fn(),
    getToken: vi.fn(),
    setToken: vi.fn(),
  },
}));

vi.mock("../contexts/AuthContext", () => ({
  useAuth: vi.fn(),
  Role: {
    SUPER: "SUPER",
    ADMIN: "ADMIN",
    USER: "USER",
  },
  AuthProvider: ({ children }: any) => <div>{children}</div>,
}));

describe("Profile Component", () => {
  const mockUser = {
    id: "user-123",
    email: "john@example.com",
    full_name: "John Doe",
    role: "user",
    is_active: true,
  };
  const mockLogout = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: mockUser as any,
      role: Role.USER,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout: mockLogout,
      hasPermission: vi.fn((r) => r === Role.USER),
      accessDenied: false,
      setAccessDenied: vi.fn(),
      token: "fake-token",
    });
    vi.mocked(sdk.readMeApiV1UsersMeGet).mockResolvedValue({
      data: mockUser,
    } as any);
    window.alert = vi.fn();
    window.confirm = vi.fn(() => true);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("handles profile update", async () => {
    vi.mocked(sdk.updateMeApiV1UsersMePatch).mockResolvedValue({
      data: { ...mockUser, full_name: "John Updated" },
    } as any);
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByText(/Edit Profile/i));
    const nameInput = await screen.findByLabelText(/Full Name/i);
    fireEvent.change(nameInput, { target: { value: "John Updated" } });
    fireEvent.click(screen.getByRole("button", { name: /Save Changes/i }));

    await waitFor(() => {
      expect(screen.getByText("John Updated")).toBeInTheDocument();
    });
    expect(sdk.updateMeApiV1UsersMePatch).toHaveBeenCalledWith({
      body: { full_name: "John Updated" },
    });
  });

  it("shows the API error when the profile update fails", async () => {
    vi.mocked(sdk.updateMeApiV1UsersMePatch).mockResolvedValue({
      error: { status: 409, detail: "User with this email already exists" },
    } as any);
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByText(/Edit Profile/i));
    fireEvent.change(await screen.findByLabelText(/Full Name/i), {
      target: { value: "Someone" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Changes/i }));

    expect(
      await screen.findByText(/User with this email already exists/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
  });

  it("handles password validation mismatch", async () => {
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByText("Change Password"));

    const currentPassInput = await screen.findByLabelText(/Current Password/i);
    const newPassInput = screen.getByLabelText(/^New Password$/i);
    const confirmPassInput = screen.getByLabelText(/Confirm New Password/i);

    fireEvent.change(currentPassInput, { target: { value: "any" } });
    fireEvent.change(newPassInput, { target: { value: "p1" } });
    fireEvent.change(confirmPassInput, { target: { value: "p2" } });

    fireEvent.click(screen.getByRole("button", { name: /^Update Password$/i }));
    expect(
      await screen.findByText(/New passwords do not match/i),
    ).toBeInTheDocument();
  });

  it("handles successful password update", async () => {
    vi.mocked(sdk.updatePasswordApiV1UsersPasswordPatch).mockResolvedValue({
      data: {},
    } as any);
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByText("Change Password"));

    fireEvent.change(await screen.findByLabelText(/Current Password/i), {
      target: { value: "oldpass" },
    });
    fireEvent.change(screen.getByLabelText(/^New Password$/i), {
      target: { value: "newpass" },
    });
    fireEvent.change(screen.getByLabelText(/Confirm New Password/i), {
      target: { value: "newpass" },
    });

    fireEvent.click(screen.getByRole("button", { name: /^Update Password$/i }));

    // Changing the password revokes every session, so the user is signed out
    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledWith("password_changed");
    });
  });

  it("shows the API error returned for a wrong current password", async () => {
    vi.mocked(sdk.updatePasswordApiV1UsersPasswordPatch).mockResolvedValue({
      error: { status: 400, detail: "Incorrect password" },
    } as any);
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByText("Change Password"));
    fireEvent.change(await screen.findByLabelText(/Current Password/i), {
      target: { value: "wrong" },
    });
    fireEvent.change(screen.getByLabelText(/^New Password$/i), {
      target: { value: "new" },
    });
    fireEvent.change(screen.getByLabelText(/Confirm New Password/i), {
      target: { value: "new" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Update Password$/i }));

    expect(await screen.findByText(/Incorrect password/i)).toBeInTheDocument();
    expect(mockLogout).not.toHaveBeenCalled();
  });

  it("handles password update failure", async () => {
    vi.mocked(sdk.updatePasswordApiV1UsersPasswordPatch).mockRejectedValue({
      detail: "Incorrect password",
    } as any);
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByText("Change Password"));
    fireEvent.change(await screen.findByLabelText(/Current Password/i), {
      target: { value: "wrong" },
    });
    fireEvent.change(screen.getByLabelText(/^New Password$/i), {
      target: { value: "new" },
    });
    fireEvent.change(screen.getByLabelText(/Confirm New Password/i), {
      target: { value: "new" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Update Password$/i }));

    expect(await screen.findByText(/Incorrect password/i)).toBeInTheDocument();
  });

  it("handles cancelling profile edit", async () => {
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByText(/Edit Profile/i));
    fireEvent.click(screen.getByRole("button", { name: /Cancel/i }));
    expect(screen.queryByLabelText(/Full Name/i)).not.toBeInTheDocument();
  });

  it("handles cancelling password change", async () => {
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByText("Change Password"));
    fireEvent.click(screen.getByRole("button", { name: /Cancel/i }));
    expect(
      screen.queryByLabelText(/Current Password/i),
    ).not.toBeInTheDocument();
  });

  it("does not offer self-service account deletion", async () => {
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Account Removal/i)).toBeInTheDocument();
    expect(screen.getByText(/ask an administrator/i)).toBeInTheDocument();
    expect(screen.queryByText(/Delete My Account/i)).not.toBeInTheDocument();
  });
});
