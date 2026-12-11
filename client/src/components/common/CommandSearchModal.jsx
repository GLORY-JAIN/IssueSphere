import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bug,
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  Search,
  X,
} from 'lucide-react';
import { searchApi } from '../../api/search.api';
import { useDebounce } from '../../hooks/useDebounce';
import { Badge } from './Badge';
import { SkeletonList } from './Skeleton';
import { getErrorMessage } from '../../utils/formatters';

const QUICK_LINKS = [
  { id: 'nav-dashboard', label: 'Go to Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { id: 'nav-projects', label: 'Browse Projects', to: '/projects', icon: FolderKanban },
  { id: 'nav-issues', label: 'View My Issues', to: '/issues', icon: CheckSquare },
];

export const CommandSearchModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const inputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ projects: [], issues: [] });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const debouncedQuery = useDebounce(query, 200);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setResults({ projects: [], issues: [] });
    setError('');
    setActiveIndex(0);
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      setResults({ projects: [], issues: [] });
      setError('');
      setIsLoading(false);
      return undefined;
    }

    let cancelled = false;
    setIsLoading(true);
    setError('');

    searchApi
      .globalSearch(trimmed, 6)
      .then((data) => {
        if (!cancelled) {
          setResults({
            projects: data?.projects || [],
            issues: data?.issues || [],
          });
          setActiveIndex(0);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Search failed'));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, isOpen]);

  const flatItems = useMemo(() => {
    if (!debouncedQuery.trim()) {
      return QUICK_LINKS.map((item) => ({ ...item, kind: 'nav' }));
    }
    const projectItems = results.projects.map((p) => ({
      id: `project-${p.id}`,
      kind: 'project',
      to: `/projects/${p.id}`,
      project: p,
    }));
    const issueItems = results.issues.map((issue) => ({
      id: `issue-${issue.id}`,
      kind: 'issue',
      to: `/issues/${issue.id}`,
      issue,
    }));
    return [...projectItems, ...issueItems];
  }, [debouncedQuery, results]);

  const handleSelect = (to) => {
    onClose();
    navigate(to);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (flatItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatItems[activeIndex];
      if (target) {
        handleSelect(target.to);
      }
    }
  };

  if (!isOpen) return null;

  const trimmedQuery = debouncedQuery.trim();
  const hasResults = results.projects.length > 0 || results.issues.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/65 px-4 pt-20 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Global workspace search"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-violet-500" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects by name/key or issues by key/title..."
            aria-label="Search workspace"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command search"
            className="rounded-md border border-[var(--border-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Esc
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3">
          {!trimmedQuery ? (
            <div className="space-y-1">
              <p className="px-2 py-1 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                Quick Navigation
              </p>
              {flatItems.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.to)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition ${
                      isSelected
                        ? 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-60" />
                  </button>
                );
              })}
            </div>
          ) : isLoading ? (
            <SkeletonList rows={3} />
          ) : error ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-500 dark:text-rose-300"
            >
              {error}
            </div>
          ) : !hasResults ? (
            <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
              No projects or issues match &ldquo;{trimmedQuery}&rdquo;.
            </div>
          ) : (
            <div className="space-y-3">
              {results.projects.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                    Projects
                  </p>
                  <div className="space-y-1">
                    {results.projects.map((project, idx) => {
                      const isSelected = idx === activeIndex;
                      return (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => handleSelect(`/projects/${project.id}`)}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                            isSelected
                              ? 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
                              : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <FolderKanban className="h-4 w-4 shrink-0 text-violet-500" />
                            <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-xs font-semibold">
                              {project.key}
                            </span>
                            <span className="truncate font-medium">{project.name}</span>
                          </span>
                          <Badge tone={project.status === 'active' ? 'emerald' : 'slate'}>
                            {project.status}
                          </Badge>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {results.issues.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                    Issues
                  </p>
                  <div className="space-y-1">
                    {results.issues.map((issue, idx) => {
                      const flatIdx = results.projects.length + idx;
                      const isSelected = flatIdx === activeIndex;
                      return (
                        <button
                          key={issue.id}
                          type="button"
                          onClick={() => handleSelect(`/issues/${issue.id}`)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition ${
                            isSelected
                              ? 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
                              : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Bug className="h-4 w-4 shrink-0 text-cyan-500" />
                            <span className="shrink-0 font-mono text-xs font-semibold text-violet-500">
                              {issue.issueKey}
                            </span>
                            <span className="truncate font-medium">{issue.title}</span>
                          </span>
                          <span className="shrink-0 text-xs text-[var(--text-muted)]">
                            {issue.project?.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-[11px] text-[var(--text-muted)]">
          <span>↑↓ Navigate · Enter Open · Esc Close</span>
          <span>IssueSphere Search</span>
        </div>
      </div>
    </div>
  );
};
