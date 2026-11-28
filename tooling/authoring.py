"""Report author-facing presentation gaps without changing installable bytes."""
import json
import sys


def findings(manifest):
    report = []
    settings = manifest.get("settings") or {}
    fields = settings.get("fields", []) if isinstance(settings, dict) else []
    for field in fields:
        options = field.get("options") or []
        for key, present in (
            ("default", "default" in field),
            ("description", field.get("help") or options and all(option.get("description") for option in options)),
            ("preview", field.get("preview") or options and all(option.get("preview") for option in options)),
        ):
            if not present:
                report.append({"field": field["key"], "missing": key})
    return report


if __name__ == "__main__":
    print(json.dumps(findings(json.load(sys.stdin)), ensure_ascii=False))
