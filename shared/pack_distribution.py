"""Assemble the installed archive from a validated source closure."""

def build_distribution(payload, *, metadata, manifest_for_distribution, collect_text,
                       hash_source, rulebook_text_fields, markers, sounds_marker):
    """One structured SDK object and one manifest, without nested JSON strings."""
    # Only the output catalogs are edited in place. Keep immutable media
    # strings and source modules by reference until final serialization.
    catalogs = {locale: dict(messages) for locale, messages in payload['catalogs'].items()}
    sources = payload['sources']
    resources = payload['resourceClosure']
    providers = sources.get('providers', [])
    if providers:
        # Providers belong to source export. The isolated player loads the
        # host's renderers and only runs the declared guest entry points.
        omitted = {provider['file'] for provider in providers}
        asset_packs = []
        for row in resources['assetPacks']:
            prefix, spec = row['prefix'], dict(row['manifest'])
            for field in ('files', 'scripts', 'styles'):
                if field in spec:
                    spec[field] = [file for file in spec[field] if prefix + file not in omitted]
                    if not spec[field]:
                        del spec[field]
            if 'items' in spec:
                spec['items'] = [item for item in spec['items'] if 'file' not in item or prefix + item['file'] not in omitted]
            asset_packs.append({**row, 'manifest': spec})
        sources = {kind: rows for kind, rows in sources.items() if kind != 'providers'}
        resources = {**resources, 'sourceBytes': payload['sourceBytes'], 'assetPacks': asset_packs}
    payload = {**payload, 'sources': sources, 'resourceClosure': resources}
    language = payload['manifest'].get('defaultLanguage', 'ru')
    payload = metadata(payload, '-' not in payload['manifest']['version'].split('+', 1)[0], catalogs, language)
    payload['catalogs'] = catalogs
    payload['manifest'] = manifest_for_distribution(payload['manifest'], payload.get('descriptor', {}).get('options', {}).get('preset'))
    payload['manifest'] = collect_text(payload['manifest'], catalogs, language=language)
    payload['manifest']['defaultLanguage'] = payload['manifest'].get('defaultLanguage', 'ru')
    resources = payload.get('resourceClosure', {})
    books = resources.pop('rulebooks', None)
    payload['resourceClosure'] = collect_text(resources, catalogs, 'resources', language=language)
    if books is not None:
        # Each document has its own language, even if the manifest uses another default.
        payload['resourceClosure']['rulebooks'] = {
            locale: collect_text(book, catalogs, 'resources.rulebooks.' + locale,
                                      language=locale, text_fields=rulebook_text_fields)
            for locale, book in books.items()
        }
    used = set()
    def references(value):
        if isinstance(value, dict):
            if isinstance(value.get('key'), str) and set(value) <= {'key', 'params'}: used.add(value['key'])
            for item in value.values(): references(item)
        elif isinstance(value, list):
            for item in value: references(item)
    references(payload['manifest'])
    references(payload['resourceClosure'])
    for catalog in catalogs.values():
        for key in list(catalog):
            if key.startswith(('manifest.', 'resources.')) and key not in used: del catalog[key]
    payload['sourceHash'] = hash_source(payload)
    manifest = payload.pop('manifest')
    lang = payload.pop('catalogs')
    files = dict(markers)
    if manifest.get('sounds'):
        files['sounds.js'] = sounds_marker
    return {'format': 'playroom-pack', 'formatVersion': 2, 'manifest': manifest, 'lang': lang, 'sdk': payload, 'files': files}
