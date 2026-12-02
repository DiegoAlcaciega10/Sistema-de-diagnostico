-- Grupos NRC, estudiantes, entregas Java y resultados del análisis QMOOD.
-- El reporte completo del motor se guarda en analisis.reporte (jsonb) para mostrarlo tal como se
-- calculó; los valores principales se copian a tablas propias para consultarlos con SQL (Grafana,
-- reportes por grupo). Cada sentencia termina en ";" al final de la línea.

-- Limpieza del modelo anterior (003_analisis_diagnostico, versión Python que no llegó a usarse):
-- si se aplicó en una base de desarrollo, sus tablas están vacías porque ninguna ruta las llenaba.
-- En una base nueva estas sentencias no hacen nada.
DROP TABLE IF EXISTS sugerencia_ia, pensamiento_computacional, dificultad_detectada, diagnostico_pilar, diagnostico, valor_metrica, entidad_codigo, evaluacion, archivo_fuente, entrega, estudiante, grupo CASCADE;
DELETE FROM migracion_aplicada WHERE version = '003_analisis_diagnostico';

-- Grupo de un docente, identificado por NRC y período académico.
CREATE TABLE grupo (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    docente_id  bigint       NOT NULL REFERENCES usuario (id) ON DELETE RESTRICT,
    nrc         varchar(10)  NOT NULL CHECK (nrc ~ '^[A-Za-z0-9]{1,10}$'),
    periodo     varchar(10)  NOT NULL CHECK (periodo ~ '^[0-9]{4}-[A-Z0-9]{1,4}$'),
    asignatura  varchar(150) NOT NULL CHECK (btrim(asignatura) <> ''),
    creado_en   timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT grupo_nrc_periodo_uk UNIQUE (nrc, periodo)
);

CREATE INDEX grupo_docente_idx ON grupo (docente_id);

-- Estudiante de un grupo. El nombre se guarda sin espacios sobrantes y no se repite en el grupo.
CREATE TABLE estudiante (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    grupo_id   bigint       NOT NULL REFERENCES grupo (id) ON DELETE CASCADE,
    nombre     varchar(150) NOT NULL CHECK (btrim(nombre) <> '' AND nombre = btrim(nombre)),
    correo     varchar(254) CHECK (correo IS NULL OR correo ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
    creado_en  timestamptz  NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX estudiante_nombre_uk ON estudiante (grupo_id, lower(nombre));

-- Archivo .java o proyecto .zip entregado. Cada carga es una entrega nueva: el historial se conserva.
CREATE TABLE entrega (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    estudiante_id   bigint       NOT NULL REFERENCES estudiante (id) ON DELETE CASCADE,
    nombre_archivo  varchar(255) NOT NULL CHECK (btrim(nombre_archivo) <> ''),
    tipo            varchar(4)   NOT NULL CHECK (tipo IN ('java', 'zip')),
    tamano_bytes    integer      NOT NULL CHECK (tamano_bytes > 0),
    hash_sha256     char(64)     NOT NULL CHECK (hash_sha256 ~ '^[0-9a-f]{64}$'),
    subida_por      bigint       NOT NULL REFERENCES usuario (id) ON DELETE RESTRICT,
    creada_en       timestamptz  NOT NULL DEFAULT now()
);

CREATE INDEX entrega_estudiante_idx ON entrega (estudiante_id, creada_en DESC);

-- Código fuente .java analizado (texto), para la trazabilidad de las evidencias.
CREATE TABLE archivo_fuente (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    entrega_id  bigint       NOT NULL REFERENCES entrega (id) ON DELETE CASCADE,
    ruta        varchar(500) NOT NULL CHECK (btrim(ruta) <> ''),
    contenido   text         NOT NULL,
    lineas      integer      NOT NULL CHECK (lineas >= 0),
    CONSTRAINT archivo_fuente_ruta_uk UNIQUE (entrega_id, ruta)
);

-- Resultado del motor QMOOD sobre una entrega. Solo se guardan los análisis que terminaron bien.
CREATE TABLE analisis (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    entrega_id      bigint       NOT NULL REFERENCES entrega (id) ON DELETE CASCADE,
    version_motor   varchar(20)  NOT NULL,
    total_archivos  integer      NOT NULL CHECK (total_archivos >= 0),
    total_clases    integer      NOT NULL CHECK (total_clases >= 0),
    oqi             double precision NOT NULL,
    tdpi            double precision NOT NULL,
    reporte         jsonb        NOT NULL,
    creado_en       timestamptz  NOT NULL DEFAULT now()
);

CREATE INDEX analisis_entrega_idx ON analisis (entrega_id, creado_en DESC);

-- Las 11 métricas QMOOD de nivel 3 del proyecto, en bruto y normalizadas con los valores del equipo.
CREATE TABLE metrica_l3 (
    analisis_id        bigint           NOT NULL REFERENCES analisis (id) ON DELETE CASCADE,
    codigo             varchar(4)       NOT NULL CHECK (codigo IN ('dsc', 'dam', 'dcc', 'cam', 'moa', 'mfa', 'nop', 'cis', 'nom', 'noh', 'ana')),
    valor              double precision NOT NULL,
    valor_normalizado  double precision,
    PRIMARY KEY (analisis_id, codigo)
);

-- Los 6 atributos de calidad de nivel 1 (matriz L12 de Bansiya y Davis, 2002).
CREATE TABLE atributo_l1 (
    analisis_id  bigint           NOT NULL REFERENCES analisis (id) ON DELETE CASCADE,
    atributo     varchar(20)      NOT NULL CHECK (atributo IN ('reutilizacion', 'flexibilidad', 'comprensibilidad', 'funcionalidad', 'extensibilidad', 'efectividad')),
    valor        double precision NOT NULL,
    PRIMARY KEY (analisis_id, atributo)
);

-- Métricas por clase o interfaz y banderas de los antipatrones detectados.
CREATE TABLE clase_analizada (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    analisis_id     bigint       NOT NULL REFERENCES analisis (id) ON DELETE CASCADE,
    nombre          varchar(200) NOT NULL,
    tipo            varchar(20)  NOT NULL CHECK (tipo IN ('class', 'interface', 'abstract_class')),
    ruta            varchar(500) NOT NULL,
    superclase      varchar(200),
    dam             double precision NOT NULL,
    dcc             integer      NOT NULL,
    cam             double precision NOT NULL,
    moa             integer      NOT NULL,
    mfa             double precision NOT NULL,
    nop             integer      NOT NULL,
    cis             integer      NOT NULL,
    nom             integer      NOT NULL,
    es_anemica      boolean      NOT NULL,
    usa_instanceof  boolean      NOT NULL
);

CREATE INDEX clase_analizada_analisis_idx ON clase_analizada (analisis_id);

-- Puntaje 0–10 y nivel de cada pilar de la POO.
CREATE TABLE resultado_pilar (
    analisis_id  bigint       NOT NULL REFERENCES analisis (id) ON DELETE CASCADE,
    pilar        varchar(20)  NOT NULL CHECK (pilar IN ('abstraction', 'encapsulation', 'inheritance', 'polymorphism')),
    puntaje      numeric(4,2) NOT NULL CHECK (puntaje BETWEEN 0 AND 10),
    nivel        varchar(20)  NOT NULL CHECK (nivel IN ('Deficiente', 'En desarrollo', 'Satisfactorio')),
    PRIMARY KEY (analisis_id, pilar)
);

-- Alertas pedagógicas (clases anémicas, instanceof, DCC alto, NOP = 0).
CREATE TABLE alerta (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    analisis_id  bigint       NOT NULL REFERENCES analisis (id) ON DELETE CASCADE,
    codigo       varchar(60)  NOT NULL,
    pilar        varchar(40)  NOT NULL,
    severidad    varchar(10)  NOT NULL CHECK (severidad IN ('info', 'warning', 'critical')),
    titulo       varchar(200) NOT NULL,
    detalle      text         NOT NULL,
    clases       text[]       NOT NULL DEFAULT '{}'
);

CREATE INDEX alerta_analisis_idx ON alerta (analisis_id);

-- Las 3 dimensiones de pensamiento computacional (escala 0–10).
CREATE TABLE dimension_pc (
    analisis_id  bigint       NOT NULL REFERENCES analisis (id) ON DELETE CASCADE,
    dimension    varchar(20)  NOT NULL CHECK (dimension IN ('decomposition', 'ct_abstraction', 'generalization')),
    puntaje      numeric(4,2) NOT NULL CHECK (puntaje BETWEEN 0 AND 10),
    nivel        varchar(20)  NOT NULL CHECK (nivel IN ('Deficiente', 'En desarrollo', 'Satisfactorio')),
    evidencia    text         NOT NULL,
    PRIMARY KEY (analisis_id, dimension)
);

COMMENT ON TABLE analisis IS 'Resultado del motor QMOOD; reporte guarda la salida completa del motor.';
COMMENT ON TABLE metrica_l3 IS 'Métricas QMOOD L3 (Bansiya y Davis, 2002; Sofronas et al., 2023).';
COMMENT ON COLUMN metrica_l3.valor_normalizado IS 'Normalizado con los valores de referencia del equipo (pendientes de validar con el tutor).';
