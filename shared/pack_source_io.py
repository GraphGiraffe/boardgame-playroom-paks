"""Bounded reads of regular source files from a selected pack."""
from pathlib import PurePosixPath

def local_file(root, name, path_ok):
    path = PurePosixPath(name)
    if not path_ok(name):
        raise ValueError(f"Недопустимый путь пака: {name!r}")
    result = root
    for part in path.parts:
        result = result / part
        if result.is_symlink():
            raise ValueError(f"Симлинк в пути пака: {name}")
    if result.is_symlink() or not result.is_file() or not result.resolve().is_relative_to(root.resolve()):
        raise ValueError(f"Нет локального файла пака: {name}")
    return result

def _sdk_scripts(root, names, prefix='', suffix='.js', shared_presentation=None, *, path_ok, max_files):
    if (not isinstance(names, list) or len(names) > max_files
            or any(not isinstance(n, str) or not n.endswith(suffix) for n in names) or len(set(names)) != len(names)):
        if suffix == '.d.ts':
            raise ValueError('SDK_TYPES_INVALID: sdk/project.json (types)')
        raise ValueError('SDK_MODULES_INVALID')
    result = []
    for name in names:
        # Keep the logical path in the artifact so independently installed packs
        # can run the selected presentation module without a shared checkout.
        if shared_presentation is not None and name.startswith('shared/presentation/'):
            file = local_file(shared_presentation, name.removeprefix('shared/'), path_ok)
        else:
            file = local_file(root, name, path_ok)
        if file.stat().st_size > 4 * 1024 * 1024:
            raise ValueError('SDK_FILE_LIMIT: ' + name)
        result.append({'file': prefix + name, 'source': file.read_text(encoding='utf-8')})
    return result
