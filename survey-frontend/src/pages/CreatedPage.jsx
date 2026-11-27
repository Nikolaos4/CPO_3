// survey-frontend/src/pages/CreatedPage.jsx
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client.js";
import Button from "../components/ui/Button.jsx";

const statusLabel = { draft: "Черновик", active: "Активен", completed: "Завершён" };

export default function CreatedPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["mySurveys"],
    queryFn: () => api.listMySurveys(),
  });

  const items = data?.items || [];

  // Мутация публикации
  const publishMutation = useMutation({
    mutationFn: (id) => api.publishSurvey(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["mySurveys"] }),
  });

  // Мутация завершения
  const closeMutation = useMutation({
    mutationFn: (id) => api.closeSurvey(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["mySurveys"] }),
  });

  // Мутация удаления
  const deleteMutation = useMutation({
    mutationFn: (id) => api.deleteSurvey(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["mySurveys"] }),
  });

  const mutationError =
    publishMutation.error?.message ||
    closeMutation.error?.message ||
    deleteMutation.error?.message;

  const onPublish = (id) => publishMutation.mutate(id);

  const onClose = (id) => {
    if (!window.confirm("Завершить опрос? После этого его нельзя будет пройти.")) return;
    closeMutation.mutate(id);
  };

  const onDelete = (id) => {
    if (!window.confirm("Удалить опрос безвозвратно?")) return;
    deleteMutation.mutate(id);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Созданные опросы</h1>
          <p className="page-sub">Черновики, активные и завершённые опросы</p>
        </div>
        <Link to="/create">
          <Button>Создать опрос</Button>
        </Link>
      </div>

      {(isError || mutationError) && (
        <p style={{ color: "var(--c-danger, #d33)", marginBottom: 12 }}>
          {mutationError || error?.message || "Не удалось загрузить опросы"}
        </p>
      )}

      {isLoading ? (
        <div className="card stub"><p>Загрузка…</p></div>
      ) : items.length === 0 ? (
        <div className="card stub">
          <h2>Пока пусто</h2>
          <p>Создайте первый опрос — он появится здесь.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {items.map((s) => {
            const busy =
              (publishMutation.isPending && publishMutation.variables === s.survey_id) ||
              (closeMutation.isPending && closeMutation.variables === s.survey_id) ||
              (deleteMutation.isPending && deleteMutation.variables === s.survey_id);
            return (
              <div key={s.survey_id} className="card" style={{ padding: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <h3 style={{ margin: 0 }}>{s.title}</h3>
                    {s.short_description && (
                      <p className="page-sub" style={{ margin: "4px 0 0" }}>{s.short_description}</p>
                    )}
                    <p className="page-sub" style={{ margin: "8px 0 0", fontSize: 13 }}>
                      Статус: <strong>{statusLabel[s.status] || s.status}</strong>
                      {" · "}Участников: {s.participants_count ?? s._count?.participations ?? 0}
                      {s.deadline && <>{" · "}До: {new Date(s.deadline).toLocaleDateString()}</>}
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-start", flexWrap: "wrap" }}>
                    <Link to={`/surveys/${s.survey_id}`}>
                      <Button variant="ghost">Открыть</Button>
                    </Link>
                    <Link to={`/surveys/${s.survey_id}/results`}>
                      <Button variant="ghost">Результаты</Button>
                    </Link>
                    {s.status === "draft" && (
                      <Button onClick={() => onPublish(s.survey_id)} disabled={busy}>Опубликовать</Button>
                    )}
                    {s.status === "active" && (
                      <Button onClick={() => onClose(s.survey_id)} disabled={busy}>Завершить</Button>
                    )}
                    <Button variant="ghost" onClick={() => onDelete(s.survey_id)} disabled={busy}>
                      Удалить
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
