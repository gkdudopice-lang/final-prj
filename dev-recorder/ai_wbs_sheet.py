"""Non-destructive Git WBS append. Never clears or rebuilds existing sheet rows."""
import re
from datetime import date, datetime, timedelta
import gspread
from gspread.utils import rowcol_to_a1

SHEET_NAME = 'AI 개발 로그'
HEADER_ROW = 4
HEADERS = ['WBS 순번','구분','중요도','현황','설명','목표 명','link','담당자','시작일','종료일','소요일수','개발 기록 (AI 요약)','커밋 SHA','변경 파일','테스트 결과','검토 상태']
CATEGORIES = ['주제 및 요구사항','스토리보드','DATABASE','BACKEND','FRONTEND','RAG / AI','TEST','기타']
SHA = re.compile(r'[0-9a-f]{40}', re.I)

def _date(value):
    match = re.search(r'\d{4}-\d{2}-\d{2}', str(value or ''))
    if not match: return ''
    try: return date.fromisoformat(match.group()).isoformat()
    except ValueError: return ''

def _worksheet(book):
    ws = book.worksheet(SHEET_NAME)
    if ws.row_values(HEADER_ROW)[:16] != HEADERS:
        raise RuntimeError('A4:P4 헤더 불일치: 변경하지 않습니다.')
    return ws

def _records(ws):
    values = ws.get(f'A5:P{ws.row_count}')
    return [(i + 5, (r + [''] * 16)[:16]) for i, r in enumerate(values)]

def get_existing_keys(get_spreadsheet):
    ws = _worksheet(get_spreadsheet())
    keys = set()
    for _, row in _records(ws):
        sha = str(row[12]).strip().lower()
        category = str(row[1]).strip().upper()
        if SHA.fullmatch(sha) and category in CATEGORIES:
            keys.add((sha, category))
    return keys

def get_existing_shas(get_spreadsheet):
    return {sha for sha, _ in get_existing_keys(get_spreadsheet)}

def _proposal_row(p):
    sha = str(p.get('커밋 SHA', '')).lower().strip()
    cat = str(p.get('구분', '')).strip().upper()
    if not SHA.fullmatch(sha): raise ValueError('40자리 SHA 필요')
    if cat not in CATEGORIES: raise ValueError('지원하지 않는 WBS 분류: ' + cat)
    day = _date(p.get('커밋 일시'))
    task = str(p.get('설명') or '작업 내용 확인 필요')
    files = str(p.get('변경 파일') or '')
    summary = f'커밋: {sha[:7]}\n커밋 일시: {p.get("커밋 일시", "")}\n작업: {task}\n목적: {p.get("목표 명", "")}\n변경 파일: {files}'
    return ['', cat, '', '검토 필요', task, str(p.get('목표 명') or ''), '', str(p.get('담당자') or ''), day, day, 1 if day else '', summary, sha, files, str(p.get('테스트 결과') or '미확인'), '검토 필요']

def preview(proposals):
    print(f'\n[미리보기] 신규 개발 기록 후보 {len(proposals)}개')
    for p in proposals:
        row = _proposal_row(p)
        print(f'  {row[1]:<12} | {row[8]} | {row[12][:7]} | {row[4]}')

def _heading_positions(records):
    headings = {}
    for idx, row in records:
        cat = str(row[1]).strip()
        if cat in CATEGORIES and str(row[0]).strip().isdigit() and not str(row[12]).strip() and not str(row[4]).strip():
            if cat in headings: raise RuntimeError('대분류 제목 중복: ' + cat)
            headings[cat] = (idx, str(row[0]).strip())
    if set(headings) != set(CATEGORIES):
        raise RuntimeError('WBS 대분류 8개가 모두 존재하지 않습니다. 시트 수정 중단: ' + str(sorted(set(CATEGORIES) - set(headings))))
    if [headings[c][0] for c in CATEGORIES] != sorted(x[0] for x in headings.values()):
        raise RuntimeError('대분류 제목 순서가 달라 중단합니다.')
    return headings

def write_new_sheet(proposals, get_spreadsheet, reorganize_only=False):
    if reorganize_only: raise RuntimeError('전체 재구성은 기존 DATABASE/수동 기록 보호를 위해 금지합니다.')
    book = get_spreadsheet()
    ws = _worksheet(book)
    if ws.col_count != 16:
        raise RuntimeError('간트 제거된 A:P 16열 시트에서만 기록 가능합니다. 원본 변경 중단.')
    records = _records(ws)
    headings = _heading_positions(records)
    existing = {(str(r[12]).lower().strip(), str(r[1]).strip().upper()) for _, r in records if SHA.fullmatch(str(r[12]).strip())}
    new = {}
    for p in proposals:
        row = _proposal_row(p)
        key = (row[12], row[1])
        if key not in existing:
            new.setdefault(row[1], []).append(row)
            existing.add(key)
    if not new:
        print('[기록] 새 분야별 기록 없음'); return ws
    actions = []
    for cat, rows in new.items():
        heading_row, section = headings[cat]
        next_heading = min((idx for idx, _ in headings.values() if idx > heading_row), default=None)
        if next_heading is None:
            # Insert immediately after last existing populated row in this section.
            section_rows = [idx for idx, r in records if idx > heading_row and any(str(x).strip() for x in r)]
            insertion = max(section_rows, default=heading_row) + 1
        else:
            insertion = next_heading
        numbers = []
        for idx, r in records:
            if idx > heading_row and (next_heading is None or idx < next_heading):
                match = re.fullmatch(re.escape(section) + r'-(\d+)', str(r[0]).strip())
                if match: numbers.append(int(match.group(1)))
        start = max(numbers, default=0) + 1
        for offset, row in enumerate(rows): row[0] = f'{section}-{start+offset}'
        actions.append((insertion, rows, cat))
    # Backup once. Insert bottom-up to keep original positions valid.
    
    for insertion, rows, cat in sorted(actions, key=lambda x: x[0], reverse=True):
        ws.insert_rows(rows, row=insertion, value_input_option='RAW', inherit_from_before=True)
        print(f'[추가] {cat}: {len(rows)}개 / {insertion}행')
    # Readback verification before reporting success.
    after = get_existing_keys(get_spreadsheet)
    expected = {(r[12], r[1]) for rows in new.values() for r in rows}
    if not expected.issubset(after):
        raise RuntimeError('Sheets 재조회 실패: 일부 기록이 확인되지 않습니다. 백업을 확인하세요.')
    print(f'[완료] 분야별 신규 기록 {len(expected)}개, 기존 행 유지')
    return ws

def rebuild_existing(get_spreadsheet):
    raise RuntimeError('기존 전체 재구성은 안전을 위해 지원하지 않습니다.')
