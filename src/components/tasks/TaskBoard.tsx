import {
  AlertCircle,
  ClipboardCheck,
  Loader2,
  Plus,
  Search,
} from "lucide-react";
import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../ui/empty";
import { Input } from "../ui/input";
import { PageHeader } from "../ui/page-header";
import { Skeleton } from "../ui/skeleton";
import TaskCard from "./TaskCard";
import { ToDoListPublic } from "../../client/types.gen";

interface TaskBoardProps {
  todos: ToDoListPublic[];
  searchTerm: string;
  onSearchChange: (val: string) => void;
  onAddClick: () => void;
  onToggleStatus: (todo: ToDoListPublic) => void;
  onEditClick: (todo: ToDoListPublic) => void;
  onDeleteTask: (id: string) => void;
  isLoading?: boolean;
  error?: string | null;
  /** Total number of tasks on the server; more than `todos.length` means more pages. */
  total?: number;
  onLoadMore?: () => void;
  isLoadingMore?: boolean;
}

const TaskBoard = ({
  todos,
  searchTerm,
  onSearchChange,
  onAddClick,
  onToggleStatus,
  onEditClick,
  onDeleteTask,
  isLoading,
  error,
  total = todos.length,
  onLoadMore,
  isLoadingMore,
}: TaskBoardProps) => {
  const hasMore = todos.length < total;
  const filteredTodos = todos.filter(
    (todo) =>
      todo.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      todo.description?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        as="h2"
        title="My Tasks"
        description="Manage and track your productivity"
        actions={
          <Button onClick={onAddClick}>
            <Plus />
            Create Task
          </Button>
        }
      />

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search tasks..."
          aria-label="Search tasks"
          className="pl-9"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : filteredTodos.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia>
              <ClipboardCheck />
            </EmptyMedia>
            <EmptyTitle>
              {searchTerm ? "No tasks found" : "You have no tasks yet"}
            </EmptyTitle>
            <EmptyDescription>
              {searchTerm
                ? "Try a different search term or clear the filter."
                : "Create your first task to get started."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredTodos.map((todo) => (
            <TaskCard
              key={todo.id}
              todo={todo}
              onToggle={onToggleStatus}
              onEdit={onEditClick}
              onDelete={onDeleteTask}
            />
          ))}
        </div>
      )}

      {!isLoading && hasMore && (
        <div className="flex flex-col items-center gap-3 pt-2">
          <p className="text-sm text-muted-foreground">
            Showing {todos.length} of {total} tasks
            {searchTerm && " (search covers the loaded tasks only)"}
          </p>
          {onLoadMore && (
            <Button
              variant="outline"
              onClick={onLoadMore}
              disabled={isLoadingMore}
            >
              {isLoadingMore && <Loader2 className="animate-spin" />}
              {isLoadingMore ? "Loading..." : "Load more"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default TaskBoard;
