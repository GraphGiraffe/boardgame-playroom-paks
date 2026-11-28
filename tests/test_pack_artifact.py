import base64
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'shared'))
from pack_compiler import build_pack, json_text


class PackArtifactTests(unittest.TestCase):
    def run_cli(self, *args):
        return subprocess.run([sys.executable, str(ROOT / 'scripts/pack-artifact.py'), *args],
                              capture_output=True, text=True)

    def test_rebuild_prunes_only_verified_previous_pack_outputs(self):
        spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
        build = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(build)
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder)
            old = output / 'training-1.0.0.playroom-pack.json'
            current = output / 'training-1.0.1.playroom-pack.json'
            edited = output / 'other-1.0.0.playroom-pack.json'
            untracked = output / 'local-1.0.0.playroom-pack.json'
            for file in (old, current, edited, untracked):
                file.write_bytes(b'build-owned bytes')
            sums = output / 'SHA256SUMS'
            digest = hashlib.sha256(old.read_bytes()).hexdigest()
            sums.write_text(''.join(f'{digest}  {file.name}\n' for file in (old, current, edited)))
            edited.write_bytes(b'locally edited')
            self.assertEqual(build.previous_pack_outputs(output, {current.name}), [old])

    def test_verify_and_extract_real_package_without_overwriting(self):
        bundle = build_pack(ROOT / 'packs/one-oh-one')
        with tempfile.TemporaryDirectory() as folder:
            package = Path(folder) / 'pack.json'
            package.write_text(json_text(bundle), encoding='utf-8')
            target = Path(folder) / 'extracted'
            sha = hashlib.sha256(package.read_bytes()).hexdigest()
            result = self.run_cli('unpack', package, target, '--sha256', sha)
            self.assertEqual(result.returncode, 0, result.stderr)
            for asset in bundle['sdk']['assets']:
                self.assertEqual((target / 'sdk/resources' / asset['file']).read_bytes(),
                                 base64.b64decode(asset['data']))
            for kind, rows in bundle['sdk']['sources'].items():
                for module in rows:
                    self.assertEqual((target / 'sdk/sources' / kind / module['file']).read_bytes(),
                                     module['source'].encode())
            self.assertNotEqual(self.run_cli('unpack', package, target).returncode, 0)
            self.assertNotEqual(self.run_cli('verify', package, '--sha256', '0' * 64).returncode, 0)
            unsafe = Path(folder) / 'unsafe.json'
            bundle['sdk']['sources']['rules'][0]['file'] = '../outside.js'
            unsafe.write_text(json.dumps(bundle), encoding='utf-8')
            rejected = Path(folder) / 'denied'
            self.assertNotEqual(self.run_cli('unpack', unsafe, rejected).returncode, 0)
            self.assertFalse(rejected.exists())
