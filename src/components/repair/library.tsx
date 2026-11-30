"use client";
import { useEffect, useState } from "react";
import { BookOpen, Plus, Search, RefreshCw } from "lucide-react";
import { AppLink } from "@/components/layout/app-link";
import {
  listRepairs,
  readCapture,
  storageMessage,
} from "@/lib/repair/repository";
import { outcomeLabels, repairCode, type Passport } from "@/schemas/passport";
export function RepairLibrary() {
  const [repairs, setRepairs] = useState<Passport[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  function refresh() {
    return Promise.all([listRepairs(), readCapture()])
      .then(([items, capture]) => {
        setRepairs(items);
        setDraft(Boolean(capture.draft));
        setError("");
        setLoaded(true);
      })
      .catch((e) => setError(storageMessage(e)));
  }
  useEffect(() => {
    void refresh();
    const focus = () => {
      void refresh();
    };
    window.addEventListener("focus", focus);
    return () => window.removeEventListener("focus", focus);
  }, []);
  const matching = repairs.filter(
    (r) =>
      (filter === "all" ||
        (filter === "active"
          ? r.outcome === "active"
          : r.outcome !== "active")) &&
      `${r.details.title} ${r.details.category} ${r.details.manufacturer} ${r.details.model} ${repairCode(r.id)}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">NOTHING LEARNED HAS TO BE LOST</p>
          <h1>Repair library.</h1>
          <p className="page-intro">
            Your work, kept on this device. Pick up where you left off.
          </p>
        </div>
        <AppLink className="button" href="/repairs/new">
          <Plus size={17} /> New repair
        </AppLink>
      </div>
      {error && (
        <div role="alert" className="notice warning">
          {error}
          <button className="text-button" onClick={refresh}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}
      {draft && (
        <div className="notice">
          <BookOpen size={20} />
          <div>
            <strong>An unfinished capture is waiting.</strong>
            <p>
              <AppLink href="/repairs/new" className="text-link">
                Resume your saved draft
              </AppLink>
            </p>
          </div>
        </div>
      )}
      <div className="library-toolbar">
        <label className="search-field">
          <Search size={17} />
          <span className="sr-only">
            Search repair names, categories or identifiers
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find a device or repair ID…"
          />
        </label>
        <label>
          <span className="sr-only">Filter repair status</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All repairs</option>
            <option value="active">In progress</option>
            <option value="finished">Finished</option>
          </select>
        </label>
        <button
          className="button secondary"
          onClick={refresh}
          aria-label="Refresh repair library"
        >
          <RefreshCw size={16} />
        </button>
      </div>
      {!loaded && !error ? (
        <div className="panel" role="status">
          Opening your local library…
        </div>
      ) : matching.length ? (
        <div className="repair-list">
          {matching.map((r) => (
            <AppLink
              className="repair-row"
              key={r.id}
              href={`/repairs/workspace#${r.id}`}
            >
              <span className="repair-row-mark">
                <BookOpen size={22} />
              </span>
              <div>
                <span className="mono small muted">
                  {repairCode(r.id)} · {r.details.category.toUpperCase()}
                </span>
                <h2>{r.details.title}</h2>
                <p className="small muted">
                  {r.details.manufacturer || "Manufacturer not recorded"}
                  {r.details.model ? ` / ${r.details.model}` : ""}
                </p>
              </div>
              <div className="repair-row-status">
                <span className={`pill outcome-${r.outcome}`}>
                  {outcomeLabels[r.outcome]}
                </span>
                <time className="small muted" dateTime={r.updatedAt}>
                  Updated {new Date(r.updatedAt).toLocaleDateString()}
                </time>
              </div>
            </AppLink>
          ))}
        </div>
      ) : (
        loaded && (
          <div className="panel library-empty">
            <BookOpen size={38} />
            <h2>
              {repairs.length
                ? "No matching repairs."
                : "Every repair begins with a record."}
            </h2>
            <p>
              {repairs.length
                ? "Try another search or status filter."
                : "Start with a device, its symptoms and what you can observe. AI and an internet connection are optional."}
            </p>
            {!repairs.length && (
              <AppLink href="/repairs/new" className="button">
                Start your first repair
              </AppLink>
            )}
          </div>
        )
      )}
      <p className="archive-note">
        Stored in this browser, without an account. Export important records
        from their workspace. Clearing browser site data removes this library.
      </p>
    </>
  );
}
