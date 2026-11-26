-- Индексы для сортировки и фильтрации списков.
CREATE INDEX "user_created_at_idx" ON "user"("created_at");
CREATE INDEX "survey_status_is_private_created_at_idx"
ON "survey"("status", "is_private", "created_at");
CREATE INDEX "participation_survey_id_completed_at_idx"
ON "participation"("survey_id", "completed_at");

-- Поиск contains/ILIKE '%строка%' не использует обычный B-tree.
-- pg_trgm + GIN ускоряют поиск по названию, nickname и email.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX "survey_title_trgm_idx"
ON "survey" USING GIN ("title" gin_trgm_ops);
CREATE INDEX "user_nickname_trgm_idx"
ON "user" USING GIN ("nickname" gin_trgm_ops);
CREATE INDEX "user_email_trgm_idx"
ON "user" USING GIN ("email" gin_trgm_ops);
