import { Clock, Trash2, Pencil, CheckCircle2, Circle } from "lucide-react";
import { ToDoListPublic } from "../../client/types.gen";
import { cn } from "../../lib/utils";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";

interface TaskCardProps {
  todo: ToDoListPublic;
  onToggle: (todo: ToDoListPublic) => void;
  onEdit: (todo: ToDoListPublic) => void;
  onDelete: (id: string) => void;
}

const priorityVariant = {
  high: "danger",
  medium: "warning",
  low: "success",
} as const;

const TaskCard = ({ todo, onToggle, onEdit, onDelete }: TaskCardProps) => {
  const isCompleted = todo.status === "completed";

  return (
    <Card
      className={cn(
        "gap-0 p-5 transition-shadow hover:shadow-md",
        isCompleted && "opacity-70",
      )}
    >
      <div className="flex items-start gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => onToggle(todo)}
          aria-label={
            isCompleted ? "Mark as not completed" : "Mark as completed"
          }
          aria-pressed={isCompleted}
          className={cn(
            "-ml-1 shrink-0 rounded-full",
            isCompleted
              ? "text-primary"
              : "text-muted-foreground hover:text-primary",
          )}
        >
          {isCompleted ? (
            <CheckCircle2 className="size-5" />
          ) : (
            <Circle className="size-5" />
          )}
        </Button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3
              className={cn(
                "truncate pt-1 font-semibold",
                isCompleted
                  ? "text-muted-foreground line-through"
                  : "text-foreground",
              )}
            >
              {todo.title}
            </h3>
            <div className="-mr-2 flex shrink-0">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onEdit(todo)}
                className="text-muted-foreground"
                title="Edit Task"
                aria-label="Edit Task"
              >
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onDelete(todo.id)}
                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                title="Delete Task"
                aria-label="Delete Task"
              >
                <Trash2 />
              </Button>
            </div>
          </div>

          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
            {todo.description || "No description provided."}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Badge
              variant={priorityVariant[todo.priority || "medium"]}
              className="capitalize"
            >
              {todo.priority}
            </Badge>
            <Badge
              variant={isCompleted ? "success" : "info"}
              className="capitalize"
            >
              <span className="size-1.5 rounded-full bg-current" />
              {todo.status}
            </Badge>
            {todo.due_date_time && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="size-3.5" />
                {new Date(todo.due_date_time).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

export default TaskCard;
