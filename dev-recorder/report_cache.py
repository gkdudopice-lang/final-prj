"""Cache validated Ollama reports by full Git SHA and model configuration."""
import json
import re
from pathlib import Path

from ai import report_generator

CACHE_DIR = Path(__file__).resolve().parent / 'cache' / 'reports'
CACHE_VERSION = 1


def get_cached_report(commit):
    sha = str(commit.get('hash', '')).lower().strip()
    if not re.fullmatch(r'[0-9a-f]{40}', sha):
        raise ValueError(f'잘못된 전체 커밋 SHA: {sha!r}')

    path = CACHE_DIR / f'{sha}.json'
    if path.exists():
        try:
            payload = json.loads(path.read_text(encoding='utf-8'))
            if (payload.get('cache_version') == CACHE_VERSION
                    and payload.get('model') == report_generator.MODEL_NAME
                    and payload.get('max_diff_length') == report_generator.MAX_DIFF_LENGTH
                    and isinstance(payload.get('report'), dict)
                    and payload['report'].get('commit_hash') == sha):
                print(f'[AI 캐시 사용] {sha[:7]}')
                return payload['report']
            print(f'[AI 캐시 갱신 필요] {sha[:7]}')
        except (OSError, ValueError, TypeError, AttributeError) as exc:
            print(f'[AI 캐시 읽기 실패] {sha[:7]}: {exc}')

    report = report_generator.generate_report(commit)
    if not isinstance(report, dict):
        return report

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    payload = {
        'cache_version': CACHE_VERSION,
        'model': report_generator.MODEL_NAME,
        'max_diff_length': report_generator.MAX_DIFF_LENGTH,
        'report': report,
    }
    temporary = path.with_suffix('.json.tmp')
    try:
        temporary.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding='utf-8')
        temporary.replace(path)
        print(f'[AI 캐시 저장] {sha[:7]}')
    except OSError as exc:
        print(f'[AI 캐시 저장 실패] {sha[:7]}: {exc}')
    return report
