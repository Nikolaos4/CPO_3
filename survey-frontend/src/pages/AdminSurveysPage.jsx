// survey-frontend/src/pages/AdminSurveysPage.jsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import Button from "../components/ui/Button.jsx";
import SearchInput from "../components/ui/SearchInput.jsx";

const PAGE_SIZE = 20;
const statusLabel = { active: "Активен", completed: "Завершён" };

const FILTERS = [
  { value: "", label: "Все" },
  { value: "active", label: "Активные" },
  { value: "completed", label: "Завершённые" },
];

export default function AdminSurveysPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(
    async (page, { append = false } = {}) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError("");
      try {
        const data = await api.adminListSurveys({
          status: status || undefined,
          search: debouncedSearch || undefined,
          page,
          limit: PAGE_SIZE,
        });
        const newItems = data.items || [];
        setItems((prev) => (append ? [...prev, ...newItems] : newItems));
        setPagination(data.pagination || null);
      } catch (err) {
        setError(err.message || "Не удалось загрузить опросы");
        if (!append) setItems([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [status, debouncedSearch],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const hasMore = useMemo(
    () => pagination && pagination.page * pagination.limit < pagination.total,
    [pagination],
  );

  const onDelete = async (id) => {
    if (!window.confirm("Удалить опрос безвозвратно?")) return;
    setBusyId(id);
    try {
      await api.deleteSurvey(id);
      setItems((xs) => xs.filter((x) => x.survey_id !== id));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Все опросы</h1>
          <p className="page-sub">Модерация опубликованных опросов</p>
        </div>
      </div>

      <div className="toolbar">
        <SearchInput value={search} onChange={setSearch} placeholder="Поиск по названию" />
        <div className="chips" role="group" aria-label="Фильтры">
          {FILTERS.map((f) => (
            <button
              key={f.value || "all"}
              type="button"
              className={`chip${status === f.value ? " chip--active" : ""}`}
              aria-pressed={status === f.value}
              onClick={() => setStatus(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p style={{ color: "var(--c-danger, #d33)", marginBottom: 12 }}>{error}</p>}

      {loading ? (
        <div className="card stub"><p>Загрузка…</p></div>
      ) : items.length === 0 ? (
        <div className="card stub"><p>Опросы не найдены.</p></div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {items.map((s) => (
            <div key={s.survey_id} className="card" style={{ padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div>
                  <h3 style={{ margin: 0 }}>{s.title}</h3>
                  {s.short_description && (
                    <p className="page-sub" style={{ margin: "4px 0 0" }}>{s.short_description}</p>
                  )}
                  <p className="page-sub" style={{ margin: "8px 0 0", fontSize: 13 }}>
                    Автор: <strong>{s.creator?.nickname || "—"}</strong>
                    {" · "}Статус: <strong>{statusLabel[s.status] || s.status}</strong>
                    {" · "}Участников: {s.participants_count ?? 0}
                    {" · "}Вопросов: {s.questions_count ?? 0}
                    {s.is_private && <>{" · "}<span style={{ color: "var(--c-primary-dark, #2e7d5b)" }}>приватный</span></>}
                  </p>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "flex-start", flexWrap: "wrap" }}>
                  <Link to={`/surveys/${s.survey_id}`}>
                    <Button variant="ghost">Открыть</Button>
                  </Link>
                  <Button
                    variant="ghost"
                    onClick={() => onDelete(s.survey_id)}
                    disabled={busyId === s.survey_id}
                  >
                    Удалить
                  </Button>
                </div>
              </div>
            </div>
          ))}

          {hasMore && (
            <div style={{ textAlign: "center", marginTop: 8 }}>
              <Button
                variant="secondary"
                onClick={() => load(pagination.page + 1, { append: true })}
                disabled={loadingMore}
              >
                {loadingMore ? "Загрузка…" : "Показать ещё"}
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
