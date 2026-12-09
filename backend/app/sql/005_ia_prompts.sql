-- Sugerencias generadas con IA (Google Gemini) y prompts administrables.
--
-- 1. prompt_ia: instrucciones que el administrador edita para cada prompt. Cada guardado crea una
--    versión nueva y solo una versión por prompt está activa. El formato JSON de la respuesta no se
--    guarda aquí: lo agrega el backend, para que un cambio de redacción no rompa la lectura.
-- 2. retroalimentacion_ia: una fila por análisis que consultó a Gemini (ok o no disponible), con el
--    texto exacto enviado en cada prompt, la respuesta recibida, el modelo y la duración.
-- 3. sugerencia_ia: las sugerencias por pilar devueltas por la IA.
-- 4. dimension_pc guarda dos resultados de pensamiento computacional: el del motor (origen 'motor',
--    con puntaje) y el de la IA (origen 'ia', solo nivel, evidencia y recomendación).
--
-- Al final se copian las sugerencias de IA que ya estaban guardadas dentro de analisis.reporte y se
-- recupera el resultado del motor en los análisis donde la IA lo había reemplazado.
-- Regla del separador de migraciones: ninguna línea interna de una sentencia termina en punto y coma.

CREATE TABLE prompt_ia (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    clave          varchar(40)  NOT NULL CHECK (clave IN ('pilares_poo', 'pensamiento_computacional')),
    version        integer      NOT NULL CHECK (version > 0),
    instrucciones  text         NOT NULL CHECK (char_length(btrim(instrucciones)) BETWEEN 20 AND 8000),
    nota           varchar(300),
    activo         boolean      NOT NULL DEFAULT false,
    creado_por     bigint       REFERENCES usuario (id) ON DELETE SET NULL,
    creado_en      timestamptz  NOT NULL DEFAULT now(),
    UNIQUE (clave, version)
);

CREATE UNIQUE INDEX prompt_ia_un_activo_idx ON prompt_ia (clave) WHERE activo;

CREATE TABLE retroalimentacion_ia (
    analisis_id           bigint PRIMARY KEY REFERENCES analisis (id) ON DELETE CASCADE,
    estado                varchar(12)  NOT NULL CHECK (estado IN ('ok', 'unavailable')),
    modelo                varchar(80),
    version_prompt        varchar(80),
    prompt_pilares_id     bigint       REFERENCES prompt_ia (id) ON DELETE SET NULL,
    prompt_pc_id          bigint       REFERENCES prompt_ia (id) ON DELETE SET NULL,
    prompt_pilares_texto  text,
    prompt_pc_texto       text,
    respuesta_pilares     jsonb,
    respuesta_pc          jsonb,
    error                 text,
    duracion_ms           double precision CHECK (duracion_ms IS NULL OR duracion_ms >= 0),
    creado_en             timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE sugerencia_ia (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    analisis_id  bigint       NOT NULL REFERENCES retroalimentacion_ia (analisis_id) ON DELETE CASCADE,
    orden        smallint     NOT NULL CHECK (orden > 0),
    codigo       varchar(60)  NOT NULL,
    pilar        varchar(60)  NOT NULL,
    titulo       varchar(200) NOT NULL,
    detalle      text         NOT NULL,
    evidencia    text         NOT NULL DEFAULT '',
    UNIQUE (analisis_id, orden)
);

ALTER TABLE dimension_pc ADD COLUMN origen varchar(5) NOT NULL DEFAULT 'motor' CHECK (origen IN ('motor', 'ia'));

ALTER TABLE dimension_pc ADD COLUMN recomendacion text NOT NULL DEFAULT '';

ALTER TABLE dimension_pc ALTER COLUMN puntaje DROP NOT NULL;

ALTER TABLE dimension_pc ADD CONSTRAINT dimension_pc_puntaje_motor CHECK (origen = 'ia' OR puntaje IS NOT NULL);

ALTER TABLE dimension_pc DROP CONSTRAINT dimension_pc_pkey;

ALTER TABLE dimension_pc ADD PRIMARY KEY (analisis_id, dimension, origen);

COMMENT ON TABLE prompt_ia IS 'Instrucciones de los prompts de Gemini editadas por el administrador; una versión activa por clave.';

COMMENT ON TABLE retroalimentacion_ia IS 'Consulta a Gemini por análisis: texto exacto enviado, respuesta, modelo, error y duración.';

COMMENT ON COLUMN retroalimentacion_ia.prompt_pilares_texto IS 'Texto exacto enviado a Gemini. NULL en análisis anteriores a la migración 005.';

COMMENT ON TABLE sugerencia_ia IS 'Sugerencias por pilar de la POO generadas por Gemini.';

COMMENT ON COLUMN dimension_pc.origen IS 'motor: calculado con métricas QMOOD (con puntaje). ia: estimado por Gemini (sin puntaje).';

-- Copia de los datos anteriores: análisis que ya tenían el bloque ai_feedback en su reporte.
INSERT INTO retroalimentacion_ia (analisis_id, estado, modelo, version_prompt, error, creado_en)
SELECT a.id,
       CASE WHEN a.reporte -> 'ai_feedback' ->> 'status' = 'ok' THEN 'ok' ELSE 'unavailable' END,
       left(a.reporte -> 'ai_feedback' ->> 'model', 80),
       left(a.reporte -> 'ai_feedback' ->> 'prompt_version', 80),
       a.reporte -> 'ai_feedback' ->> 'error',
       a.creado_en
FROM analisis a
WHERE jsonb_typeof(a.reporte -> 'ai_feedback') = 'object';

INSERT INTO sugerencia_ia (analisis_id, orden, codigo, pilar, titulo, detalle, evidencia)
SELECT a.id,
       s.orden,
       left(coalesce(nullif(btrim(s.item ->> 'id'), ''), 'ia-sug-' || s.orden), 60),
       left(coalesce(nullif(btrim(s.item ->> 'pillar'), ''), 'General'), 60),
       left(btrim(s.item ->> 'title'), 200),
       btrim(s.item ->> 'detail'),
       coalesce(s.item ->> 'evidence_ref', '')
FROM analisis a
CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(a.reporte -> 'ai_feedback' -> 'suggestions') = 'array'
         THEN a.reporte -> 'ai_feedback' -> 'suggestions' ELSE '[]'::jsonb END
) WITH ORDINALITY AS s (item, orden)
WHERE jsonb_typeof(a.reporte -> 'ai_feedback') = 'object'
  AND coalesce(btrim(s.item ->> 'title'), '') <> ''
  AND coalesce(btrim(s.item ->> 'detail'), '') <> '';

-- Hasta ahora, si Gemini respondía, su pensamiento computacional reemplazaba al del motor en el
-- reporte y en dimension_pc (con el puntaje del motor). Esas filas pasan a ser las de la IA.
UPDATE dimension_pc d
SET origen = 'ia',
    recomendacion = coalesce((
        SELECT e ->> 'reference'
        FROM jsonb_array_elements(a.reporte -> 'ai_feedback' -> 'ct_dimensions') AS e
        WHERE e ->> 'id' = d.dimension
        LIMIT 1
    ), '')
FROM analisis a
WHERE a.id = d.analisis_id
  AND a.reporte -> 'ai_feedback' ->> 'status' = 'ok'
  AND CASE WHEN jsonb_typeof(a.reporte -> 'ai_feedback' -> 'ct_dimensions') = 'array'
           THEN jsonb_array_length(a.reporte -> 'ai_feedback' -> 'ct_dimensions') ELSE 0 END > 0;

-- Se reconstruye el resultado del motor con sus mismas fórmulas (qmood_engine._evaluate_ct):
-- puntaje = promedio de 3 métricas L3 normalizadas por 10, nivel con los umbrales 7 y 4.
INSERT INTO dimension_pc (analisis_id, dimension, puntaje, nivel, evidencia, origen, recomendacion)
SELECT m.analisis_id,
       m.dimension,
       m.puntaje,
       CASE WHEN m.puntaje >= 7 THEN 'Satisfactorio' WHEN m.puntaje >= 4 THEN 'En desarrollo' ELSE 'Deficiente' END,
       m.evidencia,
       'motor',
       m.recomendacion
FROM (
    SELECT a.id AS analisis_id,
           v.dimension,
           coalesce(d.puntaje, round(
               (coalesce((a.reporte -> 'l3_normalized' ->> v.n1)::numeric, 0)
                + coalesce((a.reporte -> 'l3_normalized' ->> v.n2)::numeric, 0)
                + coalesce((a.reporte -> 'l3_normalized' ->> v.n3)::numeric, 0)) / 3 * 10, 2)) AS puntaje,
           format(v.plantilla, a.reporte -> 'l3' ->> v.e1, a.reporte -> 'l3' ->> v.e2, a.reporte -> 'l3' ->> v.e3) AS evidencia,
           v.recomendacion
    FROM analisis a
    CROSS JOIN (VALUES
        ('decomposition', 'dsc', 'cis', 'nom', 'DSC=%s clases, CIS promedio=%s, NOM promedio=%s.', 'dsc', 'cis', 'nom',
         'Separación modular de responsabilidades en clases e interfaces.'),
        ('ct_abstraction', 'ana', 'mfa', 'dam', 'DAM=%s, MFA=%s, ANA=%s.', 'dam', 'mfa', 'ana',
         'Ocultamiento de estado interno y generalización de contratos.'),
        ('generalization', 'nop', 'mfa', 'noh', 'NOP=%s, NOH=%s, MFA=%s.', 'nop', 'noh', 'mfa',
         'Reutilización jerárquica y despacho polimórfico extensible.')
    ) AS v (dimension, n1, n2, n3, plantilla, e1, e2, e3, recomendacion)
    LEFT JOIN dimension_pc d ON d.analisis_id = a.id AND d.dimension = v.dimension AND d.origen = 'ia'
    WHERE a.reporte -> 'ai_feedback' ->> 'status' = 'ok'
      AND CASE WHEN jsonb_typeof(a.reporte -> 'ai_feedback' -> 'ct_dimensions') = 'array'
               THEN jsonb_array_length(a.reporte -> 'ai_feedback' -> 'ct_dimensions') ELSE 0 END > 0
) AS m
ON CONFLICT DO NOTHING;

-- La IA no calcula puntaje: el que tenían esas filas era el del motor.
UPDATE dimension_pc SET puntaje = NULL WHERE origen = 'ia';

UPDATE dimension_pc
SET recomendacion = CASE dimension
        WHEN 'decomposition' THEN 'Separación modular de responsabilidades en clases e interfaces.'
        WHEN 'ct_abstraction' THEN 'Ocultamiento de estado interno y generalización de contratos.'
        ELSE 'Reutilización jerárquica y despacho polimórfico extensible.'
    END
WHERE origen = 'motor' AND recomendacion = '';

-- El reporte vuelve a guardar en ct_dimensions el resultado del motor; el de la IA sigue en ai_feedback.
UPDATE analisis a
SET reporte = jsonb_set(a.reporte, '{ct_dimensions}', (
    SELECT coalesce(jsonb_agg(jsonb_build_object(
               'id', d.dimension,
               'name', CASE d.dimension
                           WHEN 'decomposition' THEN 'Descomposición'
                           WHEN 'ct_abstraction' THEN 'Abstracción PC'
                           ELSE 'Reformulación / Generalización'
                       END,
               'score', d.puntaje,
               'level', d.nivel,
               'evidence', d.evidencia,
               'reference', d.recomendacion)
           ORDER BY array_position(ARRAY['decomposition', 'ct_abstraction', 'generalization']::text[], d.dimension::text)), '[]'::jsonb)
    FROM dimension_pc d
    WHERE d.analisis_id = a.id AND d.origen = 'motor'
))
WHERE a.reporte -> 'ai_feedback' ->> 'status' = 'ok'
  AND CASE WHEN jsonb_typeof(a.reporte -> 'ai_feedback' -> 'ct_dimensions') = 'array'
           THEN jsonb_array_length(a.reporte -> 'ai_feedback' -> 'ct_dimensions') ELSE 0 END > 0;
