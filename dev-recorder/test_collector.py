"""Collect observed local server checks and optionally execute real test suites.
No server is started, no source is modified. Test runs are explicit opt-in.
"""
import json
import shutil
import subprocess
from datetime import datetime
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = Path(__file__).resolve().parent / 'cache' / 'verification_latest.json'


def _http(label, url):
    try:
        with urlopen(url, timeout=4) as response:
            status = response.status
        return {'name': label, 'status': '성공' if 200 <= status < 400 else '실패', 'detail': f'HTTP {status}'}
    except HTTPError as exc:
        return {'name': label, 'status': '실패', 'detail': f'HTTP {exc.code}'}
    except (URLError, TimeoutError, OSError) as exc:
        return {'name': label, 'status': '연결 불가', 'detail': type(exc).__name__}


def _command(label, command, cwd, timeout=240):
    if not cwd.is_dir():
        return {'name': label, 'status': '미실행', 'detail': '프로젝트 폴더 없음'}
    try:
        result = subprocess.run(command, cwd=cwd, capture_output=True, text=True,
                                timeout=timeout, shell=False, errors='replace')
        tail = '\n'.join((result.stdout + '\n' + result.stderr).splitlines()[-12:])[-1500:]
        return {'name': label, 'status': '통과' if result.returncode == 0 else '실패',
                'detail': f'exit={result.returncode}', 'output_tail': tail}
    except subprocess.TimeoutExpired:
        return {'name': label, 'status': '실패', 'detail': f'{timeout}초 시간 초과'}
    except OSError as exc:
        return {'name': label, 'status': '미실행', 'detail': str(exc)}


def collect(run_unit_tests=False):
    results = [
        _http('React 서버', 'http://localhost:3000/'),
        _http('Spring Boot 서버', 'http://localhost:8111/v3/api-docs'),
        _http('FastAPI 서버', 'http://localhost:8000/health'),
    ]
    if run_unit_tests:
        backend = ROOT / 'backend'
        wrapper = ROOT / 'gradlew.bat'
        if not wrapper.exists():
            wrapper = backend / 'gradlew.bat'
        if wrapper.exists():
            results.append(_command('Spring Boot JUnit', ['cmd', '/c', str(wrapper), 'test', '--no-daemon'],
                                    wrapper.parent, timeout=600))
        else:
            results.append({'name': 'Spring Boot JUnit', 'status': '미실행', 'detail': 'gradlew.bat 없음'})
        frontend = ROOT / 'frontend'
        if (frontend / 'package.json').exists() and shutil.which('yarn'):
            # CI=true prevents interactive Jest watch mode. Do not equate yarn start with tests.
            results.append(_command('React 테스트', ['cmd', '/c', 'yarn', 'test', '--watchAll=false', '--passWithNoTests'],
                                    frontend, timeout=360))
        else:
            results.append({'name': 'React 테스트', 'status': '미실행', 'detail': 'yarn 또는 package.json 없음'})
        rag = ROOT / 'rag'
        if rag.is_dir() and (list(rag.glob('test_*.py')) or (rag / 'tests').is_dir()):
            results.append(_command('FastAPI pytest', ['python', '-m', 'pytest', '-q'], rag, timeout=360))
        else:
            results.append({'name': 'FastAPI pytest', 'status': '미실행', 'detail': '테스트 파일 없음'})
    else:
        for name in ('Spring Boot JUnit', 'React 테스트', 'FastAPI pytest'):
            results.append({'name': name, 'status': '미실행', 'detail': '단위 테스트 실행 옵션 미지정'})
    payload = {'checked_at': datetime.now().astimezone().isoformat(timespec='seconds'),
               'scope': '현재 로컬 작업 트리/실행 서버 (과거 커밋의 테스트 결과가 아님)',
               'checks': results}
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding='utf-8')
    return payload


def summarize(payload):
    return f"검증 일시: {payload['checked_at']} (현재 환경, 과거 커밋 검증 아님)\n" + '\n'.join(
        f"{c['name']}: {c['status']} ({c['detail']})" for c in payload['checks'])


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--unit-tests', action='store_true', help='실제 테스트 명령 실행')
    args = parser.parse_args()
    print(summarize(collect(run_unit_tests=args.unit_tests)))
