import { Calendar, Flag, Activity } from "lucide-react";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { NativeSelect } from "../ui/native-select";
import { Textarea } from "../ui/textarea";
import { ToDoPriority, ToDoStatus } from "../../client/types.gen";

interface TaskFormProps {
  title: string;
  description: string;
  priority: ToDoPriority;
  status: ToDoStatus;
  dueDate: string;
  isEditing: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onTitleChange: (val: string) => void;
  onDescriptionChange: (val: string) => void;
  onPriorityChange: (val: ToDoPriority) => void;
  onStatusChange: (val: ToDoStatus) => void;
  onDueDateChange: (val: string) => void;
}

const TaskForm = ({
  title,
  description,
  priority,
  status,
  dueDate,
  isEditing,
  isSubmitting,
  onClose,
  onSubmit,
  onTitleChange,
  onDescriptionChange,
  onPriorityChange,
  onStatusChange,
  onDueDateChange,
}: TaskFormProps) => {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Task" : "Create New Task"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the details of this task."
              : "Add a task to your list."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              type="text"
              placeholder="What needs to be done?"
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="task-desc">Description</Label>
            <Textarea
              id="task-desc"
              placeholder="Add more context or sub-tasks..."
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="task-priority">
                <Flag />
                Priority
              </Label>
              <NativeSelect
                id="task-priority"
                value={priority}
                onChange={(e) =>
                  onPriorityChange(e.target.value as ToDoPriority)
                }
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </NativeSelect>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="task-status">
                <Activity />
                Status
              </Label>
              <NativeSelect
                id="task-status"
                value={status}
                onChange={(e) => onStatusChange(e.target.value as ToDoStatus)}
              >
                <option value="pending">Pending</option>
                <option value="in progress">In Progress</option>
                <option value="completed">Completed</option>
              </NativeSelect>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="task-due-date">
              <Calendar />
              Due Date
            </Label>
            <Input
              id="task-due-date"
              type="datetime-local"
              value={dueDate}
              onChange={(e) => onDueDateChange(e.target.value)}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Processing..."
                : isEditing
                  ? "Update Task"
                  : "Create Task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default TaskForm;
