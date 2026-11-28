import { Component, ErrorInfo, ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "./ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "./ui/empty";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background p-6">
          <Empty className="max-w-xl border bg-card shadow-sm">
            <EmptyHeader>
              <EmptyMedia variant="destructive">
                <TriangleAlert />
              </EmptyMedia>
              <EmptyTitle>Application Crash</EmptyTitle>
              <EmptyDescription>
                Something went wrong in the dashboard. Please try refreshing or
                contact support.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent className="max-w-full">
              <pre className="max-h-48 w-full overflow-auto rounded-md border bg-muted p-4 text-left font-mono text-xs break-all whitespace-pre-wrap text-destructive">
                {this.state.error?.toString()}
              </pre>
              <Button onClick={() => window.location.reload()}>
                Refresh Application
              </Button>
            </EmptyContent>
          </Empty>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
