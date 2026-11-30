"""Canonical offline pack compiler. No app checkout, network or Web UI dependency."""
import base64
from copy import deepcopy
import hashlib
import json
import mimetypes
import math
import struct
from pathlib import Path, PurePosixPath
import re
from runpy import run_path

# Absolute sibling paths work for import, run_path and SDK launchers alike.
_compiler_dir = Path(__file__).resolve().parent
_manifest = run_path(str(_compiler_dir / "pack_manifest.py"))
_source_io = run_path(str(_compiler_dir / "pack_source_io.py"))
_distribution = run_path(str(_compiler_dir / "pack_distribution.py"))
parse_json = _manifest["parse_json"]
path_ok = _manifest["path_ok"]
number_equals = _manifest["number_equals"]
js_trim = _manifest["js_trim"]
validate_parameter_previews = _manifest["validate_parameter_previews"]
validate_manifest = _manifest["validate_manifest"]
MAX_SAFE_INTEGER = _manifest["MAX_SAFE_INTEGER"]
ENTRY_POINTS = _manifest["ENTRY_POINTS"]
ID = _manifest["ID"]
SEMVER = _manifest["SEMVER"]

def local_file(root, name):
    return _source_io["local_file"](root, name, path_ok)

def _sdk_scripts(root, names, prefix='', suffix='.js', shared_presentation=None):
    return _source_io["_sdk_scripts"](root, names, prefix, suffix, shared_presentation,
                                      path_ok=path_ok, max_files=MAX_SDK_FILES)

MAX_PACK_BYTES = 4_000_000
TARGET_PACK_BYTES = 500_000
MAX_PACK_FILES = 128
TEXT_EXTENSIONS = {".css", ".js", ".json", ".md", ".svg", ".txt"}
DATA_URL = re.compile(
    r"data:(?:(?:image|audio|font)/[\w.+-]+|application/(?:octet-stream|json|font-[\w-]+))"
    r"(?:;[\w=.+-]+)*(?:;base64)?,", re.IGNORECASE | re.ASCII)
PACK_ASSET_URL = re.compile(r"url\(\s*(?:(['\"])(.*?)\1|([^)]*))\s*\)", re.IGNORECASE | re.DOTALL)



def json_text(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n"

def validate_asset(files, name):
    if not path_ok(name) or name not in files:
        raise ValueError(f"Ресурс отсутствует в паке: {name}")
    value = files[name]
    if re.match(r"data:", value, re.IGNORECASE):
        if not DATA_URL.match(value):
            raise ValueError(f"Неподдерживаемый встроенный ресурс: {name}")
    elif Path(name).suffix.lower() not in TEXT_EXTENSIONS:
        raise ValueError(f"Двоичный ресурс должен быть data URL: {name}")

COMMON_LABELS = frozenset(('yes', 'no', 'on', 'off', 'auto', 'manual', 'infinity', 'none', 'allowed', 'forbidden', 'classic', 'game-options'))


def parameter_options(field):
    """Expand only at validation/runtime boundaries; keep range compact on disk."""
    bounded = field.get('range')
    if bounded is not None:
        if not isinstance(bounded, dict) or set(bounded) != {'min', 'max', 'step'} or 'options' in field:
            raise ValueError('PACK_SETTINGS_RANGE_INVALID')
        lo, hi, step = (bounded[key] for key in ('min', 'max', 'step'))
        if any(type(n) is not int or abs(n) > MAX_SAFE_INTEGER for n in (lo, hi, step)) or step <= 0 or hi < lo or hi-lo > MAX_SAFE_INTEGER or (hi-lo) % step or (hi-lo)//step >= 256:
            raise ValueError('PACK_SETTINGS_RANGE_INVALID')
        return [{'value': value} for value in range(lo, hi+1, step)]
    return field.get('options')


def expanded_parameter(field):
    field = dict(field)
    options = parameter_options(field)
    defaults = field.pop('optionDefaults', {})
    if not isinstance(defaults, dict) or set(defaults) - {'description'}:
        raise ValueError('PACK_SETTINGS_DEFAULTS_INVALID')
    if options is not None:
        field['options'] = [{key: value for key, value in {**defaults, **option}.items() if key != 'description' or value is not None} for option in options]
    field.pop('range', None)
    return field


def compact_parameter(field):
    field = dict(field)
    options = [dict(option) for option in field.get('options', [])]
    if not options:
        return field
    descriptions = [option.get('description') for option in options]
    identities = [json_text(value) for value in descriptions if value is not None]
    if identities:
        repeated = max(dict.fromkeys(identities), key=identities.count)
        if identities.count(repeated) > 1:
            description = parse_json(repeated)
            field['optionDefaults'] = {'description': description}
            for option in options:
                if option.get('description') == description: option.pop('description', None)
                elif 'description' not in option: option['description'] = None
    field['options'] = options
    values = [option.get('value') for option in options]
    if len(values) >= 5 and all(type(value) is int for value in values) and all(set(option) == {'value'} for option in options):
        step = values[1]-values[0]
        if step > 0 and all(b-a == step for a,b in zip(values, values[1:])):
            field['range'] = {'min': values[0], 'max': values[-1], 'step': step}
            del field['options']
    return field


def source_catalogs(pack, manifest):
    catalogs = {}
    for locale, names in manifest.get('sourceModules', {}).get('locales', {}).items():
        if not re.fullmatch(r'[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*', locale) or not isinstance(names, list) or len(names) > 32:
            raise ValueError('SDK_LOCALES_INVALID')
        catalog = {}
        for name in names:
            value = parse_json(local_file(pack, name).read_text(encoding='utf-8'))
            if not isinstance(value, dict) or set(value) & set(catalog) or any(not isinstance(text, str) for text in value.values()):
                raise ValueError('SDK_LOCALES_INVALID')
            catalog.update(value)
        catalogs[locale] = catalog
    return catalogs


def resolve_pack_text(value, catalogs, locale='ru', fallback='ru'):
    """Resolve inert references for validation/runtime without changing wire metadata."""
    if isinstance(value, list):
        return [resolve_pack_text(item, catalogs, locale, fallback) for item in value]
    if not isinstance(value, dict):
        return value
    if set(value) == {'common'}:
        if value['common'] not in COMMON_LABELS: raise ValueError('PACK_COMMON_TEXT_INVALID')
        return value['common']
    if isinstance(value.get('key'), str) and set(value) <= {'key', 'params'}:
        key = value['key']
        text = catalogs.get(locale, {}).get(key, catalogs.get(fallback, {}).get(key))
        if not isinstance(text, str):
            raise ValueError('PACK_LANG_REFERENCE_MISSING: ' + key)
        params = value.get('params', {})
        if not isinstance(params, dict):
            raise ValueError('PACK_LANG_REFERENCE_INVALID')
        return re.sub(r'\{([A-Za-z][A-Za-z0-9_]*)\}', lambda match: str(resolve_pack_text(params[match[1]], catalogs, locale, fallback)) if match[1] in params else match[0], text)
    return {key: resolve_pack_text(item, catalogs, locale, fallback) for key, item in value.items()}


PACK_TEXT_FIELDS = frozenset({'name', 'shortName', 'shortLabel', 'tagline', 'estimatedDuration',
                              'label', 'description', 'help', 'caption', 'title', 'text',
                              'placeholder', 'scoreLabel', 'changes'})
RULEBOOK_TEXT_FIELDS = PACK_TEXT_FIELDS | {'children', 'headers', 'items', 'rows'}


def collect_pack_text(value, catalogs, prefix='manifest', display=False, language='ru', text_fields=PACK_TEXT_FIELDS):
    """Only display fields become references; IDs, option values and paths stay stable."""
    if isinstance(value, str):
        if not display or not value:
            return value
        catalog = catalogs.setdefault(language, {})
        if prefix in catalog and catalog[prefix] != value:
            raise ValueError('PACK_LANG_KEY_COLLISION: ' + prefix)
        catalog[prefix] = value
        return {'key': prefix}
    if isinstance(value, list):
        return [collect_pack_text(item, catalogs, prefix + '.' + str(index), display, language, text_fields)
                for index, item in enumerate(value)]
    if not isinstance(value, dict):
        return value
    if isinstance(value.get('key'), str) and set(value) <= {'key', 'params'}:
        return value
    return {key: collect_pack_text(item, catalogs, prefix + '.' + str(key), key in text_fields, language, text_fields)
            for key, item in value.items()}


def validate_bundle(bundle, label, raw=None):
    text = json_text(bundle) if raw is None else raw
    if len(text.encode("utf-8")) > MAX_PACK_BYTES:
        raise ValueError(f"Пак больше 4 MB (4 000 000 байт): {label}")
    if not isinstance(bundle, dict) or bundle.get("format") != "playroom-pack" or not any(number_equals(bundle.get("formatVersion"), version) for version in (1, 2)):
        raise ValueError(f"Некорректный формат пака: {label}")
    manifest = bundle.get("manifest")
    validate_manifest(runtime_manifest(resolve_pack_text(manifest, bundle.get("lang", bundle.get("sdk", {}).get("catalogs", {})), fallback=manifest.get("defaultLanguage", "ru"))), label)
    if number_equals(bundle['formatVersion'], 2) and manifest.get('execution') != 'isolated-v1':
        raise ValueError('SDK_ISOLATED_PAYLOAD_INVALID')
    files = bundle.get("files")
    if not isinstance(files, dict) or len(files) > MAX_PACK_FILES:
        raise ValueError(f"Нет files или в паке больше 128 файлов: {label}")
    for name, value in files.items():
        if not path_ok(name) or not isinstance(value, str):
            raise ValueError(f"Недопустимый файл пака: {label}")
        if Path(name).suffix.lower() not in TEXT_EXTENSIONS:
            validate_asset(files, name)
    for key, filename in ENTRY_POINTS.items():
        if filename not in files or not js_trim(files[filename]):
            raise ValueError(f"Нет {filename} в паке: {label}")
    if manifest.get("sounds") and not files.get("sounds.js"):
        raise ValueError(f"Нет sounds.js в паке: {label}")
    if manifest.get("execution") == "isolated-v1":
        if any(files.get(name) != marker for name, marker in ISOLATED_MARKERS.items()):
            raise ValueError("SDK_ISOLATED_ENTRYPOINT_INVALID")
        structured = number_equals(bundle['formatVersion'], 2)
        expected = {*ISOLATED_MARKERS, *([] if structured else ['sdk/source.json']), *(['sounds.js'] if manifest.get('sounds') else [])}
        if set(files) != expected or manifest.get('sounds') and files.get('sounds.js') != ISOLATED_SOUNDS_MARKER:
            raise ValueError('SDK_ISOLATED_ENTRYPOINT_INVALID')
        if structured:
            source = bundle.get('sdk')
            if not isinstance(source, dict) or 'manifest' in source or 'lang' in bundle and 'catalogs' in source:
                raise ValueError('SDK_ISOLATED_PAYLOAD_INVALID')
            source = {**source, 'manifest': manifest, **({'catalogs': bundle['lang']} if 'lang' in bundle else {})}
        else:
            if 'sdk' in bundle:
                raise ValueError('SDK_ISOLATED_PAYLOAD_INVALID')
            source = parse_json(files.get('sdk/source.json', 'null'))
        validate_isolated_payload(source, manifest)
    css = files["styles.css"]
    if re.search(r"(?:#app\b|\.(?:table-shell|table-header|player-strip|game-layout-slot|app-game-layout|own-hand|hand-track|opponent-hands|scene-actions|piece-count|player-hand|player-panel|player-info|player-details|player-badges|mini-hand|hand-heading|hand-tools|opponent-hand|opponent-label|is-open-hand)(?![-\w]))", re.sub(r"/\*[\s\S]*?\*/", "", css)):
        raise ValueError(f"Компоновка общих элементов принадлежит приложению: {label}")
    uncommented = re.sub(r"/\*[\s\S]*?\*/", "", css)
    if re.search(r"@import\b|expression\s*\(", uncommented, re.IGNORECASE):
        raise ValueError(f"CSS пака не должен загружать внешние стили: {label}")
    for match in PACK_ASSET_URL.finditer(css):
        url = js_trim(match.group(2) if match.group(1) else match.group(3))
        if url.startswith("#"):
            continue
        if re.match(r"data:", url, re.IGNORECASE):
            if not re.match(r"data:(?:image|font|application)/", url, re.IGNORECASE):
                raise ValueError(f"Неподдерживаемый CSS ресурс: {label}")
        else:
            validate_asset(files, url[2:] if url.startswith("./") else url)
    return bundle

def read_source_manifest(pack, *, source_manifest=None):
    manifest = (parse_json(local_file(pack, 'manifest.json').read_text(encoding='utf-8'))
                if source_manifest is None else deepcopy(source_manifest))
    source_modules = manifest.get('sourceModules', {})
    has_module_reference = 'settings' in source_modules
    if has_module_reference and 'settings' in manifest:
        raise ValueError('SDK_SETTINGS_SOURCE_INVALID')
    settings = manifest.get('settings')
    settings_file = source_modules.pop('settings') if has_module_reference else settings if isinstance(settings, str) else None
    if has_module_reference or settings_file is not None:
        if not isinstance(settings_file, str) or not settings_file.endswith('.json') or settings_file == 'manifest.json':
            raise ValueError('SDK_SETTINGS_SOURCE_INVALID')
        settings_path = local_file(pack, settings_file)
        if settings_path.stat().st_size > 4 * 1024 * 1024:
            raise ValueError('SDK_FILE_LIMIT: ' + settings_file)
        settings = parse_json(settings_path.read_text(encoding='utf-8'))
        if not isinstance(settings, dict) or not isinstance(settings.get('fields'), list) or not isinstance(settings.get('groups'), list):
            raise ValueError('PACK_SETTINGS_INVALID: ' + settings_file)
        # Replace the value in place to preserve packed bytes from inline sources.
        manifest['settings'] = settings
    return manifest, settings_file


def read_manifest(pack):
    manifest, _ = read_source_manifest(pack)
    validate_manifest(runtime_manifest(resolve_pack_text(manifest, source_catalogs(pack, manifest), fallback=manifest.get("defaultLanguage", "ru"))), pack.name)
    if manifest["id"] != pack.name:
        raise ValueError(f"ID и имя папки различаются: {pack.name}")
    for filename in ENTRY_POINTS.values():
        if manifest.get("execution") != "isolated-v1":
            local_file(pack, filename)
    if manifest.get("sounds"):
        local_file(pack, "sounds.js")
    return manifest

def pack_files(pack, manifest):
    files = {local_file(pack, filename) for filename in ENTRY_POINTS.values()}
    if manifest.get("sounds") or (pack / "sounds.js").is_file():
        files.add(local_file(pack, "sounds.js"))
    for folder in ("assets", "config"):
        if (pack / folder).is_dir():
            for path in (pack / folder).rglob("*"):
                if path.is_file() and path.suffix.lower() not in {".md", ".txt"}:
                    files.add(local_file(pack, path.relative_to(pack).as_posix()))
    for path in pack.glob("*.json"):
        if path.name != "manifest.json":
            files.add(local_file(pack, path.name))
    return sorted(files)

def compile_rulebook_markdown(source):
    """Optional authoring input; emit inert structured data, never raw HTML."""
    try:
        import mistune
    except ImportError as error:
        raise ValueError("Markdown rules require mistune 3: python3 -m pip install 'mistune>=3,<4'") from error
    if mistune.__version__.split(".")[0] != "3":
        raise ValueError("Markdown rules require mistune 3")
    if not isinstance(source, str) or len(source.encode("utf-8")) > 128 * 1024:
        raise ValueError("Markdown rulebook is too large")
    def plain(nodes):
        return "".join(node.get("raw", "") if node["type"] in ("text", "codespan") else plain(node.get("children", [])) for node in nodes)
    def inline(nodes):
        result = []
        for node in nodes:
            kind = node["type"]
            if kind == "text":
                result.append(node["raw"])
            elif kind in ("softbreak", "linebreak"):
                result.append("\n")
            elif kind == "codespan":
                result.append({"type": "code", "children": [node["raw"]]})
            elif kind in ("strong", "emphasis"):
                result.append({"type": kind, "children": inline(node["children"])})
            elif kind == "link":
                url = node.get("attrs", {}).get("url", "")
                if not re.match(r"^https?://", url, re.IGNORECASE):
                    raise ValueError("Markdown links require http(s)")
                result.append({"type": "link", "url": url, "children": inline(node["children"])})
            else:
                raise ValueError("Unsupported Markdown inline: " + kind)
        return result
    document = {"sections": []}
    for node in mistune.create_markdown(renderer="ast", plugins=["table"])(source):
        kind = node["type"]
        if kind in ("blank_line", "thematic_break"):
            continue
        if kind == "heading":
            document["sections"].append({"title": plain(node["children"]), "blocks": []})
            continue
        if not document["sections"]:
            raise ValueError("Start Markdown rules with a heading")
        section = document["sections"][-1]
        if kind == "paragraph" and len(node["children"]) == 1 and node["children"][0]["type"] == "image":
            image = node["children"][0]
            identity = image.get("attrs", {}).get("url", "")
            if not re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", identity):
                raise ValueError("Markdown illustrations must reference a local illustration ID")
            section.setdefault("figures", []).append({"id": identity, "caption": plain(image["children"]), "role": "diagram"})
        elif kind == "paragraph":
            section["blocks"].append({"type": "paragraph", "text": inline(node["children"])})
        elif kind == "list":
            items = []
            for item in node["children"]:
                if any(child["type"] not in ("block_text", "paragraph", "blank_line") for child in item["children"]):
                    raise ValueError("Nested Markdown lists are not supported")
                values = []
                for child in item["children"]:
                    if child["type"] != "blank_line":
                        if values: values.append("\n")
                        values.extend(inline(child["children"]))
                items.append(values)
            section["blocks"].append({"type": "list", "ordered": bool(node.get("attrs", {}).get("ordered")), "items": items})
        elif kind == "table":
            head, body = node["children"]
            section["blocks"].append({"type": "table", "headers": [inline(cell["children"]) for cell in head["children"]], "rows": [[inline(cell["children"]) for cell in row["children"]] for row in body["children"]]})
        else:
            raise ValueError("Unsupported Markdown block: " + kind)
    if not document["sections"] or len(document["sections"]) > 64:
        raise ValueError("Markdown rulebook requires 1-64 sections")
    return document


def bundle_source_modules(files, source, read):
    """Compile local layers and data into fixed, autonomous entrypoints."""
    if not isinstance(source, dict) or set(source) - {"rules", "view", "locales", "rulebooks"}:
        raise ValueError("Некорректные sourceModules")
    scripts = {}
    for entry in ("rules", "view"):
        paths = source.get(entry, [])
        if (not isinstance(paths, list) or len(paths) > 32
                or any(not isinstance(path, str) or not path_ok(path)
                       or not re.fullmatch(r"(?:domain|presentation|ui)/[A-Za-z0-9_./-]+\.js", path) for path in paths)
                or len(set(paths)) != len(paths)):
            raise ValueError("Некорректные модули точки входа: " + entry)
        scripts[entry] = paths
    locales = source.get("locales", {})
    if not isinstance(locales, dict) or len(locales) > 32:
        raise ValueError("Некорректные каталоги локализации")
    catalogs = {}
    for locale, paths in locales.items():
        if (not isinstance(locale, str) or not re.fullmatch(r"[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*", locale)
                or not isinstance(paths, list) or not paths or len(paths) > 32
                or any(not isinstance(path, str) or not path_ok(path)
                       or not path.startswith("locales/" + locale + "/") or not path.endswith(".json") for path in paths)
                or len(set(paths)) != len(paths)):
            raise ValueError("Некорректные файлы локали")
        catalog = {}
        for path in paths:
            files[path] = read(path)
            messages = parse_json(files[path])
            if not isinstance(messages, dict) or set(catalog).intersection(messages):
                raise ValueError("Повтор ключей или неверный каталог: " + path)
            catalog.update(messages)
        catalogs[locale] = catalog
    rulebooks = source.get("rulebooks", {})
    if not isinstance(rulebooks, dict) or len(rulebooks) > 32:
        raise ValueError("Invalid Markdown rulebooks")
    compiled_books = {}
    for locale, path in rulebooks.items():
        if (locale not in catalogs or not isinstance(path, str) or not path_ok(path)
                or not path.startswith("locales/" + locale + "/") or not path.endswith(".md")):
            raise ValueError("Invalid Markdown rulebook path or locale")
        compiled_books[locale] = compile_rulebook_markdown(read(path))
    payload = {"locales": catalogs}
    if compiled_books:
        payload["rulebooks"] = compiled_books
    resources = "globalThis.PlayroomPackResources = " + json_text(payload).rstrip() + ";\n"
    for entry, paths in scripts.items():
        for path in paths:
            files[path] = read(path)
        files[entry + ".js"] = "\n;\n".join([resources, *(files[path] for path in paths), files[entry + ".js"]])
    for path in set(scripts["rules"] + scripts["view"] + [p for paths in locales.values() for p in paths]):
        files.pop(path, None)

# The filesystem reader is shared by SDK adopt/compile and collection builds.
# It reads guest text as data and never imports/evaluates authored JavaScript.
ISOLATED_MARKERS = {
    'rules.js': '// PlayRoom isolated-v1: rules execute only in the guest VM.\n',
    'view.js': '// PlayRoom isolated-v1: presentation uses the trusted scene renderer.\n',
    'styles.css': '/* PlayRoom isolated-v1: styles belong to the trusted scene renderer. */\n',
}
ISOLATED_SOUNDS_MARKER = '// PlayRoom isolated-v1: sound metadata executes only in the guest VM.\n'
MAX_SOURCE_BYTES = 12 * 1024 * 1024
MAX_RESOURCE_BYTES = 2_000_000
MAX_SDK_FILES = 512



def validate_animation(value):
    """The SDK animation vocabulary; arbitrary config JSON is a separate port."""
    def number(n):
        return type(n) in (int, float) and -float('inf') < n < float('inf')
    if not isinstance(value, dict) or not number_equals(value.get('contractVersion'), 1) or not isinstance(value.get('frames'), list) or not 1 <= len(value['frames']) <= 1000:
        raise ValueError('SDK_ANIMATION_INVALID')
    previous = -1
    for frame in value['frames']:
        if not isinstance(frame, dict) or not number(frame.get('time')) or not 0 <= frame['time'] <= 10000 or frame['time'] < previous or not isinstance(frame.get('values'), dict):
            raise ValueError('SDK_ANIMATION_INVALID')
        previous = frame['time']
        for key, n in frame['values'].items():
            if key not in {'x', 'y', 'rotation', 'scale', 'opacity'} or not number(n) or abs(n) > 10000 or key == 'opacity' and not 0 <= n <= 1 or key == 'scale' and not 0 <= n <= 20:
                raise ValueError('SDK_ANIMATION_INVALID')


def _resource_identity(value):
    """Tagged JSON with JS binary64 numbers and UTF-16 key ordering."""
    if value is None:
        return ['null']
    if isinstance(value, bool):
        return ['boolean', value]
    if isinstance(value, (int, float)):
        try:
            numeric = float(value)
        except OverflowError as error:
            raise ValueError('SDK_JSON_INVALID') from error
        if not math.isfinite(numeric):
            raise ValueError('SDK_JSON_INVALID')
        return ['number', struct.pack('>d', numeric if numeric else 0.0).hex()]
    if isinstance(value, str):
        return ['string', value]
    if isinstance(value, list):
        return ['array', [_resource_identity(item) for item in value]]
    if isinstance(value, dict):
        return ['object', [[key, _resource_identity(value[key])] for key in sorted(value, key=lambda key: key.encode('utf-16-be', errors='surrogatepass'))]]
    raise ValueError('SDK_JSON_INVALID')


def isolated_source_hash(payload):
    value = {key: payload[key] for key in ('manifest', 'descriptor', 'catalogs')}
    digest = hashlib.sha256(json.dumps(value, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode('utf-8', errors='backslashreplace'))
    for kind in ('dependencies', 'rules', 'helpers', 'presentation', 'types', 'support'):
        for row in payload['sources'].get(kind, []):
            digest.update((row['file'] + '\0' + row['source']).encode('utf-8'))
    identity = {'resourceClosure': payload.get('resourceClosure', {}),
                'assets': [{key: value for key, value in row.items() if key != 'data'} for row in payload.get('assets', [])],
                'providers': payload['sources'].get('providers', [])}
    # Keep the v1 identity of closures that fit before the host budget increased.
    closure = identity['resourceClosure']
    budget = closure.get('budget', {})
    if budget.get('maxAssets') == MAX_SDK_FILES and len(identity['assets']) <= 256:
        identity['resourceClosure'] = {**closure, 'budget': {**budget, 'maxAssets': 256}}
    digest.update(('\0resources-v1\0' + json.dumps(_resource_identity(identity), ensure_ascii=False, separators=(',', ':'), allow_nan=False)).encode('utf-8', errors='backslashreplace'))
    return digest.hexdigest()


def _sdk_support_names(descriptor, manifest, sources):
    # Older projects declare support in the view list. Loading and final
    # bundle validation must derive the same ordered list, including sounds.
    if 'support' in descriptor:
        return descriptor['support']
    loaded = {row['file'] for kind in ('dependencies', 'rules', 'helpers', 'presentation', 'types')
              for row in sources[kind]}
    names = [name for name in manifest.get('sourceModules', {}).get('view', []) if name not in loaded]
    if manifest.get('sounds'):
        names.append('sounds.js')
    return names


def _asset_item_selections(descriptor):
    selections = descriptor.get('assetItems', {})
    if not isinstance(selections, dict) or len(selections) > MAX_SDK_FILES:
        raise ValueError('SDK_ASSET_ITEMS_INVALID: sdk/project.json')
    result = {}
    for name, items in selections.items():
        if (not re.fullmatch(r'[a-z][a-z0-9-]*', name) or not isinstance(items, list)
                or len(items) > MAX_SDK_FILES or any(not isinstance(item, str) or not item for item in items)):
            raise ValueError('SDK_ASSET_ITEMS_INVALID: sdk/project.json (' + name + ')')
        requested = set(items)
        if len(requested) != len(items):
            raise ValueError('SDK_ASSET_ITEMS_INVALID: sdk/project.json (' + name + ')')
        result[name] = requested
    return result


def isolated_source_payload(pack, shared=None, *, source_manifest=None):
    """Complete source/asset closure. Additional presentation remains inert data."""
    pack = Path(pack).resolve(strict=True)
    shared = Path(shared).resolve(strict=True) if shared else Path(__file__).resolve().parent
    manifest, settings_file = read_source_manifest(pack, source_manifest=source_manifest)
    source_modules = manifest.get('sourceModules', {})
    descriptor = parse_json(local_file(pack, 'sdk/project.json').read_text(encoding='utf-8'))
    if not number_equals(descriptor.get('contractVersion'), 1):
        raise ValueError('SDK_DESCRIPTOR_REQUIRED')
    item_selections = _asset_item_selections(descriptor)
    for field in ('rules', 'helpers', 'support', 'presentation'):
        if field not in descriptor and field in ('helpers', 'support'):
            continue
        names = descriptor.get(field)
        if (not isinstance(names, list) or len(names) > MAX_SDK_FILES
                or any(not isinstance(name, str) or not name.endswith('.js') for name in names)
                or len(set(names)) != len(names)):
            raise ValueError(f'SDK_MODULES_INVALID: sdk/project.json ({field})')
    dependencies = []
    for name in manifest.get('sharedDomain', []):
        dependencies += _sdk_scripts(shared, ['domain/' + name + '.js'], 'shared/')
    sources = {'dependencies': dependencies,
               'rules': _sdk_scripts(pack, descriptor.get('rules')),
               'helpers': _sdk_scripts(pack, descriptor.get('helpers', [])),
               'presentation': _sdk_scripts(pack, descriptor.get('presentation'), shared_presentation=shared),
               'types': _sdk_scripts(pack, descriptor.get('types', []), suffix='.d.ts')}
    if (any(not row['file'].startswith(('presentation/', 'shared/presentation/')) for row in sources['presentation'])
            or any(not row['file'].startswith('domain/') for row in sources['helpers'])):
        raise ValueError('SDK_MODULES_INVALID')
    catalogs = source_catalogs(pack, manifest)
    validate_manifest(runtime_manifest(resolve_pack_text(manifest, catalogs, fallback=manifest.get('defaultLanguage', 'ru'))), pack.name)
    support_names = _sdk_support_names(descriptor, manifest, sources)
    support = []
    for row in _sdk_scripts(pack, support_names):
        name = row['file']
        role = 'tutorial' if name.endswith('/tutorial.js') else 'illustrations' if name.endswith('/rule-illustrations.js') else 'sounds' if name == 'sounds.js' else 'presentation-support'
        support.append({**row, 'role': role})
    sources['support'] = support
    source_bytes = sum(len(row['source'].encode('utf-8')) for rows in sources.values() for row in rows)
    if source_bytes > MAX_SOURCE_BYTES:
        raise ValueError('SDK_SOURCE_LIMIT')
    provenance = parse_json(local_file(pack, 'sdk/assets.json').read_text(encoding='utf-8')) if (pack / 'sdk/assets.json').exists() else {}
    assets, providers, data_files, asset_packs, documentation = [], [], [], [], []
    seen = set()
    def add_resource(root, relative, name):
        if name in seen or (root == pack and relative == settings_file):
            return
        seen.add(name)
        file = local_file(root, relative)
        content = file.read_bytes()
        suffix = file.suffix.lower()
        if suffix in {'.js', '.css'}:
            providers.append({'file': name, 'source': content.decode('utf-8'), 'role': 'asset-provider' if suffix == '.js' else 'asset-style'})
            return
        if suffix == '.json' and not (root == pack and relative.startswith('assets/')):
            # Catalog/config JSON is data, not the animation-only asset API.
            data_files.append({'file': name, 'value': parse_json(content.decode('utf-8'))})
            return
        if suffix in {'.md', '.txt'}:
            documentation.append(name)
            return  # Authoring documentation and masters stay in the source archive.
        mime = 'audio/wav' if suffix == '.wav' else mimetypes.guess_type(file.name)[0] or 'application/octet-stream'
        maximum = 64_000 if suffix in {'.svg', '.json'} else 128_000 if mime.startswith('audio/') else 512_000
        if not (mime.startswith('image/') or mime.startswith('audio/') or suffix == '.json' and mime == 'application/json') or len(content) > maximum:
            raise ValueError('SDK_ASSET_SIZE_OR_FORMAT: ' + name)
        if provenance.get(relative, {}).get('sha256') not in (None, hashlib.sha256(content).hexdigest()):
            raise ValueError('SDK_ASSET_CHANGED: ' + name)
        if suffix == '.json':
            validate_animation(parse_json(content.decode('utf-8')))
        assets.append({'file': name, 'sha256': hashlib.sha256(content).hexdigest(), 'mime': mime,
                       'data': base64.b64encode(content).decode('ascii'), 'bytes': len(content),
                       'provenance': provenance.get(relative, {'source': 'Existing source resource: ' + relative})})
    for folder in ('assets', 'config'):
        if (pack / folder).is_symlink():
            raise ValueError('SDK_SYMLINK_DENIED')
        if (pack / folder).exists():
            for file in sorted((pack / folder).rglob('*')):
                if file.is_file():
                    name = file.relative_to(pack).as_posix()
                    add_resource(pack, name, name)
    for name in manifest.get('sharedAssets', []):
        add_resource(shared, 'assets/' + name, 'assets/shared/' + name)
    included, visiting = {}, set()
    def include_asset_pack(name, version=None):
        if not isinstance(name, str) or not re.fullmatch(r'[a-z][a-z0-9-]*', name):
            raise ValueError('SDK_ASSET_PACK_INVALID')
        if name in visiting:
            raise ValueError('SDK_ASSET_PACK_CYCLE')
        if name in included:
            if version is not None and included[name] != version:
                raise ValueError('SDK_ASSET_PACK_VERSION')
            return
        root = shared / 'asset-packs' / name
        spec = parse_json(local_file(root, 'manifest.json').read_text(encoding='utf-8'))
        if spec.get('format') != 'playroom-asset-pack' or spec.get('id') != name or spec.get('formatVersion') != 1 or not SEMVER.fullmatch(spec.get('version', '')) or version is not None and spec['version'] != version:
            raise ValueError('SDK_ASSET_PACK_INVALID')
        visiting.add(name)
        for dep in spec.get('dependencies', []):
            include_asset_pack(dep['id'], dep['version'])
        visiting.remove(name)
        included[name] = spec['version']
        prefix = 'assets/shared-packs/' + name + '/'
        row = {'manifest': spec, 'prefix': prefix}
        if name in item_selections:
            # Keep explicit files and dependency contracts. Only the catalog's
            # item artwork is narrowed by the author's project-wide selection.
            items = spec.get('items', [])
            if not isinstance(items, list):
                raise ValueError('SDK_ASSET_PACK_INVALID')
            requested = item_selections[name]
            retained = [item for item in items if isinstance(item, dict) and item.get('id') in requested]
            if len(retained) != len(requested) or len({item['id'] for item in retained}) != len(requested):
                raise ValueError('SDK_ASSET_ITEM_UNKNOWN: ' + name)
            spec = {**spec, 'items': retained}
            row = {**row, 'manifest': spec, 'availableItems': len(items)}
        asset_packs.append(row)
        for filename in dict.fromkeys([*spec.get('files', []), *spec.get('scripts', []), *spec.get('styles', []), *(item['file'] for item in spec.get('items', []) if 'file' in item)]):
            add_resource(root, filename, prefix + filename)
    for name in manifest.get('sharedAssetPacks', []):
        include_asset_pack(name)
    for name in item_selections:
        if name not in included:
            raise ValueError('SDK_ASSET_ITEMS_PACK_UNUSED: ' + name)
    if len(assets) > MAX_SDK_FILES or sum(item['bytes'] for item in assets) > MAX_RESOURCE_BYTES:
        raise ValueError('SDK_ASSET_TOTAL_LIMIT')
    core_source_bytes = source_bytes
    sources['providers'] = providers
    source_bytes = sum(len(row['source'].encode('utf-8')) for rows in sources.values() for row in rows)
    if source_bytes > MAX_SOURCE_BYTES:
        raise ValueError('SDK_SOURCE_LIMIT')
    closure = {'sourceBytes': source_bytes, 'assetPacks': asset_packs, 'data': data_files, 'documentation': documentation,
               'budget': {'assetBytes': sum(item['bytes'] for item in assets), 'assetCount': len(assets),
                          'maxAssetBytes': MAX_RESOURCE_BYTES, 'maxAssets': MAX_SDK_FILES}}
    books = {}
    for locale, name in source_modules.get('rulebooks', {}).items():
        books[locale] = compile_rulebook_markdown(local_file(pack, name).read_text(encoding='utf-8'))
    if books:
        closure['rulebooks'] = books
    result = {'format': 'playroom-sdk-source', 'contractVersion': 1, 'manifest': manifest,
              'descriptor': descriptor, 'catalogs': catalogs, 'sources': sources,
              'assets': assets, 'resourceClosure': closure, 'sourceBytes': core_source_bytes}
    result['sourceHash'] = isolated_source_hash(result)
    return result


def validate_isolated_payload(payload, manifest):
    if (not isinstance(payload, dict) or payload.get('format') != 'playroom-sdk-source'
            or not number_equals(payload.get('contractVersion'), 1) or payload.get('manifest') != manifest):
        raise ValueError('SDK_ISOLATED_PAYLOAD_INVALID')
    descriptor, sources = payload.get('descriptor'), payload.get('sources')
    if not isinstance(descriptor, dict) or not number_equals(descriptor.get('contractVersion'), 1) or not isinstance(sources, dict):
        raise ValueError('SDK_ISOLATED_DESCRIPTOR_INVALID')
    _asset_item_selections(descriptor)
    if not {'dependencies', 'rules', 'helpers', 'presentation', 'types'} <= set(sources):
        raise ValueError('SDK_ISOLATED_SOURCES_INVALID')
    if set(sources) - {'dependencies', 'rules', 'helpers', 'presentation', 'types', 'support', 'providers'}:
        raise ValueError('SDK_ISOLATED_SOURCES_INVALID')
    source_bytes = 0
    for kind, rows in sources.items():
        if not isinstance(rows, list) or len(rows) > MAX_SDK_FILES:
            raise ValueError('SDK_MODULES_INVALID')
        paths = set()
        for row in rows:
            if not isinstance(row, dict) or not path_ok(row.get('file')) or row['file'] in paths or not isinstance(row.get('source'), str):
                raise ValueError('SDK_MODULES_INVALID')
            paths.add(row['file'])
            length = len(row['source'].encode('utf-8'))
            if length > 4 * 1024 * 1024:
                raise ValueError('SDK_FILE_LIMIT')
            source_bytes += length
        if kind in {'rules', 'helpers', 'presentation', 'types'} and [row['file'] for row in rows] != descriptor.get(kind, []):
            raise ValueError('SDK_DESCRIPTOR_SOURCE_MISMATCH')
    expected_support = _sdk_support_names(descriptor, manifest, sources)
    if [row['file'] for row in sources.get('support', [])] != expected_support:
        raise ValueError('SDK_DESCRIPTOR_SOURCE_MISMATCH')
    if source_bytes > MAX_SOURCE_BYTES:
        raise ValueError('SDK_SOURCE_LIMIT')
    catalogs = payload.get('catalogs')
    if not isinstance(catalogs, dict) or any(not isinstance(catalog, dict) or any(not isinstance(value, str) for value in catalog.values()) for catalog in catalogs.values()):
        raise ValueError('SDK_LOCALES_INVALID')
    if payload.get('sourceHash') != isolated_source_hash(payload):
        raise ValueError('SDK_ISOLATED_SOURCE_HASH')
    assets = payload.get('assets', [])
    if not isinstance(assets, list) or len(assets) > MAX_SDK_FILES:
        raise ValueError('SDK_ASSET_TOTAL_LIMIT')
    total, names = 0, set()
    for item in assets:
        name = item.get('file')
        if not path_ok(name) or name in names or not isinstance(item.get('mime'), str):
            raise ValueError('SDK_ASSET_PATH')
        names.add(name)
        try:
            raw = base64.b64decode(item['data'], validate=True)
        except (ValueError, TypeError) as error:
            raise ValueError('SDK_ASSET_DATA') from error
        if len(raw) != item['bytes'] or hashlib.sha256(raw).hexdigest() != item['sha256']:
            raise ValueError('SDK_ASSET_HASH')
        maximum = 64_000 if name.endswith(('.svg', '.json')) else 128_000 if item['mime'].startswith('audio/') else 512_000
        if len(raw) > maximum or not (item['mime'].startswith('image/') or item['mime'].startswith('audio/') or name.endswith('.json') and item['mime'] == 'application/json'):
            raise ValueError('SDK_ASSET_SIZE_OR_FORMAT')
        if name.endswith('.json'): validate_animation(parse_json(raw.decode('utf-8')))
        total += len(raw)
    if total > MAX_RESOURCE_BYTES:
        raise ValueError('SDK_ASSET_TOTAL_LIMIT')
    return payload


def runtime_manifest(manifest):
    """Decode one public settings block for the existing runtime ports."""
    if not isinstance(manifest, dict):
        return manifest
    result = dict(manifest)
    block = manifest.get('settings', [])
    explicit = 'parameter-groups-v1' in manifest.get('sdkFeatures', [])
    if explicit != (isinstance(block, dict) and 'standardGroups' in block):
        raise ValueError('PACK_SETTINGS_GROUP_INVALID')
    if isinstance(block, dict):
        expected = {'fields', 'groups', 'standardGroups'} if explicit else {'fields', 'groups'}
        if set(block) != expected or not isinstance(block['fields'], list) or not isinstance(block['groups'], list):
            raise ValueError('PACK_SETTINGS_INVALID')
        fields = block['fields']
        keys = [field.get('key') for field in fields if isinstance(field, dict)]
        if len(keys) != len(fields) or len(keys) != len(set(keys)) or len(keys) > 64:
            raise ValueError('PACK_SETTINGS_INVALID')
        for field in fields:
            if field.get('kind') not in ('preset', 'option', 'standard') or field.get('control') not in ('slider', 'select') or field.get('valueType') not in ('string', 'boolean', 'integer', 'number') or any(key in field for key in ('min', 'max', 'step')):
                raise ValueError('PACK_SETTINGS_INVALID')
            if 'multiple' in field and (field['multiple'] is not True or field['kind'] != 'option' or field['valueType'] != 'string'
                    or any(not isinstance(option, dict) or not isinstance(option.get('value'), str) or not option['value'] or ',' in option['value'] for option in field.get('options', []))):
                raise ValueError('PACK_SETTINGS_INVALID')
            normalized = parameter_field(field, field['kind'])
            if normalized['valueType'] != field['valueType']:
                raise ValueError('PACK_SETTINGS_INVALID')
        used = set()
        def claim(references, allowed):
            if not isinstance(references, list) or any(not isinstance(key, str) or key not in allowed or key in used for key in references) or len(references) != len(set(references)):
                raise ValueError('PACK_SETTINGS_GROUP_INVALID')
            used.update(references)
        if explicit:
            standard = block['standardGroups']
            if not isinstance(standard, dict) or set(standard) != {'order', 'parameters', 'ending'} or any(key in ('firstPlayerMode', 'seatOrder', 'seriesFormat') for key in keys):
                raise ValueError('PACK_SETTINGS_GROUP_INVALID')
            claim(standard['order'], ['firstPlayerMode', 'seatOrder'])
            if manifest.get('capabilities', {}).get('firstPlayer') is False and 'firstPlayerMode' in used:
                raise ValueError('PACK_SETTINGS_GROUP_INVALID')
            claim(standard['parameters'], keys)
            options = [key for key in keys if key != 'preset']
            claim(standard['ending'], options + ([] if manifest.get('matchSeries') is False else ['seriesFormat']))
            ids = set(standard)
            for group in block['groups']:
                if not isinstance(group, dict) or set(group) != {'id', 'label', 'fields'} or not isinstance(group['id'], str) or not re.fullmatch(r'[a-z][a-z0-9-]{0,31}', group['id']) or group['id'] in ids or not (isinstance(group['label'], dict) or isinstance(group['label'], str) and group['label'].strip()):
                    raise ValueError('PACK_SETTINGS_GROUP_INVALID')
                ids.add(group['id'])
                claim(group['fields'], options)
            if any(key not in used for key in keys):
                raise ValueError('PACK_SETTINGS_GROUP_INVALID')
            result['standardRuleGroups'] = standard
            result['ruleGroups'] = block['groups']
        else:
            for group in block['groups']:
                if not isinstance(group, dict) or group.get('placement') not in ('main', 'end'):
                    raise ValueError('PACK_SETTINGS_GROUP_INVALID')
                claim(group.get('fields'), keys)
            result['ruleGroups'] = [{**{key: value for key, value in group.items() if key != 'placement'}, **({'end': True} if group.get('placement') == 'end' else {})} for group in block['groups']]
    else:
        fields = block
    if not isinstance(fields, list):
        return result
    presets = [field for field in fields if isinstance(field, dict) and field.get('kind') == 'preset']
    if presets:
        if len(presets) != 1 or presets[0].get('key') != 'preset' or 'presetSetting' in manifest:
            raise ValueError('PACK_SETTINGS_INVALID')
        result['presetSetting'] = {key: value for key, value in presets[0].items() if key not in ('key', 'kind', 'valueType')}
    result['settings'] = [{key: value for key, value in field.items() if key not in ('kind', 'valueType')}
                          for field in fields if field not in presets]
    result['settings'] = [expanded_parameter(field) for field in result['settings']]
    if 'presetSetting' in result: result['presetSetting'] = expanded_parameter(result['presetSetting'])
    return result


def parameter_field(field, kind='option', default=None):
    """One representation for enums, discrete sliders and bounded ranges."""
    field = dict(field)
    options = parameter_options(field)
    if not options and all(key in field for key in ('min', 'max')):
        lo, hi, step = field['min'], field['max'], field.get('step', 1)
        if any(isinstance(n, bool) or not isinstance(n, int) for n in (lo, hi, step)) or step <= 0 or hi < lo or (hi - lo) // step > 255:
            raise ValueError('PACK_SETTINGS_INVALID')
        options = [{'value': value} for value in range(lo, hi + 1, step)]
    if not isinstance(options, list) or not options or len(options) > 256:
        raise ValueError('PACK_SETTINGS_INVALID')
    value = field.get('default', default)
    def value_type(item):
        return 'boolean' if isinstance(item, bool) else 'integer' if isinstance(item, int) else 'number' if isinstance(item, float) else 'string' if isinstance(item, str) else None
    value_kind = value_type(value)
    if 'unit' in field and (field['unit'] not in ('s','min','h') or any(isinstance(option.get('value'), bool) or not isinstance(option.get('value'), (str,int,float)) or not re.fullmatch(r'-?\d+(?:\.\d+)?', str(option['value'])) for option in options)):
        raise ValueError('PACK_SETTINGS_UNIT_INVALID')
    if value_kind is None or any(not isinstance(option, dict) or value_type(option.get('value')) != value_kind for option in options):
        raise ValueError('PACK_SETTINGS_INVALID')
    defaults = value.split(',') if field.get('multiple') and isinstance(value, str) else [value]
    if not all(any(type(option['value']) is type(item) and option['value'] == item for option in options) for item in defaults):
        raise ValueError('PACK_SETTINGS_DEFAULT_INVALID')
    normalized = {**{key: item for key, item in field.items() if key not in ('min', 'max', 'step')},
                  'kind': kind, 'valueType': value_kind, 'control': field.get('control', 'select'), 'default': value}
    if 'range' not in normalized: normalized['options'] = options
    return normalized


def distribution_manifest(manifest, default_preset=None):
    result = runtime_manifest(manifest)
    fields = []
    if 'presetSetting' in result:
        preset = result.pop('presetSetting')
        values = [option['value'] for option in preset.get('options', [])]
        default_preset = default_preset if default_preset in values else 'classic' if 'classic' in values else values[0] if values else None
        fields.append(compact_parameter(parameter_field({'key': 'preset', **preset}, 'preset', default_preset)))
    for field in result.get('settings', []):
        fields.append(compact_parameter(parameter_field(field, 'standard' if field.get('key') in ('firstPlayerMode', 'seatOrder', 'endMode') else 'option')))
    keys = [field['key'] for field in fields]
    if len(keys) != len(set(keys)) or len(keys) > 64:
        raise ValueError('PACK_SETTINGS_INVALID')
    if 'standardRuleGroups' in result:
        result['settings'] = {'fields': fields, 'groups': result.pop('ruleGroups'), 'standardGroups': result.pop('standardRuleGroups')}
        return result
    groups, used = [], set()
    for group in result.pop('ruleGroups', []):
        references = group.get('fields')
        if not isinstance(references, list) or len(references) != len(set(references)) or any(key not in keys or key in used for key in references):
            raise ValueError('PACK_SETTINGS_GROUP_INVALID')
        used.update(references)
        groups.append({**{key: value for key, value in group.items() if key != 'end'}, 'placement': 'end' if group.get('end') else 'main'})
    remaining = [field['key'] for field in fields if field['kind'] != 'preset' and field.get('presentation') != 'mode' and field['key'] not in used]
    if remaining:
        groups.append({'label': {'common':'game-options'}, 'fields': remaining, 'placement': 'main'})
    result['settings'] = {'fields': fields, 'groups': groups}
    return result


def distribution_metadata(value, production=True, catalogs=None, language="ru"):
    """Compact installable metadata; full author history stays in source files."""
    if isinstance(value, list):
        return [distribution_metadata(item, production, catalogs, language) for item in value]
    if not isinstance(value, dict):
        return value
    result = {key: distribution_metadata(item, production, catalogs, language) for key, item in value.items()}
    version = value.get('version')
    if isinstance(version, str) and isinstance(value.get('releases'), list):
        current = next((item for item in value['releases']
                        if isinstance(item, dict) and item.get('version') == version), None)
        changes, remaining = [], 320
        if current and (not production or '-' not in version.split('+', 1)[0]):
            for text in current.get('changes', []):
                reference = text if isinstance(text, dict) and ('key' in text or 'common' in text) else None
                if reference:
                    text = resolve_pack_text(reference, catalogs or {}, language, language)
                if not isinstance(text, str) or not text.strip():
                    continue
                text = ' '.join(text.split())
                limit = min(160, remaining)
                if len(text) > limit:
                    text = text[:limit - 1].rsplit(' ', 1)[0].rstrip() + '…'
                if reference and 'key' in reference:
                    catalogs[language][reference['key']] = text
                changes.append(reference or text)
                remaining -= len(text)
                if len(changes) == 3 or remaining < 16:
                    break
        result['releases'] = [{'version': version, 'changes': changes}] if changes else []
    return result


def isolated_distribution(payload):
    return _distribution["build_distribution"](
        payload, metadata=distribution_metadata, manifest_for_distribution=distribution_manifest,
        collect_text=collect_pack_text, hash_source=isolated_source_hash,
        rulebook_text_fields=RULEBOOK_TEXT_FIELDS, markers=ISOLATED_MARKERS,
        sounds_marker=ISOLATED_SOUNDS_MARKER,
    )


def build_isolated_pack(pack, shared=None, *, source_manifest=None):
    payload = isolated_source_payload(pack, shared, source_manifest=source_manifest)
    return validate_bundle(isolated_distribution(payload), pack.name)


def build_pack(pack, shared=None):
    pack = Path(pack)
    spec = parse_json(local_file(pack, "manifest.json").read_text(encoding="utf-8"))
    if spec.get("execution") == "isolated-v1":
        return build_isolated_pack(pack, shared)

    shared = Path(shared) if shared else Path(__file__).resolve().parent
    manifest = read_manifest(pack)
    settings_file = spec.get('settings')
    if not isinstance(settings_file, str):
        settings_file = spec.get('sourceModules', {}).get('settings')
    files = {}
    for path in pack_files(pack, manifest):
        name = path.relative_to(pack).as_posix()
        if name == settings_file:
            continue
        if path.suffix.lower() in TEXT_EXTENSIONS:
            value = path.read_text(encoding="utf-8")
        else:
            mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
            value = f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")
        files[name] = value
    modules = manifest.get("sharedDomain", [])
    if modules:
        domain = shared / "domain"
        sources = [local_file(domain, name + ".js").read_text(encoding="utf-8") for name in modules]
        files["rules.js"] = "\n".join([*sources, files["rules.js"]])
        files["view.js"] = "\n".join([*sources, files["view.js"]])
    if manifest.get("sharedUi"):
        files["view.js"] = (shared / "components/vector-art.js").read_text(encoding="utf-8") + "\n" + (shared / "components/round-token.js").read_text(encoding="utf-8") + "\n" + (shared / "components/game-components.js").read_text(encoding="utf-8") + "\n" + (shared / "view-kit.js").read_text(encoding="utf-8") + "\n" + files["view.js"]
        files["styles.css"] = (shared / "view-kit.css").read_text(encoding="utf-8") + "\n" + files["styles.css"]
        for name in manifest.get("sharedAssets", []):
            if not re.fullmatch(r"[a-z][a-z0-9-]*\.svg", name):
                raise ValueError(f"Некорректное имя общего ресурса: {name}")
            files[f"assets/shared/{name}"] = local_file(shared, f"assets/{name}").read_text(encoding="utf-8")
    asset_scripts = []
    asset_styles = []
    included = {}
    visiting = set()
    def include_asset_pack(name, version=None):
        if name in visiting:
            raise ValueError("Cyclic asset pack dependency")
        if name in included:
            if version is not None and included[name] != version:
                raise ValueError("Asset pack dependency version mismatch")
            return
        if not re.fullmatch(r"[a-z][a-z0-9-]*", name):
            raise ValueError("Invalid asset pack ID")
        root = shared / "asset-packs" / name
        spec = parse_json(local_file(root, "manifest.json").read_text(encoding="utf-8"))
        if spec.get("format") != "playroom-asset-pack" or spec.get("id") != name:
            raise ValueError("Invalid asset pack manifest")
        if spec.get("formatVersion") != 1 or not SEMVER.fullmatch(spec.get("version", "")):
            raise ValueError("Invalid asset pack version")
        if version is not None and spec["version"] != version:
            raise ValueError("Asset pack dependency version mismatch")
        visiting.add(name)
        for dependency in spec.get("dependencies", []):
            include_asset_pack(dependency["id"], dependency["version"])
        visiting.remove(name)
        included[name] = spec["version"]
        compiled_resources = set(spec.get("scripts", [])) | set(spec.get("styles", []))
        for filename in spec.get("files", []):
            if filename in compiled_resources:
                continue  # The executable copy lives in view.js/styles.css.
            path = local_file(root, filename)
            data = path.read_bytes()
            files["assets/shared-packs/" + name + "/" + filename] = data.decode("utf-8") if path.suffix in TEXT_EXTENSIONS else "data:" + (mimetypes.guess_type(path.name)[0] or "application/octet-stream") + ";base64," + base64.b64encode(data).decode("ascii")
        for script in spec.get("scripts", []):
            asset_scripts.append(local_file(root, script).read_text(encoding="utf-8"))
        for style in spec.get("styles", []):
            asset_styles.append(local_file(root, style).read_text(encoding="utf-8"))
    for asset_pack in manifest.get("sharedAssetPacks", []):
        include_asset_pack(asset_pack)
    if "sourceModules" in manifest:
        source = manifest.pop("sourceModules")
        bundle_source_modules(files, source, lambda path: local_file(pack, path).read_text(encoding="utf-8"))
    if asset_scripts:
        files["view.js"] = "\n".join([*asset_scripts, files["view.js"]])
    if asset_styles:
        files["styles.css"] = "\n".join([*asset_styles, files["styles.css"]])
    return validate_bundle({"format": "playroom-pack", "formatVersion": 1, "manifest": distribution_metadata(manifest, '-' not in manifest['version'].split('+', 1)[0]), "files": files}, pack.name)
