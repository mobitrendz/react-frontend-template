import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import React from "react";
import UserTaskView from "./UserTaskView";
import * as sdk from "../../client/sdk.gen";
import { toast } from "sonner";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock("../../client/sdk.gen", () => ({
  readTodosApiV1TodosGet: vi.fn(),
  createTodoApiV1TodosPost: vi.fn(),
  updateTodoApiV1TodosIdPatch: vi.fn(),
  deleteTodoApiV1TodosIdDelete: vi.fn(),
}));

describe("UserTaskView", () => {
  const mockTodos = [
    {
      id: "1",
      title: "Task 1",
      description: "Desc 1",
      priority: "high",
      status: "pending",
      due_date_time: "2024-01-01T10:00:00Z",
    },
    {
      id: "2",
      title: "Task 2",
      description: "Desc 2",
      priority: "medium",
      status: "completed",
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    (sdk.readTodosApiV1TodosGet as any).mockResolvedValue({
      data: { data: mockTodos },
    });
  });

  it("fetches and renders todos on mount", async () => {
    render(<UserTaskView />);

    await waitFor(() => {
      expect(screen.getByText("Task 1")).toBeInTheDocument();
      expect(screen.getByText("Task 2")).toBeInTheDocument();
    });
  });

  it("opens create form when Add Task is clicked", async () => {
    render(<UserTaskView />);
    await waitFor(() => expect(screen.getByText("Task 1")).toBeInTheDocument());

    const addBtn = screen.getByText("Create Task"); // assuming TaskBoard renders this
    fireEvent.click(addBtn);

    expect(screen.getByText("Create New Task")).toBeInTheDocument();
  });

  it("submits a new task successfully", async () => {
    (sdk.createTodoApiV1TodosPost as any).mockResolvedValue({});

    render(<UserTaskView />);
    await waitFor(() => expect(screen.getByText("Task 1")).toBeInTheDocument());

    fireEvent.click(screen.getByText("Create Task"));

    // Fill out form
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "New Task Title" },
    });
    const createBtns = screen.getAllByRole("button", { name: "Create Task" });
    fireEvent.submit(createBtns[createBtns.length - 1]);

    await waitFor(() => {
      expect(sdk.createTodoApiV1TodosPost).toHaveBeenCalledWith({
        body: expect.objectContaining({ title: "New Task Title" }),
      });
      // Should re-fetch
      expect(sdk.readTodosApiV1TodosGet).toHaveBeenCalledTimes(2);
    });
  });

  it("keeps the form open and shows a toast when saving fails", async () => {
    (sdk.createTodoApiV1TodosPost as any).mockResolvedValue({
      error: { status: 422, detail: "Title is too long" },
    });

    render(<UserTaskView />);
    await waitFor(() => expect(screen.getByText("Task 1")).toBeInTheDocument());

    fireEvent.click(screen.getByText("Create Task"));
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Too long" },
    });
    const createBtns = screen.getAllByRole("button", { name: "Create Task" });
    fireEvent.submit(createBtns[createBtns.length - 1]);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Title is too long"),
    );
    // The dialog is still open with the typed title, and nothing was refetched
    expect(screen.getByText("Create New Task")).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveValue("Too long");
    expect(sdk.readTodosApiV1TodosGet).toHaveBeenCalledTimes(1);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("opens edit form and updates a task successfully", async () => {
    (sdk.updateTodoApiV1TodosIdPatch as any).mockResolvedValue({});

    render(<UserTaskView />);
    await waitFor(() => expect(screen.getByText("Task 1")).toBeInTheDocument());

    // Click edit on the first task
    const editBtns = screen.getAllByLabelText("Edit Task");
    fireEvent.click(editBtns[0]);

    expect(screen.getByText("Edit Task")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Updated Title" },
    });
    fireEvent.submit(screen.getByRole("button", { name: "Update Task" }));

    await waitFor(() => {
      expect(sdk.updateTodoApiV1TodosIdPatch).toHaveBeenCalledWith({
        path: { id: "1" },
        body: expect.objectContaining({ title: "Updated Title" }),
      });
    });
  });

  it("toggles task status", async () => {
    (sdk.updateTodoApiV1TodosIdPatch as any).mockResolvedValue({});

    render(<UserTaskView />);
    await waitFor(() => expect(screen.getByText("Task 1")).toBeInTheDocument());

    // Task 1 is pending, so clicking toggle should change it to completed
    // Task 1 is the first card, so its toggle is the first match
    fireEvent.click(
      screen.getAllByRole("button", { name: "Mark as completed" })[0],
    );

    await waitFor(() => {
      expect(sdk.updateTodoApiV1TodosIdPatch).toHaveBeenCalledWith({
        path: { id: "1" },
        body: { status: "completed" },
      });
    });
  });

  it.each([
    [
      "the server rejects the change",
      () =>
        (sdk.updateTodoApiV1TodosIdPatch as any).mockResolvedValue({
          error: { status: 403, detail: "Not enough permissions" },
        }),
    ],
    [
      "the request throws",
      () =>
        (sdk.updateTodoApiV1TodosIdPatch as any).mockRejectedValue(
          new Error("Not enough permissions"),
        ),
    ],
  ])("shows a toast when toggling fails because %s", async (_, fail) => {
    fail();
    render(<UserTaskView />);
    await screen.findByText("Task 1");

    fireEvent.click(
      screen.getAllByRole("button", { name: "Mark as completed" })[0],
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Not enough permissions"),
    );
  });

  it("asks for confirmation in a dialog, then deletes the task", async () => {
    (sdk.deleteTodoApiV1TodosIdDelete as any).mockResolvedValue({ data: {} });

    render(<UserTaskView />);
    await screen.findByText("Task 1");

    fireEvent.click(screen.getAllByLabelText("Delete Task")[0]);

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Delete this task?");
    expect(dialog).toHaveTextContent("Task 1 will be permanently deleted.");
    expect(sdk.deleteTodoApiV1TodosIdDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(sdk.deleteTodoApiV1TodosIdDelete).toHaveBeenCalledWith({
        path: { id: "1" },
      });
    });
    expect(toast.success).toHaveBeenCalledWith("Task deleted");
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
  });

  it("does not delete when the dialog is cancelled", async () => {
    render(<UserTaskView />);
    await screen.findByText("Task 1");

    fireEvent.click(screen.getAllByLabelText("Delete Task")[0]);
    await screen.findByRole("alertdialog");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(sdk.deleteTodoApiV1TodosIdDelete).not.toHaveBeenCalled();
  });

  it("shows a toast when deleting fails", async () => {
    (sdk.deleteTodoApiV1TodosIdDelete as any).mockResolvedValue({
      error: { status: 404, detail: "ToDo not found" },
    });

    render(<UserTaskView />);
    await screen.findByText("Task 1");
    fireEvent.click(screen.getAllByLabelText("Delete Task")[0]);
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("ToDo not found");
    });
    expect(toast.success).not.toHaveBeenCalled();
  });

  describe("UX States", () => {
    it("displays empty state when no tasks exist", async () => {
      (sdk.readTodosApiV1TodosGet as any).mockResolvedValue({
        data: { data: [] },
      });

      render(<UserTaskView />);

      await waitFor(() => {
        expect(screen.getByText(/You have no tasks yet/i)).toBeInTheDocument();
        expect(screen.getByText(/Create your first task/i)).toBeInTheDocument();
      });
    });

    it("displays error message when API fails", async () => {
      (sdk.readTodosApiV1TodosGet as any).mockResolvedValue({
        error: { detail: "Failed to fetch tasks from server" },
      });

      render(<UserTaskView />);

      await waitFor(() => {
        expect(
          screen.getByText("Failed to fetch tasks from server"),
        ).toBeInTheDocument();
      });
    });

    it("displays loading skeletons during fetch", async () => {
      // Return a promise that doesn't resolve immediately
      (sdk.readTodosApiV1TodosGet as any).mockReturnValue(
        new Promise(() => {}),
      );

      render(<UserTaskView />);

      // Skeletons are rendered while loading
      const skeletons = document.querySelectorAll(".animate-pulse");
      expect(skeletons.length).toBeGreaterThan(0);
    });
  });

  describe("pagination", () => {
    const makeTodos = (from: number, n: number) =>
      Array.from({ length: n }, (_, i) => ({
        id: `t${from + i}`,
        title: `Paged ${from + i}`,
        priority: "low",
        status: "pending",
      }));

    it("loads the first page and more on request", async () => {
      (sdk.readTodosApiV1TodosGet as any)
        .mockResolvedValueOnce({
          data: { data: makeTodos(0, 100), count: 150 },
        })
        .mockResolvedValueOnce({
          data: { data: makeTodos(100, 50), count: 150 },
        });

      render(<UserTaskView />);

      expect(
        await screen.findByText("Showing 100 of 150 tasks"),
      ).toBeInTheDocument();
      expect(sdk.readTodosApiV1TodosGet).toHaveBeenLastCalledWith({
        query: { skip: 0, limit: 100 },
      });

      fireEvent.click(screen.getByRole("button", { name: /Load more/i }));

      expect(await screen.findByText("Paged 149")).toBeInTheDocument();
      expect(sdk.readTodosApiV1TodosGet).toHaveBeenLastCalledWith({
        query: { skip: 100, limit: 100 },
      });
      expect(screen.queryByText(/Showing .* tasks/)).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /Load more/i }),
      ).not.toBeInTheDocument();
    });

    it("keeps every loaded task when refreshing after a change", async () => {
      (sdk.readTodosApiV1TodosGet as any)
        .mockResolvedValueOnce({
          data: { data: makeTodos(0, 100), count: 150 },
        })
        .mockResolvedValueOnce({
          data: { data: makeTodos(100, 50), count: 150 },
        })
        .mockResolvedValue({
          data: { data: makeTodos(0, 150), count: 150 },
        });
      (sdk.deleteTodoApiV1TodosIdDelete as any).mockResolvedValue({});

      render(<UserTaskView />);
      await screen.findByText("Showing 100 of 150 tasks");
      fireEvent.click(screen.getByRole("button", { name: /Load more/i }));
      await screen.findByText("Paged 149");

      fireEvent.click(screen.getAllByTitle(/Delete/i)[0]);
      fireEvent.click(await screen.findByRole("button", { name: "Delete" }));

      await waitFor(() => {
        expect(sdk.readTodosApiV1TodosGet).toHaveBeenLastCalledWith({
          query: { skip: 0, limit: 150 },
        });
      });
    });

    it("shows an error when loading more fails", async () => {
      (sdk.readTodosApiV1TodosGet as any)
        .mockResolvedValueOnce({
          data: { data: makeTodos(0, 100), count: 150 },
        })
        .mockResolvedValueOnce({
          error: { status: 500, detail: "Internal Server Error" },
        });

      render(<UserTaskView />);
      await screen.findByText("Showing 100 of 150 tasks");
      fireEvent.click(screen.getByRole("button", { name: /Load more/i }));

      expect(
        await screen.findByText("Internal Server Error"),
      ).toBeInTheDocument();
      expect(screen.getByText("Showing 100 of 150 tasks")).toBeInTheDocument();
    });

    it("notes that search covers only the loaded tasks", async () => {
      (sdk.readTodosApiV1TodosGet as any).mockResolvedValueOnce({
        data: { data: makeTodos(0, 100), count: 150 },
      });
      render(<UserTaskView />);
      await screen.findByText("Showing 100 of 150 tasks");

      fireEvent.change(screen.getByPlaceholderText(/Search tasks/i), {
        target: { value: "Paged 1" },
      });

      expect(
        screen.getByText(/search covers the loaded tasks only/i),
      ).toBeInTheDocument();
    });
  });
});
