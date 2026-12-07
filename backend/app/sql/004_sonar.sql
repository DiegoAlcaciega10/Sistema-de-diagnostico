-- Resultado complementario de SonarQube Cloud por análisis QMOOD.
-- El reporte completo (incluido el bloque "sonar") sigue en analisis.reporte; estas tablas
-- permiten consultar con SQL los defectos y los issues por archivo y línea.

-- Una fila por análisis que pidió SonarQube Cloud (ok o no disponible, con el motivo).
CREATE TABLE sonar_resultado (
    analisis_id               bigint PRIMARY KEY REFERENCES analisis (id) ON DELETE CASCADE,
    estado                    varchar(12)  NOT NULL CHECK (estado IN ('ok', 'unavailable')),
    rama                      varchar(120),
    error                     text,
    complejidad               integer,
    complejidad_cognitiva     integer,
    olores_codigo             integer,
    deuda_minutos             integer,
    calificacion_deuda        varchar(5),
    duplicacion_porcentaje    double precision,
    bugs                      integer,
    vulnerabilidades          integer,
    puntos_sensibles          integer,
    lineas_codigo             integer,
    creado_en                 timestamptz  NOT NULL DEFAULT now()
);

-- Issues abiertos reportados por SonarQube Cloud, ubicados por archivo y línea.
CREATE TABLE sonar_issue (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    analisis_id  bigint       NOT NULL REFERENCES sonar_resultado (analisis_id) ON DELETE CASCADE,
    regla        varchar(120) NOT NULL,
    severidad    varchar(20),
    tipo         varchar(30),
    mensaje      text         NOT NULL,
    archivo      varchar(500) NOT NULL,
    linea        integer      CHECK (linea IS NULL OR linea > 0)
);

CREATE INDEX sonar_issue_analisis_idx ON sonar_issue (analisis_id);

COMMENT ON TABLE sonar_resultado IS 'Análisis complementario con SonarQube Cloud; estado unavailable guarda el motivo en error.';
