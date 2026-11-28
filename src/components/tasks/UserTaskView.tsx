import { useState, useEffect, useRef } from "react";
import TaskBoard from "./TaskBoard";
import TaskForm from "./TaskForm";
import {
  readTodosApiV1TodosGet,
  createTodoApiV1TodosPost,
  updateTodoApiV1TodosIdPatch,
  deleteTodoApiV1TodosIdDelete,
} from "../../client/sdk.gen";
import {
  ToDoListPublic,
  ToDoPriority,
  ToDoStatus,
} from "../../client/types.gen";
import { extractApiError } from "../../lib/error-handler";
import { toast } from "sonner";
import { ConfirmDialog } from "../ui/confirm-dialog";

// GET /todos/ is paginated with skip/limit (limit 1-500, default 100) and
// returns `count` as the total number of the user's tasks.
const PAGE_SIZE = 100;
const MAX_LIMIT = 500;

const UserTaskView = () => {
  const [todos, setTodos] = useState<ToDoListPublic[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  // How many tasks are loaded, so a refresh after an edit keeps them all.
  const loadedCount = useRef(0);
  // Task waiting for delete confirmation; null when the dialog is closed.
  const [taskToDelete, setTaskToDelete] = useState<ToDoListPublic | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<ToDoListPublic | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<ToDoPriority>("medium");
  const [status, setStatus] = useState<ToDoStatus>("pending");
  const [dueDate, setDueDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const limit = Math.min(
        Math.max(loadedCount.current, PAGE_SIZE),
        MAX_LIMIT,
      );
      const response = await readTodosApiV1TodosGet({
        query: { skip: 0, limit },
      });
      if (response.error) {
        setError(extractApiError(response.error));
      } else if (response.data && response.data.data) {
        setTodos(response.data.data);
        setTotal(response.data.count);
        loadedCount.current = response.data.data.length;
      }
    } catch (err: any) {
      console.error("Failed to fetch todos:", err);
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadMore = async () => {
    try {
      setIsLoadingMore(true);
      setError(null);
      const response = await readTodosApiV1TodosGet({
        query: { skip: loadedCount.current, limit: PAGE_SIZE },
      });
      if (response.error) {
        setError(extractApiError(response.error));
      } else if (response.data && response.data.data) {
        const page = response.data.data;
        setTodos((prev) => {
          // Skip tasks already shown, in case the list shifted meanwhile.
          const seen = new Set(prev.map((t) => t.id));
          const next = [...prev, ...page.filter((t) => !seen.has(t.id))];
          loadedCount.current = next.length;
          return next;
        });
        setTotal(response.data.count);
      }
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleAddClick = () => {
    setEditingTodo(null);
    setTitle("");
    setDescription("");
    setPriority("medium");
    setStatus("pending");
    setDueDate("");
    setIsFormOpen(true);
  };

  const handleEditClick = (todo: ToDoListPublic) => {
    setEditingTodo(todo);
    setTitle(todo.title);
    setDescription(todo.description || "");
    setPriority(todo.priority || "medium");
    setStatus(todo.status || "pending");
    setDueDate(todo.due_date_time ? todo.due_date_time.slice(0, 16) : "");
    setIsFormOpen(true);
  };

  const handleToggleStatus = async (todo: ToDoListPublic) => {
    const nextStatus: ToDoStatus =
      todo.status === "completed" ? "pending" : "completed";
    try {
      const response = await updateTodoApiV1TodosIdPatch({
        path: { id: todo.id },
        body: { status: nextStatus },
      });
      if (response?.error) {
        toast.error(extractApiError(response.error));
        return;
      }
      await fetchTodos();
    } catch (error) {
      console.error("Failed to update status:", error);
      toast.error(extractApiError(error));
    }
  };

  const handleDeleteTask = (id: string) => {
    setTaskToDelete(todos.find((t) => t.id === id) ?? null);
  };

  const confirmDeleteTask = async () => {
    if (!taskToDelete) return;
    const { id } = taskToDelete;
    setTaskToDelete(null);
    try {
      const response = await deleteTodoApiV1TodosIdDelete({ path: { id } });
      if (response?.error) {
        toast.error(extractApiError(response.error));
        return;
      }
      toast.success("Task deleted");
      await fetchTodos();
    } catch (error) {
      console.error("Failed to delete task:", error);
      toast.error(extractApiError(error));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      const body = {
        title,
        description,
        priority,
        status,
        due_date_time: dueDate || null,
      };

      const response = editingTodo
        ? await updateTodoApiV1TodosIdPatch({
            path: { id: editingTodo.id },
            body,
          })
        : await createTodoApiV1TodosPost({ body });
      if (response?.error) {
        // Keep the form open so nothing typed is lost.
        toast.error(extractApiError(response.error));
        return;
      }

      setIsFormOpen(false);
      toast.success(editingTodo ? "Task updated" : "Task created");
      await fetchTodos();
    } catch (error) {
      console.error("Failed to save task:", error);
      toast.error(extractApiError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <TaskBoard
        todos={todos}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onAddClick={handleAddClick}
        onToggleStatus={handleToggleStatus}
        onEditClick={handleEditClick}
        onDeleteTask={handleDeleteTask}
        isLoading={isLoading}
        error={error}
        total={total}
        onLoadMore={handleLoadMore}
        isLoadingMore={isLoadingMore}
      />

      <ConfirmDialog
        open={taskToDelete !== null}
        onOpenChange={(open) => !open && setTaskToDelete(null)}
        title="Delete this task?"
        description={
          taskToDelete && (
            <>
              <span className="font-medium text-foreground">
                {taskToDelete.title}
              </span>{" "}
              will be permanently deleted.
            </>
          )
        }
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDeleteTask}
      />

      {isFormOpen && (
        <TaskForm
          title={title}
          description={description}
          priority={priority}
          status={status}
          dueDate={dueDate}
          isEditing={!!editingTodo}
          isSubmitting={isSubmitting}
          onClose={() => setIsFormOpen(false)}
          onSubmit={handleSubmit}
          onTitleChange={setTitle}
          onDescriptionChange={setDescription}
          onPriorityChange={setPriority}
          onStatusChange={setStatus}
          onDueDateChange={setDueDate}
        />
      )}
    </div>
  );
};

export default UserTaskView;
