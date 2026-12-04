"""Manifest validation shared by authoring and installation."""
import json
import math
from pathlib import Path
import re

MAX_SAFE_INTEGER = 9007199254740991
ID = re.compile(r"[a-z][a-z0-9_-]{0,63}", re.ASCII)
SEMVER = re.compile(
    r"(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)"
    r"(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)"
    r"(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?"
    r"(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?", re.ASCII)
ENTRY_POINTS = {"rules": "rules.js", "view": "view.js", "styles": "styles.css"}

def parse_json(text):
    def invalid_constant(value):
        raise ValueError(f"Недопустимое значение JSON: {value}")
    return json.loads(text, parse_constant=invalid_constant)

def path_ok(name):
    return (isinstance(name, str) and len(name) <= 180 and not name.startswith("/") and "\\" not in name
            and all(part not in {"", ".", ".."} and re.fullmatch(r"[A-Za-z0-9_. -]+", part)
                    for part in name.split("/")))

def number_equals(value, expected):
    return type(value) in (int, float) and value == expected

def js_trim(value):
    return value.strip("\u0009\u000a\u000b\u000c\u000d\u0020\u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff")

def validate_parameter_previews(manifest, label):
    """Bounded, public presentation hints; never executable rules or HTML."""
    settings = manifest.get("settings", [])
    preset = manifest.get("presetSetting", {})
    if not isinstance(settings, list) or not isinstance(preset, dict):
        raise ValueError(f"Некорректная иллюстрация параметра: {label}")
    sdk = manifest.get("sdkFeatures", [])
    if (not isinstance(sdk, list) or len(sdk) > 16 or any(not isinstance(f, str) or f not in {"doodling-review-v1", "doodling-scene-v1", "word-cards-v1", "word-pool-ru-v1", "word-pool-ru-v2", "standard-deck-v1", "die-faces-v1", "local-input-v1", "turn-order-v1", "parameter-previews-v2", "parameter-preview-large-counts-v1", "match-series-default-mode-v1", "parameter-stock-back-v1", "parameter-card-shape-v1", "parameter-illustrations-v1", "elemental-deck-v1", "energy-grid-v1", "standard-parameter-ui-v1", "parameter-groups-v1", "arrival-departures-v1", "concurrent-reactions-v1", "player-status-v1", "isolated-execution-v1", "anchored-board-v1", "mixed-inventory-v1", "inventory-views-v1", "inventory-slots-v1", "zone-surfaces-v1", "anchored-orientation-v1", "transport-modes-v1"} for f in sdk) or len(set(sdk)) != len(sdk) or {"word-pool-ru-v1", "word-pool-ru-v2"}.issubset(sdk)):
        raise ValueError(f"Неподдерживаемая возможность SDK: {label}")
    capabilities = manifest.get("capabilities") or {}
    transport_modes = capabilities.get("transportModes") if isinstance(capabilities, dict) else None
    if isinstance(capabilities, dict) and "transportModes" in capabilities and (
        not isinstance(transport_modes, list) or not transport_modes
        or any(mode not in ("hotseat", "network", "online") for mode in transport_modes)
        or len(set(transport_modes)) != len(transport_modes)
        or "transport-modes-v1" not in sdk
    ):
        raise ValueError(f"Некорректные capabilities.transportModes: {label}")
    if any(isinstance(f, dict) and (f.get("presentation") == "mode" or "inactiveWhen" in f or "inactivePresentation" in f) for f in settings) and "parameter-previews-v2" not in sdk:
        raise ValueError(f"Требуется SDK parameter-previews-v2: {label}")
    fields = {f.get("key"): f for f in settings if isinstance(f, dict) and isinstance(f.get("key"), str)}
    quantities = {"cards", "dice", "health", "lives"}
    symbols = {"undo", "first", "people", "shuffle", "rules", "player", "bot", "trophy", "clock", "eye", "eye-off", "hand", "board", "ship", "cards", "dice", "check", "close", "play", "pause", "history", "stop", "grid", "teams", "shield", "sword", "refresh", "star", "pieces", "solitaire", "lock", "unlock", "image", "mic", "chat", "word-length", "infinity", "attempt-count", "difficulty-low", "difficulty-medium", "difficulty-high"}
    def invalid():
        raise ValueError(f"Некорректная иллюстрация параметра: {label}")
    maximum_preview_count = 128 if "parameter-preview-large-counts-v1" in sdk else 100

    def count(value):
        return type(value) in (int, float) and 0 <= value <= maximum_preview_count and int(value) == value
    def text(value, maximum):
        return isinstance(value, str) and bool(js_trim(value)) and len(value.encode("utf-16-le", "surrogatepass")) // 2 <= maximum
    def common_preview(preview, inherited=None, partial=False):
        resolved = {**(inherited or {}), **preview}
        kind = resolved.get("kind")
        allowed = {"declaration": {"kind", "actor", "label"}, "symbol": {"kind", "icon"}, "illustrations": {"kind", "ids"}}[kind]
        if not set(preview) <= allowed:
            invalid()
        if kind == "declaration":
            if ((not partial or "actor" in resolved) and resolved.get("actor") not in ("human", "bot")
                    or (not partial or "label" in resolved) and not text(resolved.get("label"), 24)):
                invalid()
        elif kind == "illustrations":
            if "parameter-illustrations-v1" not in sdk:
                invalid()
            if not partial or "ids" in resolved:
                ids = resolved.get("ids")
                if (not isinstance(ids, list) or not 1 <= len(ids) <= 4
                        or any(not isinstance(ident, str) or not re.fullmatch(r"[A-Za-z0-9._-]{1,64}", ident) for ident in ids)):
                    invalid()
        elif kind == "symbol":
            if (not partial or "icon" in resolved) and (not isinstance(resolved.get("icon"), str) or resolved["icon"] not in symbols):
                invalid()
    if sum(isinstance(f, dict) and f.get("presentation") == "mode" for f in settings) > 1:
        invalid()
    for field in [preset, *settings]:
        if not isinstance(field, dict):
            invalid()
        if "presentation" in field and field["presentation"] != "mode":
            invalid()
        parent = field.get("preview")
        if "preview" in field:
            if not isinstance(parent, dict) or not isinstance(parent.get("kind"), str):
                invalid()
            if parent["kind"] in ("declaration", "symbol", "illustrations"):
                common_preview(parent, partial=True)
            elif not set(parent) <= {"kind", "backFrom", "shape"} or parent["kind"] not in quantities:
                invalid()
            if "shape" in parent and (parent["kind"] != "cards" or parent["shape"] not in ("portrait", "square")
                                      or "parameter-card-shape-v1" not in sdk):
                raise ValueError("Invalid settings card preview shape")
            if "backFrom" in parent:
                back = parent["backFrom"]
                if (parent["kind"] != "cards" or "parameter-stock-back-v1" not in sdk
                        or not isinstance(back, dict) or set(back) != {"field", "values"}
                        or not isinstance(back["field"], str) or back["field"] not in fields):
                    invalid()
                values = back["values"]
                ids = {str(o.get("value")) for o in fields[back["field"]].get("options", []) if isinstance(o, dict)}
                if not isinstance(values, dict) or not 1 <= len(values) <= 16 or any(
                        key not in ids or not path_ok(path) or not path.startswith("assets/") or not path.endswith(".svg")
                        for key, path in values.items()):
                    invalid()
        options = field.get("options", [])
        if not isinstance(options, list) or field.get("presentation") == "mode" and not options:
            invalid()
        if "inactiveWhen" in field or "inactivePresentation" in field:
            condition, inactive = field.get("inactiveWhen"), field.get("inactivePresentation")
            if (not isinstance(condition, dict) or not 1 <= len(condition) <= 16
                    or any(not isinstance(key, str) or key not in fields
                        or (value not in {str(o.get("value")) for o in fields[key].get("options", []) if isinstance(o, dict)}
                            if isinstance(value, str) else not isinstance(value, dict) or set(value) != {"count"}
                            or fields[key].get("multiple") is not True or type(value["count"]) is not int
                            or not 1 <= value["count"] <= len(fields[key].get("options", [])))
                        for key, value in condition.items())
                    or not isinstance(inactive, dict) or not {"preview", "description"} <= set(inactive) <= {"preview", "description", "value"}
                    or "value" in inactive and (field.get("multiple") is True or not any(
                        isinstance(option, dict) and type(option.get("value")) is type(inactive["value"])
                        and option["value"] == inactive["value"] for option in options))):
                invalid()
            options = [*options, inactive]
        for option in options:
            if not isinstance(option, dict):
                invalid()
            if "description" in option and not text(option["description"], 360):
                invalid()
            preview = option.get("preview")
            if "preview" not in option:
                if field.get("presentation") == "mode" and not parent:
                    invalid()
                if parent and parent["kind"] in ("declaration", "symbol", "illustrations"):
                    common_preview({}, parent)
                continue
            if not isinstance(preview, dict):
                invalid()
            kind = preview.get("kind", (parent or {}).get("kind"))
            if not isinstance(kind, str):
                invalid()
            if kind in {"fleet", "teams"}:
                key = "pieces" if kind == "fleet" else "teamSizes"
                values = preview.get(key)
                if (field.get("presentation") != "mode" or set(preview) != {"kind", key}
                        or not isinstance(values, list) or not 1 <= len(values) <= (16 if kind == "fleet" else 8)
                        or any(not count(n) or not 1 <= n <= (16 if kind == "fleet" else 32) for n in values)
                        or sum(values) > (100 if kind == "fleet" else 32)):
                    invalid()
            elif kind in ("declaration", "symbol", "illustrations"):
                common_preview(preview, parent)
            elif kind in quantities:
                if (not set(preview) <= {"kind", "count", "countFrom"}
                        or "count" in preview and "countFrom" in preview or "count" in preview and not count(preview["count"])):
                    invalid()
                if "countFrom" in preview:
                    source = preview["countFrom"]
                    if not isinstance(source, dict) or set(source) != {"field", "values"} or not isinstance(source["field"], str) or source["field"] not in fields:
                        invalid()
                    values = source["values"]
                    ids = {str(o.get("value")) for o in fields[source["field"]].get("options", []) if isinstance(o, dict)}
                    if not isinstance(values, dict) or not 1 <= len(values) <= 16 or any(k not in ids or not count(n) for k, n in values.items()):
                        invalid()
            else:
                invalid()

def validate_manifest(manifest, label):
    if not isinstance(manifest, dict):
        raise ValueError(f"Нет manifest: {label}")
    if "matchSeries" in manifest and manifest["matchSeries"] is not False:
        series = manifest["matchSeries"]
        if (not isinstance(series, dict) or set(series) - {"scoreMetric", "defaultTarget", "scoreByRules", "defaultMode", "allowWins"} or "scoreMetric" not in series
                or ("allowWins" in series and not isinstance(series["allowWins"], bool))
                or ("defaultMode" in series and series["defaultMode"] not in ("games", "score"))
                or ("defaultTarget" in series and (type(series["defaultTarget"]) is not int or not 1 <= series["defaultTarget"] <= MAX_SAFE_INTEGER))
                or ("scoreByRules" in series and not isinstance(series["scoreByRules"], bool))
                or not isinstance(series["scoreMetric"], str)
                or not re.fullmatch(r"[a-z][a-z0-9_.-]{0,63}", series["scoreMetric"])):
            raise ValueError(f"Invalid matchSeries.scoreMetric: {label}")
    if "execution" in manifest and manifest["execution"] != "isolated-v1":
        raise ValueError(f"Unsupported pack execution: {label}")
    if manifest.get("execution") == "isolated-v1" and (not isinstance(manifest.get("sdkFeatures"), list) or "isolated-execution-v1" not in manifest["sdkFeatures"]):
        raise ValueError(f"SDK isolated execution feature required: {label}")
    ident, version = manifest.get("id"), manifest.get("version")
    if not isinstance(ident, str) or not ID.fullmatch(ident) or not isinstance(version, str) or not SEMVER.fullmatch(version):
        raise ValueError(f"Некорректные ID/версия пака: {label}")
    if not number_equals(manifest.get("viewApi"), 3):
        raise ValueError(f"Требуется viewApi 3: {label}")
    if "tileTheme" in manifest and manifest["tileTheme"] not in ("green", "coral", "blue", "gold", "violet"):
        raise ValueError(f"Некорректная тема карточки: {label}")
    registry = parse_json(Path(__file__).with_name("tags.json").read_text(encoding="utf-8"))
    known = {item["id"]: item for item in registry["tags"]}
    tags = manifest.get("tags")
    if "tags" in manifest and (not isinstance(tags, list) or not 1 <= len(tags) <= 3
            or any(not isinstance(tag, str) or tag not in known for tag in tags)
            or len(set(tags)) != len(tags) or not any(known[tag]["kind"] == "type" for tag in tags)):
        raise ValueError(f"Некорректные теги пака: {label}")
    modes = manifest.get("playModes")
    if "playModes" in manifest and (not isinstance(modes, list) or not modes or any(
            not isinstance(mode, dict) or not isinstance(mode.get("id"), str)
            or not isinstance(mode.get("teams"), bool) or not isinstance(mode.get("players"), list)
            or not mode["players"] or any(type(n) is not int or not 1 <= n <= 32 for n in mode["players"])
            or len(set(mode["players"])) != len(mode["players"]) for mode in modes)):
        raise ValueError(f"Некорректные составы игроков: {label}")
    families = manifest.get("skinFamilies", [])
    defaults = manifest.get("defaultSkins", {})
    if (not isinstance(families, list) or len(families) > 32 or
            any(not isinstance(family, str) or not ID.fullmatch(family) for family in families) or
            len(set(families)) != len(families) or not isinstance(defaults, dict) or
            any(family not in families or not isinstance(variant, str) or not ID.fullmatch(variant)
                for family, variant in defaults.items())):
        raise ValueError(f"Некорректные скины пака: {label}")
    state = manifest.get("stateVersion")
    if (type(manifest.get("engineApi")) not in (int, float) or manifest.get("engineApi") != 4 or type(state) not in (int, float)
            or not 1 <= state <= MAX_SAFE_INTEGER or int(state) != state):
        raise ValueError(f"Неподдерживаемый API/состояние пака: {label}")
    name = manifest.get("name")
    if not isinstance(name, str) or not js_trim(name) or len(name.encode("utf-16-le", "surrogatepass")) // 2 > 120:
        raise ValueError(f"Нет названия пака или оно длиннее 120 символов: {label}")
    if "shortName" in manifest:
        short_name = manifest["shortName"]
        if (not isinstance(short_name, str) or not js_trim(short_name)
                or len(short_name.encode("utf-16-le", "surrogatepass")) // 2 > 60):
            raise ValueError(f"Неверное короткое название пака: {label}")
    for key, filename in {**ENTRY_POINTS, "sounds": "sounds.js"}.items():
        if key in manifest and manifest[key] != filename:
            raise ValueError(f"Неподдерживаемая точка входа {key}: {label}")
    capabilities = manifest.get("capabilities", {})
    if not isinstance(capabilities, dict) or ("bots" in capabilities and not isinstance(capabilities["bots"], bool)):
        raise ValueError(f"Invalid bot capability: {label}")
    modules = manifest.get("sharedDomain", [])
    if (not isinstance(modules, list) or len(modules) > 16
            or any(not isinstance(name, str) or not re.fullmatch(r"[a-z][a-z0-9-]{0,63}", name) for name in modules)
            or len(set(modules)) != len(modules)):
        raise ValueError(f"Некорректные sharedDomain: {label}")
    if 'estimatedDurationMin' in manifest:
        duration = manifest['estimatedDurationMin']
        if isinstance(duration, list):
            if len(duration) != 2 or any(type(n) not in (int,float) or not math.isfinite(n) or n < 0 for n in duration) or duration[0] > duration[1]: raise ValueError('PACK_DURATION_INVALID')
        elif type(duration) not in (int,float) or not math.isfinite(duration) or duration < 0: raise ValueError('PACK_DURATION_INVALID')
    validate_parameter_previews(manifest, label)
    return manifest
