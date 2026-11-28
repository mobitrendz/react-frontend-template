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
    items: [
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
        request_id: "req-abc-123",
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
    total: 2,
    page: 1,
    size: 10,
    pages: 1,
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

  it("searches on the server once typing pauses", async () => {
    vi.mocked(readSystemLogsApiV1AdminDashboardLogsGet).mockImplementation(
      (async ({ query }: any) =>
        query.q
          ? { data: { items: [], total: 0, page: 1, size: 10, pages: 0 } }
          : mockLogs) as any,
    );

    renderWithProviders(<SystemErrorLogs />);
    await waitFor(() => {
      expect(screen.getByText("Connection failed")).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/Search logs/i);
    fireEvent.change(searchInput, { target: { value: "no" } });
    fireEvent.change(searchInput, { target: { value: " nothing " } });

    expect(
      await screen.findByText("No server errors match your search."),
    ).toBeInTheDocument();
    // One initial load and one search: intermediate input is not sent
    expect(readSystemLogsApiV1AdminDashboardLogsGet).toHaveBeenCalledTimes(2);
    expect(readSystemLogsApiV1AdminDashboardLogsGet).toHaveBeenLastCalledWith({
      query: { page: 1, size: 10, q: "nothing" },
    });
  });

  it("explains the empty state when no errors are recorded", async () => {
    vi.mocked(readSystemLogsApiV1AdminDashboardLogsGet).mockResolvedValue({
      data: { items: [], total: 0, page: 1, size: 10, pages: 0 },
    } as any);

    renderWithProviders(<SystemErrorLogs />);

    await waitFor(() => {
      expect(
        screen.getByText("No unhandled server errors recorded."),
      ).toBeInTheDocument();
    });
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(
      screen.getByText("Unhandled server errors (500) only"),
    ).toBeInTheDocument();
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
    expect(screen.getByText("req-abc-123")).toBeInTheDocument();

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

  const pageOf = (page: number, total: number) => {
    const first = (page - 1) * 10;
    return {
      data: {
        items: Array.from(
          { length: Math.max(0, Math.min(10, total - first)) },
          (_, i) => ({
            id: `${first + i}`,
            level: "ERROR",
            message: `Log message ${first + i}`,
            created_at: "2026-05-10T20:00:00Z",
          }),
        ),
        total,
        page,
        size: 10,
        pages: Math.ceil(total / 10),
      },
    };
  };

  it("requests each page from the server", async () => {
    vi.mocked(readSystemLogsApiV1AdminDashboardLogsGet).mockImplementation(
      (async ({ query }: any) => pageOf(query.page, 15)) as any,
    );

    renderWithProviders(<SystemErrorLogs />);

    expect(await screen.findByText("Log message 0")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(
      screen.getByText("Showing 10 of 15 matching events"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next page" }));

    expect(await screen.findByText("Log message 14")).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    expect(screen.queryByText("Log message 9")).not.toBeInTheDocument();
    expect(readSystemLogsApiV1AdminDashboardLogsGet).toHaveBeenLastCalledWith({
      query: { page: 2, size: 10, q: undefined },
    });
  });

  it("falls back to the last page when the current one disappears", async () => {
    let total = 15;
    vi.mocked(readSystemLogsApiV1AdminDashboardLogsGet).mockImplementation(
      (async ({ query }: any) => pageOf(query.page, total)) as any,
    );

    renderWithProviders(<SystemErrorLogs />);
    await screen.findByText("Log message 0");
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    await screen.findByText("Log message 14");

    total = 5;
    fireEvent.click(screen.getByRole("button", { name: "Refresh logs" }));

    expect(await screen.findByText("Log message 0")).toBeInTheDocument();
    expect(
      screen.getByText("Showing 5 of 5 matching events"),
    ).toBeInTheDocument();
  });
});
