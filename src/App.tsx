import { useCallback, useEffect, useMemo, useState } from "react";
import { v4 as uuid } from "uuid";
import {
  KIND_LABELS,
  STATUS_LABELS,
  WEIGHT_LABELS,
  type Status,
  type Threshold,
  type ThresholdKind,
  type Weight,
} from "./lib/types";
import { exportJson, importJson, loadThresholds, saveThresholds } from "./lib/store";
import "./index.css";

const KINDS = Object.keys(KIND_LABELS) as ThresholdKind[];
const STATUSES = Object.keys(STATUS_LABELS) as Status[];
const WEIGHTS = [1, 2, 3, 4, 5] as Weight[];

type Filter = "all" | ThresholdKind | Status;

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function App() {
  const [items, setItems] = useState<Threshold[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<Threshold | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<ThresholdKind>("other");
  const [weight, setWeight] = useState<Weight>(3);
  const [status, setStatus] = useState<Status>("still-open");
  const [almostDate, setAlmostDate] = useState("");

  useEffect(() => {
    setItems(loadThresholds());
  }, []);

  const persist = useCallback((next: Threshold[]) => {
    setItems(next);
    saveThresholds(next);
  }, []);

  const resetForm = () => {
    setTitle("");
    setBody("");
    setKind("other");
    setWeight(3);
    setStatus("still-open");
    setAlmostDate("");
    setEditing(null);
    setShowForm(false);
  };

  const openCreate = () => {
    resetForm();
    setShowForm(true);
  };

  const openEdit = (t: Threshold) => {
    setEditing(t);
    setTitle(t.title);
    setBody(t.body);
    setKind(t.kind);
    setWeight(t.weight);
    setStatus(t.status);
    setAlmostDate(t.almostDate ?? "");
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const now = new Date().toISOString();
    if (editing) {
      const next = items.map((t) =>
        t.id === editing.id
          ? {
              ...t,
              title: title.trim(),
              body: body.trim(),
              kind,
              weight,
              status,
              almostDate: almostDate || undefined,
              updatedAt: now,
            }
          : t
      );
      persist(next);
    } else {
      const entry: Threshold = {
        id: uuid(),
        title: title.trim(),
        body: body.trim(),
        kind,
        weight,
        status,
        almostDate: almostDate || undefined,
        createdAt: now,
        updatedAt: now,
      };
      persist([entry, ...items]);
    }
    resetForm();
  };

  const remove = (id: string) => {
    if (!confirm("Remove this threshold?")) return;
    persist(items.filter((t) => t.id !== id));
  };

  const filtered = useMemo(() => {
    if (filter === "all") return items;
    if (KINDS.includes(filter as ThresholdKind)) {
      return items.filter((t) => t.kind === filter);
    }
    return items.filter((t) => t.status === filter);
  }, [items, filter]);

  const stats = useMemo(() => {
    const open = items.filter((t) => t.status === "still-open").length;
    const heavy = items.filter((t) => t.weight >= 4).length;
    return { total: items.length, open, heavy };
  }, [items]);

  const handleExport = () => {
    const blob = new Blob([exportJson(items)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `threshold-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const imported = importJson(text);
        if (!confirm(`Import ${imported.length} entries? This replaces current data.`)) return;
        persist(imported);
      } catch {
        alert("Could not read that file.");
      }
    };
    input.click();
  };

  return (
    <div className="app">
      <header className="hero">
        <h1>Threshold</h1>
        <p className="tagline">
          A quiet ledger of the doors you almost walked through.
        </p>
        <p className="meta">local-first · nothing leaves this browser</p>
      </header>

      <div className="stats">
        <div className="stat">
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Recorded</div>
        </div>
        <div className="stat">
          <div className="stat-value">{stats.open}</div>
          <div className="stat-label">Still open</div>
        </div>
        <div className="stat">
          <div className="stat-value">{stats.heavy}</div>
          <div className="stat-label">Heavy</div>
        </div>
      </div>

      <div className="panel">
        <div className="actions" style={{ marginTop: 0, marginBottom: "1rem" }}>
          <button className="btn btn-primary" onClick={openCreate}>
            Record a threshold
          </button>
          <button className="btn btn-ghost" onClick={handleExport} disabled={!items.length}>
            Export
          </button>
          <button className="btn btn-ghost" onClick={handleImport}>
            Import
          </button>
        </div>

        <div className="filters">
          <button
            className={`chip ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            All
          </button>
          {KINDS.map((k) => (
            <button
              key={k}
              className={`chip ${filter === k ? "active" : ""}`}
              onClick={() => setFilter(k)}
            >
              {KIND_LABELS[k]}
            </button>
          ))}
          {STATUSES.map((s) => (
            <button
              key={s}
              className={`chip ${filter === s ? "active" : ""}`}
              onClick={() => setFilter(s)}
            >
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="empty">
            <p>No thresholds here yet.</p>
            <p>The almosts are the shape of a life too.</p>
          </div>
        ) : (
          <div className="list">
            {filtered.map((t) => (
              <article key={t.id} className="card">
                <div className="card-header">
                  <h3 className="card-title">{t.title}</h3>
                  <span className="card-date">{formatDate(t.createdAt)}</span>
                </div>
                {t.body && <p className="card-body">{t.body}</p>}
                <div className="card-meta">
                  <span className="badge badge-kind">{KIND_LABELS[t.kind]}</span>
                  <span
                    className={`badge badge-weight ${t.weight >= 4 ? "heavy" : ""}`}
                  >
                    {WEIGHT_LABELS[t.weight]}
                  </span>
                  <span className="badge badge-status">{STATUS_LABELS[t.status]}</span>
                  {t.almostDate && (
                    <span className="badge badge-status">
                      ~{formatDate(t.almostDate)}
                    </span>
                  )}
                  <span style={{ flex: 1 }} />
                  <button className="btn btn-ghost" style={{ padding: "0.25rem 0.6rem" }} onClick={() => openEdit(t)}>
                    Edit
                  </button>
                  <button className="btn btn-danger" style={{ padding: "0.25rem 0.6rem" }} onClick={() => remove(t.id)}>
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <footer className="note">
        Data stays in this browser only.
        <br />
        Export a JSON backup if you care about permanence.
      </footer>

      {showForm && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && resetForm()}>
          <div className="modal">
            <h3>{editing ? "Revise threshold" : "New threshold"}</h3>
            <form className="form-grid" onSubmit={handleSubmit}>
              <label>
                <span>What almost happened</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="The job in Lisbon, the message at 2am…"
                  autoFocus
                  required
                />
              </label>
              <label>
                <span>What it felt like / why it mattered</span>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Optional. The texture of the almost."
                />
              </label>
              <div className="row">
                <label>
                  <span>Kind</span>
                  <select value={kind} onChange={(e) => setKind(e.target.value as ThresholdKind)}>
                    {KINDS.map((k) => (
                      <option key={k} value={k}>
                        {KIND_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Weight</span>
                  <select
                    value={weight}
                    onChange={(e) => setWeight(Number(e.target.value) as Weight)}
                  >
                    {WEIGHTS.map((w) => (
                      <option key={w} value={w}>
                        {w} — {WEIGHT_LABELS[w]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="row">
                <label>
                  <span>Status</span>
                  <select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>When (approx)</span>
                  <input
                    type="date"
                    value={almostDate}
                    onChange={(e) => setAlmostDate(e.target.value)}
                  />
                </label>
              </div>
              <div className="actions">
                <button type="submit" className="btn btn-primary">
                  {editing ? "Save" : "Seal it"}
                </button>
                <button type="button" className="btn btn-ghost" onClick={resetForm}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
