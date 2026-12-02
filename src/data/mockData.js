import {
  PILLAR_L1,
  PILLAR_METRICS,
  QMOOD_L1,
  QMOOD_L3,
  calculateQmood,
  formatMetric,
} from './qmood'

export const ROLES = {
  ADMIN: 'ADMIN',
  TEACHER: 'TEACHER',
  PUBLIC: 'PUBLIC',
}

export const LEVELS = {
  DEFICIENT: 'Deficiente',
  IN_DEVELOPMENT: 'En desarrollo',
  SATISFACTORY: 'Satisfactorio',
}

export const PILLARS = [
  {
    id: 'abstraction',
    name: 'Abstracción',
    description: 'Modelado de entidades Java mediante clases e interfaces con responsabilidad única.',
  },
  {
    id: 'encapsulation',
    name: 'Encapsulamiento',
    description: 'Protección del estado con modificadores de acceso y interfaces públicas controladas.',
  },
  {
    id: 'inheritance',
    name: 'Herencia',
    description: 'Especialización coherente mediante extends e implements, con jerarquías moderadas.',
  },
  {
    id: 'polymorphism',
    name: 'Polimorfismo',
    description: 'Sobrescritura y despacho dinámico frente a condicionales o instanceof.',
  },
]

export const PIPELINE_STEPS = [
  { id: 'ast', label: 'Parser AST Java', shortLabel: 'AST Java', detail: 'tree-sitter-java' },
  { id: 'l3', label: 'Métricas QMOOD L3', shortLabel: 'Métricas L3', detail: '11 métricas por clase' },
  { id: 'l1', label: 'Matriz L12 / OQI', shortLabel: 'Matriz L12', detail: '6 atributos + TDPI' },
  { id: 'rules-ai', label: 'Reglas + IA', shortLabel: 'Reglas + IA', detail: 'Alertas y apoyo formativo' },
  { id: 'sonar', label: 'Calidad SonarCloud', shortLabel: 'SonarCloud', detail: 'Bugs, deuda e issues por línea' },
]

export const CT_DIMENSIONS = ['Descomposición', 'Abstracción PC', 'Reformulación / Generalización']

export const CT_REFERENCES = {
  Descomposición:
    'Wing, J. M. (2006). Computational thinking. Communications of the ACM, 49(3), 33–35.',
  'Abstracción PC':
    'Wing, J. M. (2006). Computational thinking. Communications of the ACM, 49(3), 33–35.',
  'Reformulación / Generalización':
    'Sofronas, A. et al. (2023). SQMetrics: An Educational Software Quality Assessment Tool for Java.',
}

export const QMOOD_CITATION =
  'Bansiya, J., & Davis, C. (2002). A hierarchical model for object-oriented design quality assessment. IEEE Transactions on Software Engineering, 28(1), 4–17.'

export const initialUsers = [
  {
    id: 'u-1',
    name: 'Dra. Ana Salazar',
    email: 'admin@diagnostico.edu',
    password: 'admin123',
    role: ROLES.ADMIN,
    active: true,
  },
  {
    id: 'u-2',
    name: 'Prof. Luis Ramírez',
    email: 'docente@diagnostico.edu',
    password: 'docente123',
    role: ROLES.TEACHER,
    active: true,
  },
  {
    id: 'u-3',
    name: 'Prof. Marta Ruiz',
    email: 'marta@diagnostico.edu',
    password: 'docente123',
    role: ROLES.TEACHER,
    active: true,
  },
  {
    id: 'u-4',
    name: 'Prof. Diego Fuentes',
    email: 'inactivo@diagnostico.edu',
    password: 'docente123',
    role: ROLES.TEACHER,
    active: false,
  },
]

export const initialGroups = [
  {
    id: 'g-1',
    nrc: '4521',
    subject: 'Programación Orientada a Objetos con Java',
    period: '2026-A',
    teacherId: 'u-2',
  },
  {
    id: 'g-2',
    nrc: '4527',
    subject: 'Estructuras de Datos con Java',
    period: '2026-A',
    teacherId: 'u-2',
  },
  {
    id: 'g-3',
    nrc: '4533',
    subject: 'Pensamiento Computacional',
    period: '2026-A',
    teacherId: 'u-3',
  },
]

export const initialStudents = [
  { id: 's-1', name: 'Camila Ortega', email: 'camila.ortega@estudiante.edu', groupId: 'g-1' },
  { id: 's-2', name: 'Andrés Vega', email: 'andres.vega@estudiante.edu', groupId: 'g-1' },
  { id: 's-3', name: 'Lucía Fernández', email: 'lucia.fernandez@estudiante.edu', groupId: 'g-1' },
  { id: 's-4', name: 'Mateo Ríos', email: 'mateo.rios@estudiante.edu', groupId: 'g-2' },
  { id: 's-5', name: 'Valeria Soto', email: 'valeria.soto@estudiante.edu', groupId: 'g-2' },
  { id: 's-6', name: 'Emilio Paz', email: 'emilio.paz@estudiante.edu', groupId: 'g-2' },
  { id: 's-7', name: 'Renata Silva', email: 'renata.silva@estudiante.edu', groupId: 'g-3' },
  { id: 's-8', name: 'Joaquín León', email: 'joaquin.leon@estudiante.edu', groupId: 'g-3' },
]

export const pillarCriteria = [
  {
    id: 'abstraction',
    pillar: 'Abstracción',
    threshold: 0.65,
    reference: 'Bansiya & Davis (2002): CAM, MOA y ANA dentro de la matriz L12.',
    version: 'v3.0.0',
    updatedAt: '2026-06-18',
    rule: 'Clases cohesivas, agregación del dominio y nombres que representan entidades Java.',
  },
  {
    id: 'encapsulation',
    pillar: 'Encapsulamiento',
    threshold: 0.7,
    reference: 'Bansiya & Davis (2002): DAM, DCC, MFA y CIS.',
    version: 'v3.0.0',
    updatedAt: '2026-06-18',
    rule: 'Atributos private/protected, acoplamiento directo bajo e interfaces públicas reducidas.',
  },
  {
    id: 'inheritance',
    pillar: 'Herencia',
    threshold: 0.6,
    reference: 'Bansiya & Davis (2002): DSC, NOH, ANA y MFA.',
    version: 'v3.0.0',
    updatedAt: '2026-05-30',
    rule: 'Jerarquías con raíz común, profundidad moderada y métodos heredados accesibles.',
  },
  {
    id: 'polymorphism',
    pillar: 'Polimorfismo',
    threshold: 0.58,
    reference: 'Bansiya & Davis (2002) y Sofronas et al. (2023): NOP, MFA y CAM.',
    version: 'v3.0.0',
    updatedAt: '2026-05-30',
    rule: 'Métodos abstractos, de interfaz o sobrescritos; evitar instanceof como sustituto.',
  },
]

export const aiPrompts = [
  {
    id: 'p-1',
    name: 'Sugerencias pedagógicas por pilar',
    version: 'v4.0.1',
    updatedAt: '2026-08-02',
    content:
      'Eres un tutor de POO en Java. A partir de métricas QMOOD L3, atributos L1, OQI, TDPI y evidencias AST, propón tres acciones formativas opcionales, redactadas en tono propositivo y vinculadas a cada evidencia. No emitas calificaciones numéricas ni reemplaces el criterio docente.',
  },
  {
    id: 'p-2',
    name: 'Interpretación de pensamiento computacional',
    version: 'v2.0.0',
    updatedAt: '2026-07-21',
    content:
      'Analiza la entrega Java como evidencia de descomposición, abstracción PC y reformulación/generalización. Describe observaciones contrastables con el código, no conclusiones definitivas sobre la competencia del estudiante.',
  },
  {
    id: 'p-3',
    name: 'Resumen para el docente',
    version: 'v3.0.0',
    updatedAt: '2026-08-15',
    content:
      'Redacta un resumen neutro de hasta 120 palabras con fortalezas, dificultades y preguntas de seguimiento para la tutoría, usando únicamente evidencias del archivo .java o .zip analizado y sus métricas QMOOD.',
  },
]

export const initialServices = [
  { id: 'sv-1', name: 'API REST / AST Java', detail: 'Parser tree-sitter para .java y .zip', status: 'online' },
  { id: 'sv-2', name: 'PostgreSQL', detail: 'Persistencia institucional', status: 'online' },
  { id: 'sv-3', name: 'Motor QMOOD', detail: 'Métricas L3, matriz L12 e índices', status: 'online' },
  { id: 'sv-4', name: 'Servicio IA', detail: 'Sugerencias formativas', status: 'offline' },
]

const codeSamples = {
  biblioteca: `public class Biblioteca {
    private List<Libro> libros;

    public Biblioteca() {
        this.libros = new ArrayList<>();
    }

    public void agregar(Libro libro) {
        this.libros.add(libro);
    }

    public boolean prestar(Libro libro) {
        return this.libros.remove(libro);
    }
}`,
  vehiculos: `public class Auto {
    private int velocidad;

    public void acelerar(int incremento) {
        velocidad += incremento;
    }
}

public class Bicicleta {
    private int velocidad;

    public void acelerar(int incremento) {
        velocidad += incremento;
    }
}`,
  pila: `public class Pila<T> {
    private final Deque<T> elementos = new ArrayDeque<>();

    public void apilar(T item) {
        elementos.push(item);
    }

    public T desapilar() {
        return elementos.pop();
    }

    public boolean estaVacia() {
        return elementos.isEmpty();
    }
}`,
  figuras: `public interface Figura {
    double area();
}

public class Rectangulo implements Figura {
    private final double base;
    private final double altura;

    @Override
    public double area() {
        return base * altura;
    }
}`,
  usuario: `public class Usuario {
    public static String nombre;

    public Usuario(String nombre) {
        Usuario.nombre = nombre;
    }

    public void saludar() {
        System.out.println("Hola " + Usuario.nombre);
    }
}`,
  pedidos: `public class Pedido {
    private List<Item> items;

    public void setItems(List<Item> items) {
        this.items = items;
    }

    public List<Item> getItems() {
        return this.items;
    }

    public double total() {
        double resultado = 0;
        for (Item item : items) {
            resultado += item.getPrecio();
        }
        return resultado;
    }
}`,
  calculadora: `public class Calculadora {
    public double calcular(String operacion, double a, double b) {
        if (operacion.equals("suma")) {
            return a + b;
        }
        if (operacion.equals("resta")) {
            return a - b;
        }
        if (operacion.equals("multiplica")) {
            return a * b;
        }
        return 0;
    }
}`,
  tareas: `public class Tarea {
    private final String titulo;
    private int prioridad;

    public int getPrioridad() {
        return prioridad;
    }

    public void setPrioridad(int prioridad) {
        this.prioridad = prioridad;
    }

    @Override
    public String toString() {
        return titulo + " (" + prioridad + ")";
    }
}`,
}

const alertCatalog = {
  anemic: {
    id: 'anemic',
    severity: 'warning',
    title: 'Clase anémica detectada',
    detail: 'Todos los métodos son getters/setters triviales: el estado se expone sin comportamiento asociado.',
  },
  instanceof: {
    id: 'instanceof',
    severity: 'warning',
    title: 'Polimorfismo reemplazado por instanceof',
    detail: 'Aparece una rama instanceof en lugar de despacho dinámico mediante interfaz o sobrescritura.',
  },
  staticState: {
    id: 'static-state',
    severity: 'error',
    title: 'Estado estático compartido',
    detail: 'Un campo static se muta desde el constructor: todas las instancias comparten el mismo valor.',
  },
  duplication: {
    id: 'duplication',
    severity: 'warning',
    title: 'Comportamiento duplicado',
    detail: 'Dos clases concretas repiten la misma firma y lógica sin una superclase o interfaz común.',
  },
  coupling: {
    id: 'coupling',
    severity: 'info',
    title: 'Acoplamiento directo elevado',
    detail: 'DCC supera el rango de referencia: conviene revisar las dependencias entre clases del proyecto.',
  },
}

const l3 = (values) =>
  Object.fromEntries(QMOOD_L3.map((metric) => [metric.id, values[metric.id] ?? 0]))

const seeds = [
  {
    studentId: 's-1',
    fileName: 'GestionBiblioteca.java',
    analyzedAt: '2026-09-14',
    scores: { abstraction: 0.71, encapsulation: 0.44, inheritance: 0.32, polymorphism: 0.28 },
    l3: l3({ dsc: 6, dam: 0.67, dcc: 2, cam: 0.42, moa: 1, mfa: 0, nop: 0, cis: 3, nom: 4, noh: 0, ana: 0 }),
    alerts: [],
    evidence: {
      code: codeSamples.biblioteca,
      astNodes: ['class_declaration: Biblioteca', 'field_declaration: libros', 'method_declaration: agregar', 'type: List<Libro>'],
    },
    ct: [
      { name: 'Descomposición', level: 'Satisfactorio', evidence: 'Separa el dominio en una clase con responsabilidades de inventario.' },
      { name: 'Abstracción PC', level: 'Satisfactorio', evidence: 'Modela Biblioteca como una clase con datos y operaciones.' },
      { name: 'Reformulación / Generalización', level: 'En desarrollo', evidence: 'No generaliza una interfaz para distintos tipos de colección.' },
    ],
  },
  {
    studentId: 's-2',
    fileName: 'Vehiculos.zip',
    analyzedAt: '2026-09-15',
    scores: { abstraction: 0.72, encapsulation: 0.81, inheritance: 0.75, polymorphism: 0.68 },
    l3: l3({ dsc: 3, dam: 1, dcc: 0.67, cam: 0.56, moa: 0.33, mfa: 0.25, nop: 0.67, cis: 1.67, nom: 1.67, noh: 1, ana: 0.33 }),
    alerts: [],
    classes: [
      {
        name: 'Vehiculo',
        kind: 'abstract class',
        superclass: null,
        superInterfaces: [],
        dam: 1,
        dcc: 0,
        cam: 1,
        moa: 0,
        mfa: 0,
        nop: 1,
        cis: 2,
        nom: 2,
        isAnemic: false,
        usesInstanceof: false,
      },
      {
        name: 'Auto',
        kind: 'class',
        superclass: 'Vehiculo',
        superInterfaces: [],
        dam: 1,
        dcc: 2,
        cam: 0.33,
        moa: 1,
        mfa: 0.75,
        nop: 1,
        cis: 1,
        nom: 1,
        isAnemic: false,
        usesInstanceof: false,
      },
      {
        name: 'Motor',
        kind: 'class',
        superclass: null,
        superInterfaces: [],
        dam: 1,
        dcc: 0,
        cam: 0.35,
        moa: 0,
        mfa: 0,
        nop: 0,
        cis: 2,
        nom: 2,
        isAnemic: false,
        usesInstanceof: false,
      },
    ],
    evidence: {
      code: codeSamples.vehiculos,
      astNodes: ['class_declaration: Vehiculo', 'class_declaration: Auto', 'class_declaration: Motor', 'superclass: Vehiculo'],
    },
    ct: [
      { name: 'Descomposición', level: 'Satisfactorio', evidence: 'Separa Vehiculo, Auto y Motor con responsabilidades claras.' },
      { name: 'Abstracción PC', level: 'Satisfactorio', evidence: 'Define Vehiculo como clase base y delega tracción en Motor.' },
      { name: 'Reformulación / Generalización', level: 'En desarrollo', evidence: 'Puede generalizar Motor mediante una interfaz para distintos propulsores.' },
    ],
  },
  {
    studentId: 's-3',
    fileName: 'PilaGenerica.java',
    analyzedAt: '2026-09-16',
    scores: { abstraction: 0.84, encapsulation: 0.88, inheritance: 0.79, polymorphism: 0.81 },
    l3: l3({ dsc: 5, dam: 1, dcc: 1, cam: 0.55, moa: 1, mfa: 0.33, nop: 1, cis: 3, nom: 4, noh: 1, ana: 1 }),
    alerts: [],
    evidence: {
      code: codeSamples.pila,
      astNodes: ['class_declaration: Pila<T>', 'field_declaration: elementos', 'method_declaration: apilar', 'generic_type: Deque<T>'],
    },
    ct: [
      { name: 'Descomposición', level: 'Satisfactorio', evidence: 'Define operaciones atómicas para la estructura LIFO.' },
      { name: 'Abstracción PC', level: 'Satisfactorio', evidence: 'Oculta la representación interna mediante un campo final.' },
      { name: 'Reformulación / Generalización', level: 'Satisfactorio', evidence: 'Emplea un parámetro de tipo T para reutilizar la estructura.' },
    ],
  },
  {
    studentId: 's-4',
    fileName: 'Figuras.java',
    analyzedAt: '2026-09-17',
    scores: { abstraction: 0.77, encapsulation: 0.58, inheritance: 0.82, polymorphism: 0.45 },
    l3: l3({ dsc: 2, dam: 1, dcc: 2, cam: 0.5, moa: 0, mfa: 0.5, nop: 2, cis: 2, nom: 2, noh: 1, ana: 1 }),
    alerts: [],
    evidence: {
      code: codeSamples.figuras,
      astNodes: ['interface_declaration: Figura', 'class_declaration: Rectangulo', 'marker_annotation: Override', 'super_interfaces: Figura'],
    },
    ct: [
      { name: 'Descomposición', level: 'Satisfactorio', evidence: 'Identifica una interfaz común para el cálculo de área.' },
      { name: 'Abstracción PC', level: 'Satisfactorio', evidence: 'Introduce un contrato abstracto con un único método.' },
      { name: 'Reformulación / Generalización', level: 'En desarrollo', evidence: 'La interfaz aún no se aprovecha en una colección polimórfica.' },
    ],
  },
  {
    studentId: 's-5',
    fileName: 'RegistroUsuario.java',
    analyzedAt: '2026-09-18',
    scores: { abstraction: 0.41, encapsulation: 0.35, inheritance: 0.28, polymorphism: 0.22 },
    l3: l3({ dsc: 1, dam: 0, dcc: 1, cam: 0.2, moa: 0, mfa: 0, nop: 0, cis: 2, nom: 2, noh: 0, ana: 0 }),
    alerts: [alertCatalog.staticState],
    evidence: {
      code: codeSamples.usuario,
      astNodes: ['class_declaration: Usuario', 'field_declaration: static nombre', 'method_invocation: println', 'ClassAttributeMutation'],
    },
    ct: [
      { name: 'Descomposición', level: 'Deficiente', evidence: 'Concentra el estado en un campo de clase compartido.' },
      { name: 'Abstracción PC', level: 'En desarrollo', evidence: 'La clase existe, pero su modelo de estado es incorrecto.' },
      { name: 'Reformulación / Generalización', level: 'Deficiente', evidence: 'No distingue entre instancias del concepto Usuario.' },
    ],
  },
  {
    studentId: 's-6',
    fileName: 'Pedidos.java',
    analyzedAt: '2026-09-19',
    scores: { abstraction: 0.63, encapsulation: 0.51, inheritance: 0.36, polymorphism: 0.4 },
    l3: l3({ dsc: 4, dam: 0.75, dcc: 3, cam: 0.33, moa: 1, mfa: 0, nop: 0, cis: 3, nom: 4, noh: 0, ana: 0 }),
    alerts: [alertCatalog.anemic],
    evidence: {
      code: codeSamples.pedidos,
      astNodes: ['class_declaration: Pedido', 'method_declaration: getItems', 'method_declaration: setItems', 'enhanced_for_statement'],
    },
    ct: [
      { name: 'Descomposición', level: 'En desarrollo', evidence: 'Separa el cálculo del total en un método propio.' },
      { name: 'Abstracción PC', level: 'Satisfactorio', evidence: 'Modela Pedido como agregado de ítems.' },
      { name: 'Reformulación / Generalización', level: 'En desarrollo', evidence: 'Expone la lista completa; no generaliza operaciones sobre ítems.' },
    ],
  },
  {
    studentId: 's-7',
    fileName: 'Calculadora.java',
    analyzedAt: '2026-09-20',
    scores: { abstraction: 0.38, encapsulation: 0.3, inheritance: 0.25, polymorphism: 0.47 },
    l3: l3({ dsc: 1, dam: 0.5, dcc: 1, cam: 0, moa: 0, mfa: 0, nop: 0, cis: 1, nom: 1, noh: 0, ana: 0 }),
    alerts: [alertCatalog.instanceof],
    evidence: {
      code: codeSamples.calculadora,
      astNodes: ['class_declaration: Calculadora', 'method_declaration: calcular', 'if_statement (x3)', 'NoInterfaceDeclaration'],
    },
    ct: [
      { name: 'Descomposición', level: 'Deficiente', evidence: 'Una única función concentra todas las operaciones.' },
      { name: 'Abstracción PC', level: 'Deficiente', evidence: 'Ausencia de interfaces o clases que modelen la operación.' },
      { name: 'Reformulación / Generalización', level: 'En desarrollo', evidence: 'La cadena condicional crece con cada operación nueva.' },
    ],
  },
  {
    studentId: 's-8',
    fileName: 'GestionTareas.java',
    analyzedAt: '2026-09-21',
    scores: { abstraction: 0.86, encapsulation: 0.91, inheritance: 0.74, polymorphism: 0.77 },
    l3: l3({ dsc: 4, dam: 1, dcc: 1, cam: 0.4, moa: 0, mfa: 0.25, nop: 1, cis: 3, nom: 3, noh: 1, ana: 1 }),
    alerts: [alertCatalog.anemic],
    evidence: {
      code: codeSamples.tareas,
      astNodes: ['class_declaration: Tarea', 'field_declaration: prioridad', 'method_declaration: getPrioridad', 'marker_annotation: Override'],
    },
    ct: [
      { name: 'Descomposición', level: 'Satisfactorio', evidence: 'Aísla estado, acceso y representación de la tarea.' },
      { name: 'Abstracción PC', level: 'Satisfactorio', evidence: 'Protege el campo sensible con modificador private.' },
      { name: 'Reformulación / Generalización', level: 'Satisfactorio', evidence: 'Sobrescribe toString para generalizar la representación.' },
    ],
  },
]

const overallLevel = (scores) => {
  const values = Object.values(scores)
  const average = values.reduce((sum, value) => sum + value, 0) / values.length
  if (average < 0.55) return LEVELS.DEFICIENT
  if (average < 0.75) return LEVELS.IN_DEVELOPMENT
  return LEVELS.SATISFACTORY
}

const levelFor = (score, threshold) => {
  if (score < threshold - 0.15) return LEVELS.DEFICIENT
  if (score < threshold) return LEVELS.IN_DEVELOPMENT
  return LEVELS.SATISFACTORY
}

const pillarEvidencePatterns = {
  abstraction: /class\s+\w+|interface\s+\w+|NoClassDeclaration|field_declaration/,
  encapsulation: /private|protected|public\s+static|Usuario\.|static/,
  inheritance: /extends|implements|interface\s+|@Override|abstract/,
  polymorphism: /@Override|instanceof|interface\s+|public\s+[\w<>,\s]+\s+\w+\(/,
}

const pillarAstTokens = {
  abstraction: ['class_declaration', 'interface_declaration', 'field_declaration'],
  encapsulation: ['field_declaration', 'static', 'private', 'ClassAttributeMutation'],
  inheritance: ['extends', 'implements', 'interface_declaration', 'Override'],
  polymorphism: ['Override', 'instanceof', 'method_declaration', 'interface_declaration'],
}

const buildEvidenceFor = (pillarId, evidence) => {
  const tokens = pillarAstTokens[pillarId] ?? []
  const filtered = evidence.astNodes.filter((node) => tokens.some((token) => node.includes(token)))
  const pattern = pillarEvidencePatterns[pillarId]
  const highlightLines = evidence.code
    .split('\n')
    .reduce((lines, line, index) => (pattern?.test(line) ? [...lines, index + 1] : lines), [])

  return {
    code: evidence.code,
    astNodes: filtered.length > 0 ? filtered : evidence.astNodes,
    highlightLines: highlightLines.length > 0 ? highlightLines : [1],
  }
}

const buildPillars = (seed, indices) =>
  PILLARS.map((pillar) => {
    const criterion = pillarCriteria.find((item) => item.id === pillar.id)
    const score = seed.scores[pillar.id]
    return {
      id: pillar.id,
      name: pillar.name,
      description: pillar.description,
      score,
      level: levelFor(score, criterion.threshold),
      threshold: criterion.threshold,
      metrics: PILLAR_METRICS[pillar.id].map((id) => {
        const metric = QMOOD_L3.find((item) => item.id === id)
        const value = seed.l3[id]
        return {
          id,
          label: metric.label,
          name: metric.name,
          value: formatMetric(id, value),
          raw: value,
          normalized: Math.round(indices.l2[id] * 100),
          positive: metric.positive,
        }
      }),
      attributes: PILLAR_L1[pillar.id].map((id) => ({
        id,
        label: QMOOD_L1.find((item) => item.id === id)?.label ?? id,
        value: indices.l1[id],
      })),
      evidence: buildEvidenceFor(pillar.id, seed.evidence),
    }
  })

const buildSuggestions = (seed) => {
  const ranked = PILLARS.map((pillar) => ({ id: pillar.name, score: seed.scores[pillar.id] })).sort(
    (a, b) => a.score - b.score,
  )
  return {
    promptVersion: aiPrompts[0].version,
    items: [
      {
        id: `${seed.studentId}-a1`,
        pillar: ranked[0].id,
        title: 'Explorar la responsabilidad principal',
        detail:
          'Se sugiere conversar con el estudiante sobre qué responsabilidad cumple cada clase Java antes de agregar nuevos métodos.',
        evidenceRef: seed.evidence.astNodes[0],
      },
      {
        id: `${seed.studentId}-a2`,
        pillar: ranked[1].id,
        title: 'Revisar una alternativa de acceso controlado',
        detail:
          'Como alternativa opcional, puede revisarse el valor de DAM/DCC y conversar sobre una versión con menor acoplamiento.',
        evidenceRef: seed.evidence.astNodes[1] ?? seed.evidence.astNodes[0],
      },
      {
        id: `${seed.studentId}-a3`,
        pillar: ranked[2].id,
        title: 'Proponer una pregunta de seguimiento',
        detail:
          'Se podría preguntar «¿qué ocurriría si apareciera un nuevo tipo?» para aproximar el concepto de extensibilidad medido por NOP y MFA.',
        evidenceRef: seed.fileName,
      },
    ],
  }
}

const withReferences = (dimensions) =>
  dimensions.map((dimension) => ({
    ...dimension,
    reference: CT_REFERENCES[dimension.name] ?? CT_REFERENCES.Descomposición,
  }))

const synthesizeClasses = (seed) => {
  if (Array.isArray(seed.classes) && seed.classes.length > 0) return seed.classes
  const baseName = seed.fileName.replace(/\.(java|zip)$/i, '') || 'Principal'
  const hasAnemic = seed.alerts.some((a) => a.id === 'anemic')
  const hasInstanceof = seed.alerts.some((a) => a.id === 'instanceof')
  const count = Math.max(1, Math.min(3, Math.round(seed.l3.dsc || 1)))
  return Array.from({ length: count }, (_, idx) => ({
    name: idx === 0 ? baseName : `${baseName}Helper${idx}`,
    kind: idx === 0 && seed.l3.noh > 0 ? 'abstract class' : 'class',
    superclass: idx > 0 && seed.l3.ana > 0 ? baseName : null,
    superInterfaces: [],
    dam: seed.l3.dam,
    dcc: Math.round(seed.l3.dcc),
    cam: seed.l3.cam,
    moa: idx === 0 ? Math.round(seed.l3.moa) : 0,
    mfa: idx > 0 ? seed.l3.mfa : 0,
    nop: Math.round(seed.l3.nop),
    cis: Math.round(seed.l3.cis),
    nom: Math.max(1, Math.round(seed.l3.nom)),
    isAnemic: idx === 0 && hasAnemic,
    usesInstanceof: idx === 0 && hasInstanceof,
  }))
}

const buildDiagnosis = (seed) => {
  const indices = calculateQmood(seed.l3)
  return {
    id: `dia-${seed.studentId}`,
    studentId: seed.studentId,
    fileName: seed.fileName,
    analyzedAt: seed.analyzedAt,
    overallLevel: overallLevel(seed.scores),
    qmood: {
      ...indices,
      l3: seed.l3,
      alerts: seed.alerts,
      classes: synthesizeClasses(seed),
    },
    pillars: buildPillars(seed, indices),
    aiSuggestions: buildSuggestions(seed),
    computationalThinking: {
      promptVersion: aiPrompts[1].version,
      dimensions: withReferences(seed.ct),
      citation:
        'Wing, J. M. (2006). Computational thinking. Communications of the ACM, 49(3), 33–35. https://doi.org/10.1145/1118178.1118215',
    },
  }
}

export const initialDiagnoses = seeds.map(buildDiagnosis)

export function createDiagnosisFromUpload({ studentId, fileName }) {
  const hash = [...fileName].reduce((total, char) => total + char.charCodeAt(0), 0)
  const metricFor = (id, offset, modulus) => {
    const metric = QMOOD_L3.find((item) => item.id === id)
    const value = ((hash + offset) % modulus) / (modulus - 1)
    return metric.format === 'ratio' ? Number(value.toFixed(2)) : Math.round(value * (metric.reference * 0.45))
  }
  const values = l3({
    dsc: metricFor('dsc', 3, 19),
    dam: metricFor('dam', 11, 17),
    dcc: metricFor('dcc', 23, 13),
    cam: metricFor('cam', 7, 17),
    moa: metricFor('moa', 31, 11),
    mfa: metricFor('mfa', 43, 13),
    nop: metricFor('nop', 5, 15),
    cis: metricFor('cis', 17, 19),
    nom: metricFor('nom', 37, 21),
    noh: metricFor('noh', 13, 9),
    ana: metricFor('ana', 29, 11),
  })
  const indices = calculateQmood(values)
  const scoreFor = (pillarId, offset) =>
    Math.max(0.18, Math.min(0.92, 0.36 + ((hash + offset) % 47) / 100 + indices.l2[pillarId === 'encapsulation' ? 'dam' : 'cam'] * 0.12))
  const scores = {
    abstraction: scoreFor('abstraction', 3),
    encapsulation: scoreFor('encapsulation', 17),
    inheritance: scoreFor('inheritance', 29),
    polymorphism: scoreFor('polymorphism', 41),
  }
  const alerts = []
  if (values.dcc > 5) alerts.push(alertCatalog.coupling)
  if (values.nop === 0 && values.mfa === 0) alerts.push(alertCatalog.instanceof)
  if (values.dam < 0.4 && values.cis > 3) alerts.push(alertCatalog.anemic)

  return buildDiagnosis({
    studentId,
    fileName,
    analyzedAt: new Date().toISOString().slice(0, 10),
    scores,
    l3: values,
    alerts,
    evidence: {
      code: codeSamples.pedidos,
      astNodes: ['class_declaration: Solucion', 'method_declaration: procesar', 'field_declaration: datos', 'type: List<Item>'],
    },
    ct: CT_DIMENSIONS.map((name, index) => ({
      name,
      level: levelFor(scores[['abstraction', 'encapsulation', 'inheritance'][index]], 0.7),
      evidence: `Indicio estructural inferido del archivo ${fileName} para ${name.toLowerCase()}.`,
    })),
  })
}
