// survey-frontend/src/pages/AdminUsersPage.jsx
import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client.js";
import Button from "../components/ui/Button.jsx";
import SearchInput from "../components/ui/SearchInput.jsx";

const PAGE_SIZE = 20;

export default function AdminUsersPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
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
        const data = await api.adminListUsers({
          search: debouncedSearch || undefined,
          page,
          limit: PAGE_SIZE,
        });
        const newItems = data.items || [];
        setItems((prev) => (append ? [...prev, ...newItems] : newItems));
        setPagination(data.pagination || null);
      } catch (err) {
        setError(err.message || "Не удалось загрузить пользователей");
        if (!append) setItems([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [debouncedSearch],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const hasMore = pagination && pagination.page * pagination.limit < pagination.total;

  const toggleBlock = async (user) => {
    const action = user.is_active ? "Заблокировать" : "Разблокировать";
    if (!window.confirm(`${action} пользователя ${user.nickname}?`)) return;
    setBusyId(user.user_id);
    try {
      const updated = user.is_active
        ? await api.adminBlockUser(user.user_id)
        : await api.adminUnblockUser(user.user_id);
      setItems((xs) =>
        xs.map((u) => (u.user_id === user.user_id ? { ...u, ...updated } : u)),
      );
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
          <h1 className="page-title">Пользователи</h1>
          <p className="page-sub">Управление доступом</p>
        </div>
      </div>

      <div className="toolbar">
        <SearchInput value={search} onChange={setSearch} placeholder="Поиск по нику или email" />
      </div>

      {error && <p style={{ color: "var(--c-danger, #d33)", marginBottom: 12 }}>{error}</p>}

      {loading ? (
        <div className="card stub"><p>Загрузка…</p></div>
      ) : items.length === 0 ? (
        <div className="card stub"><p>Пользователи не найдены.</p></div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {items.map((u) => (
            <div key={u.user_id} className="card" style={{ padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div>
                  <h3 style={{ margin: 0 }}>
                    {u.nickname}{" "}
                    <span className="page-sub" style={{ fontSize: 13 }}>
                      ({u.role})
                    </span>
                  </h3>
                  <p className="page-sub" style={{ margin: "4px 0 0" }}>{u.email}</p>
                  <p className="page-sub" style={{ margin: "8px 0 0", fontSize: 13 }}>
                    Статус:{" "}
                    <strong style={{ color: u.is_active ? "var(--c-primary-dark, #2e7d5b)" : "var(--c-danger, #d33)" }}>
                      {u.is_active ? "Активен" : "Заблокирован"}
                    </strong>
                    {" · "}Создано: {u.stats?.created_count ?? 0}
                    {" · "}Пройдено: {u.stats?.completed_count ?? 0}
                  </p>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                  <Button
                    variant={u.is_active ? "ghost" : undefined}
                    onClick={() => toggleBlock(u)}
                    disabled={busyId === u.user_id}
                  >
                    {u.is_active ? "Заблокировать" : "Разблокировать"}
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
