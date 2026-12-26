import type { QuestionSet } from "../types.ts";

export const STARTER_SETS: QuestionSet[] = [
  {
    id: "starter-react-hooks",
    topic: "React & Hooks",
    seniority: "Senior",
    style: "Mixed",
    focusNotes:
      "Focus on stale closures, render scheduling, concurrent transitions, and real-world performance bottlenecks.",
    createdAt: "2026-12-20T14:30:00.000Z",
    updatedAt: "2026-12-20T14:30:00.000Z",
    isSaved: true,
    source: "curated",
    questions: [
      {
        id: "rh-q1",
        number: 1,
        category: "Hooks & Closures",
        difficulty: "Medium",
        estimatedMinutes: 8,
        question:
          "Explain how stale closures happen inside useEffect and setInterval callbacks. Compare solving the issue with a ref versus functional state updates versus adding dependencies.",
        hint: "Think about what lexical snapshot a render captures, and what changes when the effect cleanup tears down and re-registers.",
        answerSummary:
          "Each render creates its own function scope with fixed values for props and state. Long-lived callbacks like intervals or event listeners retain the snapshot from the render that created them unless refreshed or routed through a mutable ref.",
        keyPoints: [
          "Functional updates (setCount(c => c + 1)) avoid capturing stale state when the next state only depends on the previous value.",
          "Adding dependencies keeps values fresh, but tears down and restarts timers/subscriptions on every change—causing jitter or lost intervals.",
          "A ref updated in an effect (useEffectEvent pattern) keeps the latest callback identity reachable without restarting the underlying subscription.",
          "Avoid suppressing exhaustive-deps lint warnings; it usually hides a real synchronization bug.",
        ],
        codeSnippet: `function useInterval(callback: () => void, delay: number | null) {
  const savedCallback = useRef(callback);
  useLayoutEffect(() => {
    savedCallback.current = callback;
  });

  useEffect(() => {
    if (delay === null) return;
    const id = setInterval(() => savedCallback.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}`,
        followUps: [
          "Why might writing savedCallback.current directly during render be unsafe under concurrent rendering?",
          "How does React's useEffectEvent RFC address this pattern natively?",
        ],
        rubricCriteria: [
          "Clearly explains lexical closure capture per render frame",
          "Contrasts functional updates, dependency churn, and mutable ref indirection",
          "Mentions cleanup semantics and concurrent-safe ref updates",
        ],
        status: "mastered",
        bookmarked: true,
      },
      {
        id: "rh-q2",
        number: 2,
        category: "Performance",
        difficulty: "Hard",
        estimatedMinutes: 12,
        question:
          "A data grid with 2,000 visible rows becomes sluggish whenever a user types into a filter input above the table. Walk through your diagnosis steps and how you would combine useTransition, memoization, and list virtualization.",
        hint: "Separate urgent visual feedback (updating the input text) from non-urgent derived work (filtering and committing hundreds of rows).",
        answerSummary:
          "Start by profiling with React DevTools Flamegraph to isolate wasted renders versus expensive commit DOM cost. Keep typing urgent with controlled state, defer heavy filtering via useDeferredValue or startTransition, memoize row components with stable callbacks, and virtualize rows so the DOM only holds the viewport slice.",
        keyPoints: [
          "Measure first using React Profiler and Chrome Performance tab to distinguish JS render time from layout/paint time.",
          "Use useDeferredValue(query) or startTransition so keystrokes commit immediately while list reconciliation remains interruptible.",
          "Virtualization (windowing) cuts DOM node count and reconciliation work by orders of magnitude—usually the biggest win for large tables.",
          "Memoization (React.memo + stable keys/callbacks) only pays off when row props stay referentially equal and render work is genuinely heavy.",
        ],
        codeSnippet: `const deferredQuery = useDeferredValue(query);
const isStale = deferredQuery !== query;

const filteredRows = useMemo(() => {
  const q = deferredQuery.trim().toLowerCase();
  return q ? rows.filter((r) => r.searchText.includes(q)) : rows;
}, [rows, deferredQuery]);`,
        followUps: [
          "When is useDeferredValue preferable to debouncing the input value?",
          "How would you handle sticky headers and keyboard focus inside a virtualized table?",
        ],
        rubricCriteria: [
          "Starts with profiling before applying optimizations",
          "Explains interruptible rendering vs debouncing tradeoffs",
          "Recognizes DOM commit cost and virtualization impact",
        ],
        status: "review",
        bookmarked: true,
      },
      {
        id: "rh-q3",
        number: 3,
        category: "State Architecture",
        difficulty: "Medium",
        estimatedMinutes: 10,
        question:
          "When would you choose useReducer over multiple useState calls, and how do you avoid unnecessary re-renders when distributing that state through Context?",
        hint: "Consider atomic transitions between coupled fields, and remember that any context value reference change re-renders every consumer.",
        answerSummary:
          "Reach for useReducer when multiple state slices transition together based on domain events or when you want predictable, testable transition logic decoupled from UI handlers. To prevent Context broadcast cascades, split read state and dispatch into separate contexts and memoize value objects.",
        keyPoints: [
          "useReducer prevents impossible states (e.g., isLoading=true alongside error populated) by centralizing transitions in a pure function.",
          "Dispatch identity returned by useReducer is guaranteed stable across renders, so dispatch-only consumers never need to re-render on state updates.",
          "Splitting StateContext and DispatchContext lets trigger components stay static while data changes.",
          "If consumers frequently read unrelated slices of a large object, consider selector-based external stores (useSyncExternalStore) instead of plain Context.",
        ],
        codeSnippet: `const StateCtx = createContext<State | null>(null);
const DispatchCtx = createContext<Dispatch<Action> | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return (
    <StateCtx.Provider value={state}>
      <DispatchCtx.Provider value={dispatch}>{children}</DispatchCtx.Provider>
    </StateCtx.Provider>
  );
}`,
        followUps: [
          "Why does React.memo not stop a component from re-rendering when its consumed Context changes?",
          "How does useSyncExternalStore solve tearing in concurrent rendering?",
        ],
        rubricCriteria: [
          "Identifies coupled transitions and impossible-state prevention",
          "Explains splitting state vs dispatch contexts",
          "Knows selector/external store escape hatch for high-frequency updates",
        ],
        status: "unreviewed",
        bookmarked: false,
      },
      {
        id: "rh-q4",
        number: 4,
        category: "Lifecycle & Effects",
        difficulty: "Hard",
        estimatedMinutes: 10,
        question:
          "Under React StrictMode in development, effects mount, unmount, and remount. What real-world production bugs is this designed to expose, and how do you handle race conditions in data fetching inside useEffect?",
        hint: "Think about out-of-order network responses arriving after a parameter changes or component unmounts.",
        answerSummary:
          "StrictMode double-invokes setup and cleanup to surface missing teardown logic, uncancelled subscriptions, and non-idempotent side effects before they break concurrent features or Fast Refresh. For fetching in useEffect, pair AbortController or a cancellation flag with every request so slower stale responses cannot overwrite fresh UI state.",
        keyPoints: [
          "Always return a cleanup function that disconnects observers, removes listeners, clears timers, or aborts in-flight fetches.",
          "Race conditions happen when request A resolves after request B (e.g., rapid tab switching); ignore flags or AbortController prevent stale overwrites.",
          "Consider moving server cache fetching to a dedicated query library or framework loader to inherit deduping, retries, and caching.",
          "Distinguish event-driven side effects (belongs in event handlers) from synchronization side effects (belongs in useEffect).",
        ],
        codeSnippet: `useEffect(() => {
  const controller = new AbortController();
  setStatus("loading");

  fetch(\`/api/items?id=\${itemId}\`, { signal: controller.signal })
    .then((res) => res.json())
    .then((data) => setItem(data))
    .catch((err) => {
      if (err.name !== "AbortError") setError(err);
    });

  return () => controller.abort();
}, [itemId]);`,
        followUps: [
          "How does ignoring AbortError differ from letting it fall into your error boundary?",
          "Why does resetting state inside useEffect often cause an extra unnecessary render pass?",
        ],
        rubricCriteria: [
          "Connects StrictMode double-invoke to idempotency and cleanup",
          "Handles out-of-order responses using AbortController or ignore boolean",
          "Separates user-event effects from external synchronization",
        ],
        status: "unreviewed",
        bookmarked: false,
      },
      {
        id: "rh-q5",
        number: 5,
        category: "Custom Hooks",
        difficulty: "Easy",
        estimatedMinutes: 7,
        question:
          "What makes a custom hook API easy to maintain across a large frontend team? Describe common antipatterns to avoid when extracting hook logic.",
        hint: "Think about naming clarity, single responsibility, return shapes, and hidden side effects.",
        answerSummary:
          "Strong custom hooks model a cohesive capability, accept explicit inputs, clean up their own resources, and return a predictable, minimal interface. Common antipatterns include hiding unrelated network mutations inside UI hooks, wrapping simple synchronous math in a hook, and returning unstable objects that break downstream dependencies.",
        keyPoints: [
          "Name hooks after the domain capability (useDebouncedValue, useMediaQuery) rather than lifecycle timing (useMountEffect).",
          "Keep return shapes ergonomic: tuples for 2-value pairs that callers frequently rename, named objects for 3+ fields.",
          "Avoid hiding global side effects or coupling hooks tightly to specific DOM markup assumptions.",
          "Stabilize returned action functions with useCallback when consumers pass them into dependency arrays or memoized children.",
        ],
        codeSnippet: "",
        followUps: [
          "How do you unit test a custom hook that relies on browser APIs like ResizeObserver?",
          "When is a plain utility function better than a custom hook?",
        ],
        rubricCriteria: [
          "Articulates single responsibility and clear naming conventions",
          "Covers tuple vs object return tradeoffs",
          "Flags unnecessary hooks and unstable callback identities",
        ],
        status: "unreviewed",
        bookmarked: false,
      },
    ],
  },
  {
    id: "starter-postgres-indexing",
    topic: "PostgreSQL Indexing",
    seniority: "Senior",
    style: "Technical",
    focusNotes:
      "B-tree vs GIN vs GiST, composite column ordering, covering indexes, and reading EXPLAIN ANALYZE output.",
    createdAt: "2026-12-18T09:15:00.000Z",
    updatedAt: "2026-12-18T09:15:00.000Z",
    isSaved: true,
    source: "curated",
    questions: [
      {
        id: "pg-q1",
        number: 1,
        category: "Composite Indexes",
        difficulty: "Medium",
        estimatedMinutes: 9,
        question:
          "You have a composite B-tree index on (tenant_id, status, created_at). Which query patterns can efficiently use this index, and why does column order matter?",
        hint: "Apply the leftmost-prefix rule and separate equality predicates from range predicates.",
        answerSummary:
          "B-tree indexes sort entries lexicographically from left to right. Queries filtering by leading equality predicates can narrow down tightly, while range filters stop subsequent columns from acting as exact index lookups.",
        keyPoints: [
          "Place equality columns before range columns (e.g., tenant_id = ? AND status = ? AND created_at > ?).",
          "Queries filtering only on created_at cannot efficiently use a standard B-tree lookup on the leading columns.",
          "ORDER BY created_at DESC avoids an explicit Sort node when preceding columns are fixed by equality.",
          "High-selectivity columns do not always come first if a lower-selectivity column always uses equality (like tenant_id in multi-tenant SaaS).",
        ],
        codeSnippet: `CREATE INDEX idx_orders_tenant_status_created
  ON orders (tenant_id, status, created_at DESC);`,
        followUps: [
          "How would a partial index help if 95% of queries target only status = 'open'?",
          "When would PostgreSQL still choose a sequential scan even with this index present?",
        ],
        rubricCriteria: [
          "Correctly applies leftmost-prefix rule",
          "Explains equality before range ordering",
          "Discusses sort elimination and multi-tenant selectivity nuance",
        ],
        status: "mastered",
        bookmarked: false,
      },
      {
        id: "pg-q2",
        number: 2,
        category: "Index-Only Scans",
        difficulty: "Hard",
        estimatedMinutes: 11,
        question:
          "Why does an Index Only Scan in EXPLAIN ANALYZE sometimes still show high Heap Fetches, and how do covering indexes and VACUUM interact with this?",
        hint: "Remember PostgreSQL MVCC stores transaction visibility in the heap and tracks all-visible pages in the visibility map.",
        answerSummary:
          "PostgreSQL B-tree leaf entries do not carry MVCC visibility metadata. An Index Only Scan avoids visiting the table heap only for pages marked all-visible in the visibility map; otherwise it must fetch heap tuples to verify visibility.",
        keyPoints: [
          "Use INCLUDE (col1, col2) to add non-key payload columns to the leaf pages without bloating internal search nodes.",
          "Aggressive autovacuum keeps the visibility map updated on frequently written tables, driving Heap Fetches toward zero.",
          "Verify Buffers: shared hit/read and Heap Fetches directly in EXPLAIN (ANALYZE, BUFFERS).",
          "Balance read latency gains against increased index size, write amplification, and HOT update eligibility.",
        ],
        codeSnippet: `CREATE INDEX idx_events_lookup
  ON events (account_id, occurred_at DESC)
  INCLUDE (event_type, payload_bytes);`,
        followUps: [
          "How does adding a column to an index affect HOT (Heap-Only Tuple) updates?",
          "When is a BRIN index a dramatically better fit than B-tree on append-only event tables?",
        ],
        rubricCriteria: [
          "Connects Index Only Scans to MVCC and the visibility map",
          "Explains INCLUDE covering columns vs key columns",
          "Mentions VACUUM tuning and write amplification tradeoffs",
        ],
        status: "review",
        bookmarked: true,
      },
      {
        id: "pg-q3",
        number: 3,
        category: "Index Types",
        difficulty: "Medium",
        estimatedMinutes: 8,
        question:
          "Compare B-tree, GIN, and BRIN indexes in PostgreSQL. Give one concrete production workload where each clearly wins.",
        hint: "Compare point/range lookups, multi-valued columns like JSONB/arrays, and physically correlated time-series logs.",
        answerSummary:
          "B-tree handles general-purpose equality, ranges, and sorting. GIN maps individual tokens/keys inside composite values (JSONB, arrays, full-text tsvector). BRIN stores compact min/max summaries per block range for naturally ordered append-only tables.",
        keyPoints: [
          "B-tree wins for OLTP primary lookups, foreign keys, and ordered pagination.",
          "GIN wins for JSONB containment (@>), array overlap (&&), and full-text search (@@), though updates can be slower (use fastupdate).",
          "BRIN can be 100x smaller than B-tree for multi-billion-row append-only timestamp logs correlated with disk layout.",
          "Creating indexes in production should use CONCURRENTLY to avoid blocking writes with SHARE locks.",
        ],
        codeSnippet: "",
        followUps: [
          "Why does CREATE INDEX CONCURRENTLY fail if wrapped inside a transaction block?",
          "What happens to a BRIN index if rows are updated randomly across the table?",
        ],
        rubricCriteria: [
          "Matches each index type to its exact workload",
          "Mentions write overhead / GIN pending list tradeoff",
          "Notes CREATE INDEX CONCURRENTLY operational safety",
        ],
        status: "unreviewed",
        bookmarked: false,
      },
    ],
  },
];
