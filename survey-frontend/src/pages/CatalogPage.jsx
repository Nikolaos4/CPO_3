// survey-frontend/src/pages/CatalogPage.jsx
import { useEffect, useMemo, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import Button from "../components/ui/Button.jsx";
import Icon from "../components/ui/Icon.jsx";
import SearchInput from "../components/ui/SearchInput.jsx";
import SurveyCard from "../components/ui/SurveyCard.jsx";
import { api } from "../api/client.js";

const FILTERS = [
  { value: "popular", label: "Популярные" },
  { value: "newest", label: "Новые" },
  { value: "oldest", label: "Старые" },
  { value: "private", label: "Приватные" },
  { value: "public", label: "Публичные" },
  { value: "all", label: "Все" },
];

const PAGE_SIZE = 6;

export default function CatalogPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filter, setFilter] = useState("popular");
  const [page, setPage] = useState(1);

  // Дебаунс поиска
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1); // при смене поиска сбрасываем страницу
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  // При смене фильтра — сбрасываем страницу
  const onFilterChange = (value) => {
    setFilter(value);
    setPage(1);
  };

  // Кэшируемый запрос
  const { data, isLoading, isError, error, isFetching } = useQuery({
    queryKey: ["surveys", filter, debouncedSearch, page],
    queryFn: () =>
      api.listSurveys({
        filter,
        search: debouncedSearch || undefined,
        page,
        limit: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const items = data?.items || [];
  const pagination = data?.pagination;
  const hasMore = useMemo(
    () => pagination && pagination.page * pagination.limit < pagination.total,
    [pagination],
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Каталог опросов</h1>
          <p className="page-sub">Самые популярные активные опросы</p>
        </div>
        <Button to="/create">
          <Icon name="plus" size={18} strokeWidth={2.4} />
          Создать опрос
        </Button>
      </div>

      <div className="toolbar">
        <SearchInput value={search} onChange={setSearch} />
        <div className="chips" role="group" aria-label="Фильтры">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              className={`chip${filter === f.value ? " chip--active" : ""}`}
              aria-pressed={filter === f.value}
              onClick={() => onFilterChange(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {isError && (
        <p style={{ color: "var(--c-danger, #d33)", marginBottom: 12 }}>
          {error?.message || "Не удалось загрузить опросы"}
        </p>
      )}

      {isLoading ? (
        <p className="empty">Загрузка…</p>
      ) : items.length === 0 ? (
        <p className="empty">Ничего не найдено</p>
      ) : (
        <>
          <div className="grid" style={{ opacity: isFetching ? 0.6 : 1, transition: "opacity 0.2s" }}>
            {items.map((s) => (
              <SurveyCard key={s.survey_id} survey={s} />
            ))}
          </div>

          <div className="more">
            {hasMore ? (
              <Button variant="secondary" onClick={() => setPage((p) => p + 1)} disabled={isFetching}>
                {isFetching ? "Загрузка…" : "Показать ещё"}
              </Button>
            ) : filter !== "all" && !debouncedSearch && page === 1 ? (
              <Button variant="secondary" onClick={() => onFilterChange("all")}>
                Показать все опросы
              </Button>
            ) : null}
          </div>
        </>
      )}
    </>
  );
}
