"""Build-time checks for author-controlled, declarative shipped-pack contracts."""
import math
from pathlib import Path


def validate_contracts(pack, bundle):
    pack = Path(pack)
    manifest = bundle['manifest']
    label = pack.name

    def fail(message):
        raise ValueError(f'{label}: {message}')

    catalogs = bundle.get('lang', {})
    language = manifest.get('defaultLanguage', 'ru')
    catalog = catalogs.get(language)
    if not isinstance(catalog, dict):
        fail(f'missing default locale {language}')

    def nonempty_text(value):
        if isinstance(value, str): return bool(value.strip())
        if isinstance(value, dict):
            if isinstance(value.get('key'), str): return bool(catalog.get(value['key'], '').strip())
            return isinstance(value.get('common'), str) and bool(value['common'].strip())
        return False
    kinds = {'cards', 'dice', 'health', 'lives', 'declaration', 'symbol', 'illustrations', 'fleet', 'teams'}
    text_fields = {'name', 'shortName', 'shortLabel', 'tagline', 'estimatedDuration',
                   'label', 'description', 'help', 'caption', 'title', 'text',
                   'placeholder', 'scoreLabel', 'changes'}

    def references(value, path, display=False):
        if isinstance(value, dict):
            if display and isinstance(value.get('key'), str) and set(value) <= {'key', 'params'}:
                key = value['key']
                if not isinstance(catalog.get(key), str) or not catalog[key].strip():
                    fail(f'{path}: missing or empty {language} translation {key}')
                return
            for name, child in value.items():
                references(child, f'{path}.{name}', name in text_fields)
        elif isinstance(value, list):
            for index, child in enumerate(value):
                references(child, f'{path}[{index}]', display)

    references(manifest, 'manifest')
    for item in bundle.get('sdk', {}).get('resourceClosure', {}).get('data', []):
        references(item.get('value'), f"config {item.get('file', '?')}")
    settings = manifest.get('settings', {})
    if not isinstance(settings, dict):
        fail('declare shipped parameters in settings.fields')
    fields = settings.get('fields', [])
    seen = set()
    for field in fields:
        key = field.get('key')
        if not isinstance(key, str) or not key or key in seen:
            fail(f'invalid or duplicate parameter key {key!r}')
        seen.add(key)
        if 'default' not in field:
            fail(f'parameter {key}: default is required')
        kind = field.get('valueType', 'string')
        def matches(value):
            if kind == 'string': return isinstance(value, str)
            if kind == 'boolean': return isinstance(value, bool)
            if kind == 'integer': return isinstance(value, int) and not isinstance(value, bool)
            if kind == 'number': return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)
            return False
        default = field['default']
        if not matches(default):
            fail(f'parameter {key}: default does not match {kind}')
        values = []
        for option in field.get('options', []):
            value = option.get('value')
            if not matches(value) or value in values:
                fail(f'parameter {key}: invalid or duplicate option {value!r}')
            values.append(value)
        if values and default not in values:
            # Some existing multi-selection fields encode a list as comma-separated IDs.
            parts = default.split(',') if isinstance(default, str) else []
            if not field.get('multiple') or len(parts) < 2 or len(parts) != len(set(parts)) or any(part not in values for part in parts):
                fail(f'parameter {key}: default is not an option')
        bounds = field.get('range')
        if bounds:
            minimum, maximum, step = bounds['min'], bounds['max'], bounds.get('step', 1)
            if not isinstance(default, (int, float)) or isinstance(default, bool) or step <= 0 or not minimum <= default <= maximum or (default - minimum) % step != 0:
                fail(f'parameter {key}: default outside range or step')
        # Host fills only recognized values of its standard controls.
        host_values = {'firstPlayerMode': {'rules', 'random', 'assigned'},
                       'seatOrder': {'normal', 'random'},
                       'endMode': {'winner', 'round', 'last', 'firstOut', 'rounds', 'turns'}}
        options = field.get('options', [])
        if bounds:
            options = [{'value': value} for value in range(minimum, maximum + 1, step)]
        if len(options) > 1:
            supplied = field.get('kind') == 'standard' and key in host_values
            if not supplied and not nonempty_text(field.get('label')):
                fail(f'parameter {key}: missing display label')
            defaults = field.get('optionDefaults') or {}
            for option in options:
                if field.get('kind') == 'standard' and option['value'] in host_values.get(key, set()):
                    continue
                description = option.get('description', defaults.get('description', field.get('help')))
                parent_preview = field.get('preview')
                own_preview = option.get('preview', {})
                preview = {**parent_preview, **own_preview} if isinstance(parent_preview, dict) and isinstance(own_preview, dict) else own_preview
                if not nonempty_text(description) or not isinstance(preview, dict) or preview.get('kind') not in kinds:
                    fail(f'parameter {key}: option {option["value"]!r} needs description and preview')
