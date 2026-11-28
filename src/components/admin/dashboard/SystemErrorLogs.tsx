import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Terminal,
  Clock,
  User,
  Globe,
  Search,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import { cn } from "../../../lib/utils";
import { Alert, AlertDescription } from "../../ui/alert";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Card } from "../../ui/card";
import { Input } from "../../ui/input";
import { Skeleton } from "../../ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../ui/table";
import { readSystemLogsApiV1AdminDashboardLogsGet } from "../../../client/sdk.gen";
import { SystemLogPublic } from "../../../client/types.gen";
import { useAuth } from "../../../contexts/AuthContext";

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 300;

const SystemErrorLogs: React.FC = () => {
  const { token } = useAuth();
  const [logs, setLogs] = useState<SystemLogPublic[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  // Only the newest request may update the list
  const latestRequest = useRef(0);

  const fetchLogs = useCallback(async () => {
    if (!token) return;
    const request = ++latestRequest.current;
    try {
      setIsLoading(true);
      setError(null);
      const response = await readSystemLogsApiV1AdminDashboardLogsGet({
        query: { page: currentPage, size: PAGE_SIZE, q: query || undefined },
      });
      if (request !== latestRequest.current) return;

      if (response.error || !response.data) {
        throw new Error("Failed to fetch system logs.");
      }

      const { items, total, pages } = response.data;
      // The page can disappear, e.g. after old logs are purged
      if (pages > 0 && currentPage > pages) {
        setCurrentPage(pages);
        return;
      }
      setLogs(items);
      setTotal(total);
      setTotalPages(pages);
    } catch (err: any) {
      if (request === latestRequest.current) setError(err.message);
    } finally {
      if (request === latestRequest.current) setIsLoading(false);
    }
  }, [token, currentPage, query]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Search once typing pauses, starting again from the first page
  useEffect(() => {
    const next = searchTerm.trim();
    if (next === query) return;
    const timer = setTimeout(() => {
      setQuery(next);
      setCurrentPage(1);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchTerm, query]);

  const toggleExpand = (id: string) => {
    setExpandedLogId(expandedLogId === id ? null : id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center justify-between gap-2 md:flex-row">
        <div className="relative w-full md:w-96">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            maxLength={200}
            placeholder="Search logs, paths, or users..."
            aria-label="Search logs"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={fetchLogs}
            title="Refresh Logs"
            aria-label="Refresh logs"
          >
            <RefreshCw className={cn(isLoading && "animate-spin")} />
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card className="gap-0 overflow-hidden py-0">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-6">Status & Time</TableHead>
              <TableHead className="px-6">Endpoint / Message</TableHead>
              <TableHead className="px-6 text-right">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && logs.length === 0 ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  <TableCell colSpan={3} className="px-6 py-6">
                    <Skeleton className="mx-auto h-4 w-3/4" />
                  </TableCell>
                </TableRow>
              ))
            ) : logs.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={3} className="px-6 py-16 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Terminal className="size-10 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      {query
                        ? "No server errors match your search."
                        : "No unhandled server errors recorded."}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => {
                const isExpanded = expandedLogId === log.id;
                return (
                  <React.Fragment key={log.id}>
                    <TableRow
                      data-state={isExpanded ? "selected" : undefined}
                      className="group cursor-pointer"
                      onClick={() => toggleExpand(log.id)}
                    >
                      <TableCell className="px-6 py-4 align-top">
                        <div className="grid justify-items-start gap-1.5">
                          <Badge variant={levelVariant(log.level)}>
                            {log.level}
                          </Badge>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Clock className="size-3" />
                            {new Date(log.created_at).toLocaleString()}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4 align-top whitespace-normal">
                        <div className="grid gap-1.5">
                          <div className="flex items-center gap-2">
                            {log.method && (
                              <Badge variant="outline" className="font-mono">
                                {log.method}
                              </Badge>
                            )}
                            <span className="max-w-md truncate font-mono text-sm font-medium text-foreground">
                              {log.path || "System Task"}
                            </span>
                          </div>
                          <p className="line-clamp-1 text-sm text-muted-foreground group-hover:line-clamp-none">
                            {log.message}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right align-top">
                        <div className="flex flex-col items-end gap-2">
                          <div className="flex items-center gap-3">
                            {log.user_id && (
                              <div
                                className="flex items-center gap-1 text-xs text-muted-foreground"
                                title={`User ID: ${log.user_id}`}
                              >
                                <User className="size-3" />
                                {log.user_id.split("-")[0]}...
                              </div>
                            )}
                            {log.status_code && (
                              <span
                                className={cn(
                                  "text-xs font-semibold tabular-nums",
                                  log.status_code >= 500
                                    ? "text-destructive"
                                    : "text-warning",
                                )}
                              >
                                {log.status_code}
                              </span>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-expanded={isExpanded}
                            aria-label={
                              isExpanded
                                ? "Hide log details"
                                : "Show log details"
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(log.id);
                            }}
                            className="-mr-2"
                          >
                            {isExpanded ? (
                              <ChevronUp className="text-primary" />
                            ) : (
                              <ChevronDown className="text-muted-foreground" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                    {isExpanded && (
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableCell
                          colSpan={3}
                          className="px-6 py-5 whitespace-normal"
                        >
                          <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                              <DetailBox icon={Globe} title="Execution Context">
                                <DetailRow label="Request Method">
                                  {log.method || "N/A"}
                                </DetailRow>
                                <DetailRow label="Status Code">
                                  <span className="text-destructive">
                                    {log.status_code || "N/A"}
                                  </span>
                                </DetailRow>
                                <DetailRow label="Request ID" mono>
                                  <span className="select-all">
                                    {log.request_id || "N/A"}
                                  </span>
                                </DetailRow>
                                <DetailRow label="Full Path" mono>
                                  {log.path || "N/A"}
                                </DetailRow>
                              </DetailBox>
                              <DetailBox icon={User} title="User Details">
                                <DetailRow label="Actor ID" mono>
                                  {log.user_id || "Anonymous"}
                                </DetailRow>
                                <DetailRow label="Timestamp">
                                  {new Date(log.created_at).toISOString()}
                                </DetailRow>
                              </DetailBox>
                            </div>

                            <div className="grid gap-2">
                              <h4 className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                                <Terminal className="size-3" /> Server Stack
                                Trace
                              </h4>
                              <pre className="max-h-[400px] overflow-auto rounded-lg border bg-muted p-4 font-mono text-xs leading-relaxed text-foreground">
                                {log.stack_trace ||
                                  "No stack trace available for this event."}
                              </pre>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </TableBody>
        </Table>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t px-6 py-3">
            <p className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                aria-label="Previous page"
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                aria-label="Next page"
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
        )}
      </Card>

      <div className="flex items-center justify-between px-1 text-sm text-muted-foreground">
        <div>
          Showing {logs.length} of {total} matching events
        </div>
        <div>Unhandled server errors (500) only</div>
      </div>
    </div>
  );
};

const levelVariant = (level: string) => {
  switch (level.toUpperCase()) {
    case "CRITICAL":
      return "destructive" as const;
    case "ERROR":
      return "danger" as const;
    case "WARNING":
      return "warning" as const;
    default:
      return "info" as const;
  }
};

const DetailBox = ({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) => (
  <div className="rounded-lg border bg-card p-4">
    <h4 className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
      <Icon className="size-3" /> {title}
    </h4>
    <dl className="grid gap-1">{children}</dl>
  </div>
);

const DetailRow = ({
  label,
  mono,
  children,
}: {
  label: string;
  mono?: boolean;
  children: React.ReactNode;
}) => (
  <div className="flex justify-between gap-4 text-xs">
    <dt className="text-muted-foreground">{label}:</dt>
    <dd className={cn("font-medium break-all", mono && "font-mono")}>
      {children}
    </dd>
  </div>
);

export default SystemErrorLogs;
