import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import SystemErrorLogs from "./SystemErrorLogs";
import { readSystemLogsApiV1AdminDashboardLogsGet } from "../../../client/sdk.gen";
import { AuthProvider } from "../../../contexts/AuthContext";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Mock the SDK
vi.mock("../../../client/sdk.gen", () => ({
  readSystemLogsApiV1AdminDashboardLogsGet: vi.fn(),
}));

// Mock useAuth
vi.mock("../../../contexts/AuthContext", () => ({
  useAuth: vi.fn(() => ({
    token: "fake-token",
    role: "SUPER",
  })),
  AuthProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  Role: {
    SUPER: "SUPER",
    ADMIN: "ADMIN",
    USER: "USER",
  },
}));

const mockLogs = {
  data: {
    data: [
      {
        id: "1",
        level: "ERROR",
        message: "Connection failed",
        method: "GET",
        path: "/api/v1/users",
        status_code: 500,
        stack_trace: "Error: Connection failed\n  at index.js:10:5",
        created_at: "2026-05-10T20:00:00Z",
        user_id: "user-123",
      },
      {
        id: "2",
        level: "CRITICAL",
        message: "Database corrupted",
        method: "POST",
        path: "/api/v1/admin/setup",
        status_code: 503,
        stack_trace: "Fatal: Database corrupted",
        created_at: "2026-05-10T21:00:00Z",
      },
    ],
    count: 2,
  },
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const renderWithProviders = (ui: React.ReactElement) => {
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  );
};

describe("SystemErrorLogs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders loading state then logs", async () => {
    vi.mocked(readSystemLogsApiV1AdminDashboardLogsGet).mockResolvedValue(
      mockLogs as any,
    );

    renderWithProviders(<SystemErrorLogs />);

    expect(screen.getByPlaceholderText(/Search logs/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Connection failed")).toBeInTheDocument();
      expect(screen.getByText("Database corrupted")).toBeInTheDocument();
    });

    expect(screen.getByText("ERROR")).toBeInTheDocument();
    expect(screen.getByText("CRITICAL")).toBeInTheDocument();
  });

  it("expands and collapses a log with the keyboard-accessible details button", async () => {
    renderWithProviders(<SystemErrorLogs />);
    await waitFor(() =>
      expect(screen.getByText("Database corrupted")).toBeInTheDocument(),
    );

    const [firstToggle] = screen.getAllByRole("button", {
      name: "Show log details",
    });
    expect(firstToggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(firstToggle);

    expect(screen.getByText("Execution Context")).toBeInTheDocument();
    const hide = screen.getByRole("button", { name: "Hide log details" });
    expect(hide).toHaveAttribute("aria-expanded", "true");

    // The button handles the click itself; it must not also toggle the row
    fireEvent.click(hide);
    expect(screen.queryByText("Execution Context")).not.toBeInTheDocument();
  });

  it("filters logs by search term", async () => {
    vi.mocked(readSystemLogsApiV1AdminDashboardLogsGet).mockResolvedValue(
      mockLogs as any,
    );

    renderWithProviders(<SystemErrorLogs />);

    await waitFor(() => {
      expect(screen.getByText("Connection failed")).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/Search logs/i);
    fireEvent.change(searchInput, { target: { value: "Database" } });

    expect(screen.queryByText("Connection failed")).not.toBeInTheDocument();
    expect(screen.getByText("Database corrupted")).toBeInTheDocument();
  });

  it("filters logs by level", async () => {
    vi.mocked(readSystemLogsApiV1AdminDashboardLogsGet).mockResolvedValue(
      mockLogs as any,
    );

    renderWithProviders(<SystemErrorLogs />);

    await waitFor(() => {
      expect(screen.getByText("Connection failed")).toBeInTheDocument();
    });

    const levelSelect = screen.getByRole("combobox");
    fireEvent.change(levelSelect, { target: { value: "CRITICAL" } });

    expect(screen.queryByText("Connection failed")).not.toBeInTheDocument();
    expect(screen.getByText("Database corrupted")).toBeInTheDocument();
  });

  it("expands log to show stack trace", async () => {
    vi.mocked(readSystemLogsApiV1AdminDashboardLogsGet).mockResolvedValue(
      mockLogs as any,
    );

    renderWithProviders(<SystemErrorLogs />);

    await waitFor(() => {
      expect(screen.getByText("Connection failed")).toBeInTheDocument();
    });

    // Initially stack trace is hidden
    expect(screen.queryByText(/at index.js:10:5/)).not.toBeInTheDocument();

    // Click to expand
    fireEvent.click(screen.getByText("Connection failed"));

    expect(screen.getByText(/at index.js:10:5/)).toBeInTheDocument();
    expect(screen.getByText("Execution Context")).toBeInTheDocument();
    expect(screen.getByText("User Details")).toBeInTheDocument();
  });

  it("handles refresh", async () => {
    vi.mocked(readSystemLogsApiV1AdminDashboardLogsGet).mockResolvedValue(
      mockLogs as any,
    );

    renderWithProviders(<SystemErrorLogs />);

    await waitFor(() => {
      expect(screen.getByText("Connection failed")).toBeInTheDocument();
    });

    const refreshButton = screen.getByTitle("Refresh Logs");
    fireEvent.click(refreshButton);

    expect(readSystemLogsApiV1AdminDashboardLogsGet).toHaveBeenCalledTimes(2);
  });

  it("displays error message on fetch failure", async () => {
    vi.mocked(readSystemLogsApiV1AdminDashboardLogsGet).mockResolvedValue({
      error: { message: "Failed" },
    } as any);

    renderWithProviders(<SystemErrorLogs />);

    await waitFor(() => {
      expect(
        screen.getByText(/Failed to fetch system logs/i),
      ).toBeInTheDocument();
    });
  });

  it("handles pagination with multiple pages of logs", async () => {
    // Generate 15 logs (page size is 10)
    const manyLogs = {
      data: {
        data: Array.from({ length: 15 }, (_, i) => ({
          id: `${i}`,
          level: "INFO",
          message: `Log message ${i}`,
          created_at: "2026-05-10T20:00:00Z",
        })),
        count: 15,
      },
    };

    vi.mocked(readSystemLogsApiV1AdminDashboardLogsGet).mockResolvedValue(
      manyLogs as any,
    );

    renderWithProviders(<SystemErrorLogs />);

    await waitFor(() => {
      expect(screen.getByText("Log message 0")).toBeInTheDocument();
    });

    // Should show page 1 of 2
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByText("Log message 9")).toBeInTheDocument();
    expect(screen.queryByText("Log message 10")).not.toBeInTheDocument();

    // Go to next page
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));

    await waitFor(() => {
      expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    });

    expect(screen.queryByText("Log message 9")).not.toBeInTheDocument();
    expect(screen.getByText("Log message 10")).toBeInTheDocument();
    expect(screen.getByText("Log message 14")).toBeInTheDocument();
  });
});
