"""Ingestión de código fuente Java (.java o .zip) y extracción AST en dos pasadas.

Utiliza ``tree-sitter`` y ``tree-sitter-java`` para analizar código Java sin
compilación previa, tolerando errores menores de sintaxis.
"""

from __future__ import annotations

import io
import re
import zipfile
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable, Sequence

import tree_sitter_java as tsjava
from tree_sitter import Language, Node, Parser, Tree

from .schemas import ClassExtraction, ClassMetrics, FieldInfo, MethodInfo

JAVA_LANGUAGE = Language(tsjava.language())

IGNORED_DIRS = {"target", "build", "bin", ".git"}
OBJECT_METHODS = {"toString", "equals", "hashCode"}
TYPE_KEYWORDS = {"extends", "super", "void"}
TYPE_TOKEN_RE = re.compile(r"[A-Za-z_][A-Za-z0-9_$]*")

# Límites de seguridad para los ZIP: el contenido se lee en memoria, así que se acota antes de
# descomprimir para que un ZIP malicioso (una «bomba ZIP») no agote la memoria del servidor.
MAX_ARCHIVOS_JAVA_ZIP = 300
MAX_BYTES_POR_ARCHIVO = 1 * 1024 * 1024  # 1 MB por archivo .java descomprimido
MAX_BYTES_DESCOMPRIMIDOS = 20 * 1024 * 1024  # 20 MB de código .java en total
MAX_ENTRADAS_ZIP = 5000  # entradas de cualquier tipo (incluye carpetas e imágenes ignoradas)


class ArchivoRechazado(ValueError):
    """La entrega no cumple los límites o no es un ZIP válido. El mensaje se muestra al docente."""


@dataclass
class SymbolEntry:
    """Entrada de la tabla de símbolos global construida en la Pasada 1."""

    name: str
    kind: str  # "class" | "interface" | "abstract_class"
    file_path: str
    superclass: str | None = None
    super_interfaces: list[str] = field(default_factory=list)
    fields: list[FieldInfo] = field(default_factory=list)
    method_details: list[MethodInfo] = field(default_factory=list)
    # Firmas de métodos propios (no constructores, no static, no Object):
    # lista de (nombre, tuple(tipos_param), visibilidad, es_abstract)
    methods: list[tuple[str, tuple[str, ...], str, bool]] = field(default_factory=list)


@dataclass
class ParseBundle:
    """Resultado completo del parser antes de pasar al motor QMOOD."""

    source_name: str
    total_files: int
    parse_errors: list[str]
    classes: list[ClassExtraction]
    symbol_table: dict[str, SymbolEntry]


def _should_ignore_path(path_parts: Iterable[str], filename: str) -> bool:
    """Determina si una ruta debe excluirse del análisis."""
    if any(part in IGNORED_DIRS for part in path_parts):
        return True
    if not filename.endswith(".java"):
        return True
    if filename.endswith("Test.java"):
        return True
    return False


def leer_java_del_zip(zf: zipfile.ZipFile) -> list[tuple[str, bytes]]:
    """Lee los .java del ZIP respetando los límites de cantidad y tamaño.

    El tamaño declarado en el ZIP se comprueba antes de descomprimir y la lectura se corta en el
    límite, por si el tamaño declarado es falso.
    """
    entradas = zf.infolist()
    if len(entradas) > MAX_ENTRADAS_ZIP:
        raise ArchivoRechazado(f"El ZIP tiene demasiadas entradas (máximo {MAX_ENTRADAS_ZIP}).")
    seleccionadas = []
    for info in entradas:
        if info.is_dir():
            continue
        parts = Path(info.filename).parts
        filename = parts[-1] if parts else ""
        if not _should_ignore_path(parts[:-1], filename):
            seleccionadas.append(info)
    if len(seleccionadas) > MAX_ARCHIVOS_JAVA_ZIP:
        raise ArchivoRechazado(f"El ZIP tiene más de {MAX_ARCHIVOS_JAVA_ZIP} archivos .java.")

    archivos: list[tuple[str, bytes]] = []
    total = 0
    for info in seleccionadas:
        if info.flag_bits & 0x1:
            raise ArchivoRechazado("El ZIP está protegido con contraseña.")
        if info.file_size > MAX_BYTES_POR_ARCHIVO:
            raise ArchivoRechazado(f"{info.filename} supera 1 MB; no parece código fuente de una práctica.")
        with zf.open(info) as origen:
            contenido = origen.read(MAX_BYTES_POR_ARCHIVO + 1)
        if len(contenido) > MAX_BYTES_POR_ARCHIVO:
            raise ArchivoRechazado(f"{info.filename} supera 1 MB; no parece código fuente de una práctica.")
        total += len(contenido)
        if total > MAX_BYTES_DESCOMPRIMIDOS:
            raise ArchivoRechazado("El código del ZIP supera 20 MB descomprimido.")
        archivos.append((info.filename, contenido))
    return archivos


def _decode_bytes(raw: bytes) -> str:
    """Decodifica bytes de código fuente tolerando UTF-8 y Latin-1."""
    for encoding in ("utf-8", "utf-8-sig", "latin-1"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def _node_text(node: Node | None, source_bytes: bytes) -> str:
    """Obtiene el texto exacto de un nodo AST."""
    if node is None:
        return ""
    return source_bytes[node.start_byte : node.end_byte].decode("utf-8", errors="replace")


def unwrap_type_identifiers(type_text: str) -> list[str]:
    """Desenrolla genéricos, arreglos y paquetes para extraer nombres de tipos simples.

    Ejemplo: ``java.util.List<com.app.Motor>`` -> ``["List", "Motor"]``.
    """
    if not type_text:
        return []
    # Eliminar calificadores de paquete (ej. java.util.List -> List)
    cleaned = re.sub(r"\b[a-z_][a-z0-9_]*\.", "", type_text)
    tokens = TYPE_TOKEN_RE.findall(cleaned)
    result: list[str] = []
    for tok in tokens:
        if tok in TYPE_KEYWORDS:
            continue
        if tok not in result:
            result.append(tok)
    return result


def normalize_type_signature(type_text: str) -> str:
    """Normaliza un tipo de parámetro para comparación de firmas."""
    collapsed = re.sub(r"\s+", "", type_text.strip())
    return re.sub(r"\b[a-z_][a-z0-9_]*\.", "", collapsed)


class JavaParser:
    """Parser AST en dos pasadas para proyectos y archivos Java."""

    def __init__(self) -> None:
        self.parser = Parser(JAVA_LANGUAGE)

    def parse_source(self, source: Path | str) -> ParseBundle:
        """Escanea un archivo ``.java``, un directorio o un ``.zip``."""
        path = Path(source)
        if not path.exists():
            raise FileNotFoundError(f"No se encontró la ruta de entrada: {path}")

        files = self._collect_java_files(path)
        return self.parse_in_memory(files, source_name=path.name)

    def parse_zip_bytes(self, data: bytes, source_name: str = "proyecto.zip") -> ParseBundle:
        """Analiza directamente el contenido binario de un archivo ``.zip``."""
        try:
            zf = zipfile.ZipFile(io.BytesIO(data), "r")
        except (zipfile.BadZipFile, ValueError) as exc:
            raise ArchivoRechazado("El archivo no es un ZIP válido o está dañado.") from exc
        with zf:
            files = leer_java_del_zip(zf)
        if not files:
            raise ArchivoRechazado("El ZIP no contiene archivos .java para analizar.")
        return self.parse_in_memory(files, source_name=source_name)

    def parse_in_memory(
        self,
        files: Sequence[tuple[str, bytes | str]],
        source_name: str = "proyecto",
    ) -> ParseBundle:
        """Ejecuta el análisis en dos pasadas sobre una lista de pares ``(ruta, contenido)``."""
        parsed_trees: list[tuple[str, bytes, Tree]] = []
        parse_errors: list[str] = []

        for file_path, content in files:
            text = _decode_bytes(content) if isinstance(content, bytes) else content
            source_bytes = text.encode("utf-8")
            tree = self.parser.parse(source_bytes)
            if tree.root_node.has_error:
                parse_errors.append(
                    f"Advertencia sintáctica tolerada en {file_path} (nodos con error en AST)."
                )
            parsed_trees.append((file_path, source_bytes, tree))

        # Pasada 1: Tabla de Símbolos Global
        symbol_table, class_nodes = self._pass1_global_symbols(parsed_trees)
        project_classes = set(symbol_table.keys())

        # Pasada 2: Extracción detallada por clase
        classes: list[ClassExtraction] = []
        for class_name, file_path, source_bytes, node in class_nodes:
            extraction = self._pass2_extract_class(
                node=node,
                source_bytes=source_bytes,
                file_path=file_path,
                class_name=class_name,
                project_classes=project_classes,
                symbol_table=symbol_table,
            )
            classes.append(extraction)

        return ParseBundle(
            source_name=source_name,
            total_files=len(files),
            parse_errors=parse_errors,
            classes=classes,
            symbol_table=symbol_table,
        )

    def _collect_java_files(self, path: Path) -> list[tuple[str, bytes]]:
        """Recolecta archivos ``.java`` desde archivo individual, directorio o ``.zip``."""
        if path.is_file():
            if path.suffix.lower() == ".zip":
                with zipfile.ZipFile(path, "r") as zf:
                    collected: list[tuple[str, bytes]] = []
                    for info in zf.infolist():
                        if info.is_dir():
                            continue
                        parts = Path(info.filename).parts
                        filename = parts[-1] if parts else ""
                        if _should_ignore_path(parts[:-1], filename):
                            continue
                        collected.append((info.filename, zf.read(info.filename)))
                    return collected
            if path.suffix.lower() == ".java" and not path.name.endswith("Test.java"):
                return [(path.name, path.read_bytes())]
            return []

        collected = []
        for item in sorted(path.rglob("*.java")):
            rel_parts = item.relative_to(path).parts
            if _should_ignore_path(rel_parts[:-1], item.name):
                continue
            collected.append((str(item.relative_to(path)).replace("\\", "/"), item.read_bytes()))
        return collected

    def _pass1_global_symbols(
        self, parsed_trees: list[tuple[str, bytes, Tree]]
    ) -> tuple[dict[str, SymbolEntry], list[tuple[str, str, bytes, Node]]]:
        """Pasada 1: recolecta clases, interfaces, jerarquía y firmas básicas."""
        symbol_table: dict[str, SymbolEntry] = {}
        class_nodes: list[tuple[str, str, bytes, Node]] = []

        for file_path, source_bytes, tree in parsed_trees:
            for node in self._iter_type_declarations(tree.root_node):
                name_node = node.child_by_field_name("name")
                if name_node is None:
                    continue
                class_name = _node_text(name_node, source_bytes)
                is_interface = node.type == "interface_declaration"
                modifiers = self._extract_modifiers(node, source_bytes)
                kind = (
                    "interface"
                    if is_interface
                    else ("abstract_class" if "abstract" in modifiers else "class")
                )

                superclass = self._extract_superclass(node, source_bytes)
                super_interfaces = self._extract_super_interfaces(node, source_bytes)
                own_fields = self._extract_fields(node, source_bytes)
                own_methods = self._extract_methods(node, source_bytes, is_interface=is_interface)
                sig_list = [
                    (
                        m.name,
                        tuple(normalize_type_signature(pt) for pt in m.param_types),
                        m.visibility,
                        m.is_abstract,
                    )
                    for m in own_methods
                    if not m.is_constructor and not m.is_static and m.name not in OBJECT_METHODS
                ]

                symbol_table[class_name] = SymbolEntry(
                    name=class_name,
                    kind=kind,
                    file_path=file_path,
                    superclass=superclass,
                    super_interfaces=super_interfaces,
                    fields=own_fields,
                    method_details=own_methods,
                    methods=sig_list,
                )
                class_nodes.append((class_name, file_path, source_bytes, node))

        return symbol_table, class_nodes

    def _pass2_extract_class(
        self,
        node: Node,
        source_bytes: bytes,
        file_path: str,
        class_name: str,
        project_classes: set[str],
        symbol_table: dict[str, SymbolEntry],
    ) -> ClassExtraction:
        """Pasada 2: calcula las 8 métricas por clase y banderas de puntos ciegos."""
        entry = symbol_table[class_name]
        is_interface = entry.kind == "interface"

        fields = self._extract_fields(node, source_bytes)
        methods = self._extract_methods(node, source_bytes, is_interface=is_interface)

        # Métodos propios válidos (excluyendo constructores, static y Object)
        own_methods = [
            m
            for m in methods
            if not m.is_constructor and not m.is_static and m.name not in OBJECT_METHODS
        ]
        nom = len(own_methods)
        cis = sum(1 for m in own_methods if m.visibility == "public")

        # DAM (SQMetrics p. 13 y 19): (private + protected) / total_atributos;
        # si la clase no tiene atributos, devuelve 1.0 (valor más alto, evitando 0/0).
        non_const_fields = [f for f in fields if not (f.is_static and f.is_final)]
        if non_const_fields:
            encapsulated = sum(1 for f in non_const_fields if f.visibility in {"private", "protected"})
            dam = round(encapsulated / len(non_const_fields), 4)
        else:
            dam = 1.0

        # DCC: entidades distintas referenciadas en herencia, campos, parametros o retornos.
        coupled: set[str] = set()
        for parent in [entry.superclass, *entry.super_interfaces]:
            if parent in project_classes and parent != class_name:
                coupled.add(parent)
        for f in fields:
            for t in f.referenced_types:
                if t in project_classes and t != class_name:
                    coupled.add(t)
        for m in own_methods:
            for t in m.referenced_return_types + m.referenced_param_types:
                if t in project_classes and t != class_name:
                    coupled.add(t)
        dcc = len(coupled)

        # CAM (Ecuación 7 SQMetrics, p. 14): sum(M_i) / (n * (T + 1)) sobre los NOM métodos propios
        all_param_types: set[str] = set()
        sum_mi = 0
        for m in own_methods:
            distinct_params = {normalize_type_signature(pt) for pt in m.param_types if pt}
            sum_mi += len(distinct_params)
            all_param_types.update(distinct_params)
        total_t = len(all_param_types)
        cam = round(sum_mi / (nom * (total_t + 1)), 4) if nom > 0 else 0.0

        # MOA: atributos de instancia cuyo tipo (o interno genérico) ∈ project_classes (excluyendo propia)
        moa = 0
        for f in fields:
            if f.is_static:
                continue
            if any(t in project_classes and t != class_name for t in f.referenced_types):
                moa += 1

        # MFA: métodos heredados accesibles (no sobrescritos) / (NOM + heredados accesibles)
        own_signatures = {
            (m.name, tuple(normalize_type_signature(pt) for pt in m.param_types))
            for m in own_methods
        }
        inherited_accessible = self._count_inherited_accessible_methods(
            class_name=class_name,
            own_signatures=own_signatures,
            symbol_table=symbol_table,
        )
        mfa_denom = nom + inherited_accessible
        mfa = round(inherited_accessible / mfa_denom, 4) if mfa_denom > 0 else 0.0

        # NOP (SQMetrics, p. 14): métodos abstract/interface o sobrescritos por algún descendiente
        descendant_signatures = self._collect_descendant_signatures(class_name, symbol_table)
        nop = 0
        for m in own_methods:
            sig = (m.name, tuple(normalize_type_signature(pt) for pt in m.param_types))
            if is_interface or m.is_abstract or sig in descendant_signatures:
                nop += 1

        # Banderas de puntos ciegos: clase anémica e instanceof
        is_anemic = (
            entry.kind == "class"
            and nom > 0
            and all(m.is_trivial_accessor for m in own_methods)
        )
        instanceof_lines = self._find_instanceof_lines(node)

        return ClassExtraction(
            name=class_name,
            kind=entry.kind,  # type: ignore[arg-type]
            file_path=file_path,
            superclass=entry.superclass,
            super_interfaces=entry.super_interfaces,
            fields=fields,
            methods=methods,
            source_code=source_bytes.decode("utf-8", errors="replace"),
            metrics=ClassMetrics(
                dam=dam,
                dcc=dcc,
                cam=cam,
                moa=moa,
                mfa=mfa,
                nop=nop,
                cis=cis,
                nom=nom,
            ),
            is_anemic=is_anemic,
            uses_instanceof=bool(instanceof_lines),
            instanceof_lines=instanceof_lines,
        )

    def _iter_type_declarations(self, root: Node) -> list[Node]:
        """Encuentra todas las declaraciones de clase e interfaz en el AST."""
        found: list[Node] = []
        stack = [root]
        while stack:
            current = stack.pop()
            if current.type in {"class_declaration", "interface_declaration"}:
                found.append(current)
            # Continuar buscando clases internas si existieran
            for child in reversed(current.children):
                stack.append(child)
        return found

    def _extract_modifiers(self, node: Node, source_bytes: bytes) -> set[str]:
        """Extrae modificadores (public, private, protected, static, final, abstract) y @Override."""
        mods: set[str] = set()
        for child in node.children:
            if child.type == "modifiers":
                for sub in child.children:
                    if sub.type in {"marker_annotation", "annotation"}:
                        ann_text = _node_text(sub, source_bytes)
                        if "Override" in ann_text:
                            mods.add("@Override")
                    else:
                        mods.add(_node_text(sub, source_bytes).strip())
        return mods

    def _resolve_visibility(self, modifiers: set[str], default_public: bool = False) -> str:
        """Resuelve la visibilidad efectiva del miembro."""
        for vis in ("public", "protected", "private"):
            if vis in modifiers:
                return vis
        return "public" if default_public else "package"

    def _extract_superclass(self, node: Node, source_bytes: bytes) -> str | None:
        """Extrae el nombre simple de la superclase en ``extends``."""
        for child in node.children:
            if child.type == "superclass":
                raw = _node_text(child, source_bytes).replace("extends", "").strip()
                types = unwrap_type_identifiers(raw)
                return types[0] if types else None
        return None

    def _extract_super_interfaces(self, node: Node, source_bytes: bytes) -> list[str]:
        """Extrae las interfaces implementadas (o extendidas en una interfaz)."""
        interfaces: list[str] = []
        for child in node.children:
            if child.type in {"super_interfaces", "extends_interfaces"}:
                for sub in child.children:
                    if sub.type == "type_list":
                        for type_node in sub.children:
                            if type_node.type in {",", "extends", "implements"}:
                                continue
                            raw = _node_text(type_node, source_bytes)
                            ids = unwrap_type_identifiers(raw)
                            if ids and ids[0] not in interfaces:
                                interfaces.append(ids[0])
        return interfaces

    def _extract_fields(self, class_node: Node, source_bytes: bytes) -> list[FieldInfo]:
        """Extrae los atributos declarados directamente en el cuerpo de la clase."""
        body = class_node.child_by_field_name("body")
        if body is None:
            return []

        fields: list[FieldInfo] = []
        for child in body.children:
            if child.type != "field_declaration":
                continue
            modifiers = self._extract_modifiers(child, source_bytes)
            visibility = self._resolve_visibility(modifiers)
            type_node = child.child_by_field_name("type")
            type_text = _node_text(type_node, source_bytes)
            ref_types = unwrap_type_identifiers(type_text)

            for sub in child.children:
                if sub.type == "variable_declarator":
                    name_node = sub.child_by_field_name("name")
                    if name_node is None:
                        continue
                    fields.append(
                        FieldInfo(
                            name=_node_text(name_node, source_bytes),
                            type_name=type_text,
                            referenced_types=ref_types,
                            visibility=visibility,  # type: ignore[arg-type]
                            is_static="static" in modifiers,
                            is_final="final" in modifiers,
                        )
                    )
        return fields

    def _extract_methods(
        self,
        class_node: Node,
        source_bytes: bytes,
        is_interface: bool = False,
    ) -> list[MethodInfo]:
        """Extrae métodos y constructores declarados directamente en el cuerpo de la clase."""
        body = class_node.child_by_field_name("body")
        if body is None:
            return []

        methods: list[MethodInfo] = []
        for child in body.children:
            if child.type not in {"method_declaration", "constructor_declaration"}:
                continue
            is_constructor = child.type == "constructor_declaration"
            modifiers = self._extract_modifiers(child, source_bytes)
            visibility = self._resolve_visibility(
                modifiers,
                default_public=is_interface and not is_constructor,
            )

            name_node = child.child_by_field_name("name")
            name = _node_text(name_node, source_bytes)

            type_node = child.child_by_field_name("type")
            return_type = _node_text(type_node, source_bytes) if type_node else "void"
            ref_return = [] if is_constructor else unwrap_type_identifiers(return_type)

            param_types: list[str] = []
            ref_params: list[str] = []
            params_node = child.child_by_field_name("parameters")
            if params_node is not None:
                for p in params_node.children:
                    if p.type in {"formal_parameter", "spread_parameter"}:
                        p_type_node = p.child_by_field_name("type")
                        p_type_text = _node_text(p_type_node, source_bytes)
                        if not p_type_text and p.type == "spread_parameter":
                            p_type_text = _node_text(p.children[0], source_bytes) if p.children else ""
                        if p_type_text:
                            param_types.append(p_type_text)
                            for t in unwrap_type_identifiers(p_type_text):
                                if t not in ref_params:
                                    ref_params.append(t)

            method_body = child.child_by_field_name("body")
            is_trivial = (
                not is_constructor
                and not is_interface
                and "abstract" not in modifiers
                and self._is_trivial_getter_or_setter(name, param_types, method_body, source_bytes)
            )

            methods.append(
                MethodInfo(
                    name=name,
                    return_type=return_type,
                    referenced_return_types=ref_return,
                    param_types=param_types,
                    referenced_param_types=ref_params,
                    visibility=visibility,  # type: ignore[arg-type]
                    is_static="static" in modifiers,
                    is_final="final" in modifiers,
                    is_abstract=("abstract" in modifiers) or (is_interface and method_body is None),
                    is_constructor=is_constructor,
                    is_override="@Override" in modifiers,
                    is_trivial_accessor=is_trivial,
                    line_start=child.start_point[0] + 1,
                    line_end=child.end_point[0] + 1,
                )
            )
        return methods

    def _is_trivial_accessor(self, stmt: Node, is_getter: bool, source_bytes: bytes) -> bool:
        """Verifica si una sentencia única corresponde a un getter o setter trivial."""
        if is_getter and stmt.type == "return_statement":
            # return campo; o return this.campo;
            return True
        if not is_getter and stmt.type == "expression_statement":
            text = _node_text(stmt, source_bytes).strip()
            if "=" in text and "(" not in text:
                return True
        return False

    def _is_trivial_getter_or_setter(
        self,
        method_name: str,
        param_types: list[str],
        body: Node | None,
        source_bytes: bytes,
    ) -> bool:
        """Detecta getters/setters triviales de exactamente 1 sentencia."""
        if body is None:
            return False
        # Filtrar llaves y comentarios dentro del bloque
        statements = [
            ch
            for ch in body.children
            if ch.type not in {"{", "}", "line_comment", "block_comment"}
        ]
        if len(statements) != 1:
            return False

        is_getter_name = (
            (method_name.startswith("get") or method_name.startswith("is"))
            and len(param_types) == 0
        )
        is_setter_name = method_name.startswith("set") and len(param_types) == 1
        if not (is_getter_name or is_setter_name):
            return False

        return self._is_trivial_accessor(statements[0], is_getter_name, source_bytes)

    def _count_inherited_accessible_methods(
        self,
        class_name: str,
        own_signatures: set[tuple[str, tuple[str, ...]]],
        symbol_table: dict[str, SymbolEntry],
    ) -> int:
        """Cuenta métodos public/protected heredados de superclases en el proyecto no sobrescritos."""
        seen_signatures = set(own_signatures)
        inherited_count = 0
        visited: set[str] = {class_name}

        entry = symbol_table[class_name]
        pending = [parent for parent in [entry.superclass, *entry.super_interfaces] if parent]
        while pending:
            current_name = pending.pop(0)
            if current_name in visited or current_name not in symbol_table:
                continue
            visited.add(current_name)
            parent = symbol_table[current_name]
            for m_name, m_params, visibility, _ in parent.methods:
                sig = (m_name, m_params)
                if sig in seen_signatures:
                    continue
                if visibility in {"public", "protected"}:
                    inherited_count += 1
                    seen_signatures.add(sig)
            if parent.superclass:
                pending.append(parent.superclass)
            pending.extend(parent.super_interfaces)

        return inherited_count

    def _collect_descendant_signatures(
        self,
        class_name: str,
        symbol_table: dict[str, SymbolEntry],
    ) -> set[tuple[str, tuple[str, ...]]]:
        """Recolecta todas las firmas declaradas en subclases/implementadores de ``class_name``."""
        children_map: dict[str, list[str]] = {name: [] for name in symbol_table}
        for name, sym in symbol_table.items():
            if sym.superclass and sym.superclass in children_map:
                children_map[sym.superclass].append(name)
            for iface in sym.super_interfaces:
                if iface in children_map and name not in children_map[iface]:
                    children_map[iface].append(name)

        signatures: set[tuple[str, tuple[str, ...]]] = set()
        queue = list(children_map.get(class_name, []))
        visited: set[str] = {class_name}
        while queue:
            desc_name = queue.pop(0)
            if desc_name in visited or desc_name not in symbol_table:
                continue
            visited.add(desc_name)
            desc = symbol_table[desc_name]
            for m_name, m_params, _, _ in desc.methods:
                signatures.add((m_name, m_params))
            queue.extend(children_map.get(desc_name, []))
        return signatures

    def _collect_ancestor_signatures(
        self,
        class_name: str,
        symbol_table: dict[str, SymbolEntry],
    ) -> set[tuple[str, tuple[str, ...]]]:
        """Recolecta todas las firmas de superclases e interfaces ancestras en el proyecto."""
        signatures: set[tuple[str, tuple[str, ...]]] = set()
        entry = symbol_table[class_name]
        queue: list[str] = []
        if entry.superclass:
            queue.append(entry.superclass)
        queue.extend(entry.super_interfaces)
        visited: set[str] = {class_name}

        while queue:
            anc_name = queue.pop(0)
            if anc_name in visited or anc_name not in symbol_table:
                continue
            visited.add(anc_name)
            anc = symbol_table[anc_name]
            for m_name, m_params, _, _ in anc.methods:
                signatures.add((m_name, m_params))
            if anc.superclass:
                queue.append(anc.superclass)
            queue.extend(anc.super_interfaces)

        return signatures

    def _find_instanceof_lines(self, class_node: Node) -> list[int]:
        """Detecta líneas con expresiones ``instanceof`` dentro de la clase."""
        lines: list[int] = []
        stack = [class_node]
        while stack:
            current = stack.pop()
            if current.type == "instanceof_expression":
                lines.append(current.start_point[0] + 1)
            for child in reversed(current.children):
                stack.append(child)
        return sorted(set(lines))
