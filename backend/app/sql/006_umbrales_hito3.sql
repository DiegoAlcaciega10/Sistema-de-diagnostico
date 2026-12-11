-- Umbrales del modelo diagnóstico del Hito 3 (motor qmood-java-1.2).
--
-- 1. Cada pilar usa su propio umbral (sección 4.3), en escala 0-10:
--    Abstracción 6.5 / 5.0, Encapsulamiento 7.0 / 5.5, Herencia 6.0 / 4.5, Polimorfismo 5.8 / 4.3
--    (desde Satisfactorio / desde En desarrollo; por debajo, Deficiente).
-- 2. Nivel «Sin evidencia» (sección 4.4): Herencia con MFA = 0 y NOH = 0, o Polimorfismo con NOP = 0
--    y sin instanceof. Aporta 0 al promedio, pero no se presenta como error del estudiante.
-- 3. Nivel global: promedio de los 4 pilares; Satisfactorio desde 7.5 y En desarrollo desde 5.5.
--    Se guarda en analisis (puntaje_global, nivel_global) y en el reporte (overall_score, overall_level).
--
-- Los puntajes guardados no cambian: solo se recalculan los niveles de los análisis anteriores.
-- El pensamiento computacional mantiene sus umbrales (7 y 4) porque el Hito 3 no los define.

ALTER TABLE resultado_pilar DROP CONSTRAINT resultado_pilar_nivel_check;

ALTER TABLE resultado_pilar ADD CONSTRAINT resultado_pilar_nivel_check
    CHECK (nivel IN ('Deficiente', 'En desarrollo', 'Satisfactorio', 'Sin evidencia'));

ALTER TABLE analisis ADD COLUMN puntaje_global numeric(4,2) CHECK (puntaje_global IS NULL OR puntaje_global BETWEEN 0 AND 10);

ALTER TABLE analisis ADD COLUMN nivel_global varchar(20)
    CHECK (nivel_global IS NULL OR nivel_global IN ('Deficiente', 'En desarrollo', 'Satisfactorio'));

COMMENT ON COLUMN analisis.puntaje_global IS 'Promedio de los 4 pilares (0-10), modelo del Hito 3.';

UPDATE resultado_pilar rp
SET nivel = CASE
        WHEN rp.pilar = 'inheritance'
             AND coalesce((a.reporte -> 'l3' ->> 'mfa')::numeric, 0) = 0
             AND coalesce((a.reporte -> 'l3' ->> 'noh')::numeric, 0) = 0 THEN 'Sin evidencia'
        WHEN rp.pilar = 'polymorphism'
             AND coalesce((a.reporte -> 'l3' ->> 'nop')::numeric, 0) = 0
             AND NOT EXISTS (SELECT 1 FROM alerta al WHERE al.analisis_id = a.id AND al.codigo = 'instanceof-dispatch')
             THEN 'Sin evidencia'
        WHEN rp.puntaje >= u.satisfactorio THEN 'Satisfactorio'
        WHEN rp.puntaje >= u.desarrollo THEN 'En desarrollo'
        ELSE 'Deficiente'
    END
FROM analisis a,
     (VALUES ('abstraction', 6.5, 5.0), ('encapsulation', 7.0, 5.5), ('inheritance', 6.0, 4.5), ('polymorphism', 5.8, 4.3))
         AS u (pilar, satisfactorio, desarrollo)
WHERE a.id = rp.analisis_id AND u.pilar = rp.pilar;

UPDATE analisis a
SET puntaje_global = g.puntaje,
    nivel_global = CASE WHEN g.puntaje >= 7.5 THEN 'Satisfactorio' WHEN g.puntaje >= 5.5 THEN 'En desarrollo' ELSE 'Deficiente' END
FROM (SELECT analisis_id, round(avg(puntaje), 2) AS puntaje FROM resultado_pilar GROUP BY analisis_id) AS g
WHERE g.analisis_id = a.id;

-- El reporte guardado refleja los mismos niveles, el umbral de cada pilar y el nivel global.
UPDATE analisis a
SET reporte = jsonb_set(a.reporte, '{pillars}', (
    SELECT coalesce(jsonb_agg(
               p.elem
               || jsonb_build_object('level', coalesce(rp.nivel, p.elem ->> 'level'))
               || CASE WHEN u.satisfactorio IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('threshold', u.satisfactorio) END
           ORDER BY p.orden), '[]'::jsonb)
    FROM jsonb_array_elements(a.reporte -> 'pillars') WITH ORDINALITY AS p (elem, orden)
    LEFT JOIN resultado_pilar rp ON rp.analisis_id = a.id AND rp.pilar = p.elem ->> 'id'
    LEFT JOIN (VALUES ('abstraction', 6.5), ('encapsulation', 7.0), ('inheritance', 6.0), ('polymorphism', 5.8))
        AS u (pilar, satisfactorio) ON u.pilar = p.elem ->> 'id'
))
WHERE jsonb_typeof(a.reporte -> 'pillars') = 'array';

UPDATE analisis
SET reporte = reporte || jsonb_build_object('overall_score', puntaje_global, 'overall_level', nivel_global)
WHERE puntaje_global IS NOT NULL;
