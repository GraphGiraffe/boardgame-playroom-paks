#!/usr/bin/env python3
"""Verify and extract PlayRoom installation files and SDK source exports without loading game code."""

import argparse
import base64
import hashlib
import json
from pathlib import Path
import shutil
import sys
import unicodedata
from urllib.parse import unquote_to_bytes

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'shared'))
from pack_compiler import (
    DATA_URL, MAX_PACK_BYTES, parse_json, resolve_pack_text, runtime_manifest,
    validate_bundle, validate_isolated_payload, validate_manifest,
)


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode('utf-8')


def read_package(package, expected_sha256=None):
    with package.open('rb') as stream:
        raw = stream.read(MAX_PACK_BYTES + 1)
    if len(raw) > MAX_PACK_BYTES:
        raise ValueError('Pack exceeds the format size limit')
    digest = hashlib.sha256(raw).hexdigest()
    if expected_sha256 is not None and digest != expected_sha256.lower():
        raise ValueError('Package SHA-256 mismatch')
    text = raw.decode('utf-8')
    bundle = parse_json(text)
    if isinstance(bundle, dict) and bundle.get('format') == 'playroom-sdk-source':
        manifest = bundle['manifest']
        validate_isolated_payload(bundle, manifest)
        localized = resolve_pack_text(manifest, bundle['catalogs'], fallback=manifest.get('defaultLanguage', 'ru'))
        validate_manifest(runtime_manifest(localized), str(package))
    else:
        validate_bundle(bundle, str(package), raw=text)
    return bundle, digest


def extract_files(bundle):
    # Keep compiler namespaces and generated entry points distinct. The output
    # describes the installed package and cannot recreate the authoring tree.
    contents = {'manifest.json': json_bytes(bundle['manifest'])}
    for name, value in bundle.get('files', {}).items():
        if (header := DATA_URL.match(value)) is None:
            data = value.encode('utf-8')
        elif header[0].lower().endswith(';base64,'):
            data = base64.b64decode(value[header.end():], validate=True)
        else:
            data = unquote_to_bytes(value[header.end():])
        contents['files/' + name] = data
    sdk = bundle if bundle['format'] == 'playroom-sdk-source' else bundle.get('sdk')
    if sdk is None and 'sdk/source.json' in bundle.get('files', {}):
        sdk = parse_json(bundle['files']['sdk/source.json'])
    if sdk is not None:
        metadata = {key: value for key, value in sdk.items() if key not in {'sources', 'assets'}}
        metadata['assets'] = [{key: value for key, value in row.items() if key != 'data'}
                              for row in sdk.get('assets', [])]
        contents['sdk/metadata.json'] = json_bytes(metadata)
        for kind, rows in sdk['sources'].items():
            for row in rows:
                contents[f"sdk/sources/{kind}/{row['file']}"] = row['source'].encode('utf-8')
        for row in sdk.get('assets', []):
            contents['sdk/resources/' + row['file']] = base64.b64decode(row['data'], validate=True)
    if 'lang' in bundle:
        contents['lang.json'] = json_bytes(bundle['lang'])
    # Preflight portability and file-directory conflicts before creating output.
    canonical = {unicodedata.normalize('NFC', name).casefold() for name in contents}
    if len(canonical) != len(contents) or any(
        '/'.join(parts[:index]) in canonical
        for name in canonical for parts in [name.split('/')] for index in range(1, len(parts))
    ):
        raise ValueError('Conflicting extraction paths')
    return contents


def unpack(contents, target):
    target.mkdir(mode=0o700)
    try:
        for name, data in sorted(contents.items()):
            path = target / name
            path.parent.mkdir(parents=True, exist_ok=True)
            with path.open('xb') as stream:
                stream.write(data)
    except BaseException:
        shutil.rmtree(target)
        raise
    return len(contents)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    for command in ('verify', 'unpack'):
        arguments = commands.add_parser(command)
        arguments.add_argument('package', type=Path)
        arguments.add_argument('--sha256')
        if command == 'unpack':
            arguments.add_argument('output', type=Path)
    args = parser.parse_args()
    try:
        bundle, digest = read_package(args.package, args.sha256)
        report = {'status': 'verified', 'id': bundle['manifest']['id'], 'version': bundle['manifest']['version'],
                  'format': bundle['format'], 'formatVersion': bundle.get('formatVersion', bundle.get('contractVersion')),
                  'sha256': digest}
        contents = extract_files(bundle)
        if args.command == 'unpack':
            report.update(status='unpacked', files=unpack(contents, args.output))
        print(json.dumps(report))
    except (AttributeError, KeyError, TypeError, ValueError, OSError) as error:
        parser.exit(1, f'Invalid package or destination: {error}\n')


if __name__ == '__main__':
    main()
