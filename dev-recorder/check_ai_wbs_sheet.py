"""Read-only inspection of Google Sheets AI 개발 로그 layout.
Run from dev-recorder: python check_ai_wbs_sheet.py
Requires google_sheets.py with get_spreadsheet().
"""
from collections import Counter
from datetime import datetime
from google_sheets import get_spreadsheet

SHEET_NAME = 'AI 개발 로그'
HEADER_ROW = 4
DATA_ROW = 5
EXPECTED = ['WBS 순번','구분','중요도','현황','설명','목표 명','link','담당자',
            '시작일','종료일','소요일수','개발 기록 (AI 요약)','커밋 SHA',
            '변경 파일','테스트 결과','검토 상태']


def label(row, col):
    n = col + 1
    result = ''
    while n:
        n, r = divmod(n - 1, 26)
        result = chr(65 + r) + result
    return f'{result}{row}'


def main():
    book = get_spreadsheet()
    ws = book.worksheet(SHEET_NAME)
    print(f'[대상] {SHEET_NAME} / sheetId={ws.id} / {ws.row_count}행 x {ws.col_count}열')
    headers = ws.row_values(HEADER_ROW)
    if headers[:16] == EXPECTED:
        print('[헤더] 4행 A:P 일치')
    else:
        print('[경고] 4행 A:P 헤더 불일치')
        for i, expected in enumerate(EXPECTED):
            actual = headers[i] if i < len(headers) else ''
            if expected != actual:
                print(f'  {label(HEADER_ROW, i)}: 기대={expected!r}, 실제={actual!r}')

    metadata = book.fetch_sheet_metadata(params={
        'fields': 'sheets(properties(sheetId,title,gridProperties),merges)'
    })
    item = next((s for s in metadata.get('sheets', [])
                 if s.get('properties', {}).get('sheetId') == ws.id), None)
    if not item:
        raise RuntimeError('대상 시트 메타데이터를 찾지 못했습니다.')
    merges = item.get('merges', [])
    print(f'[병합] 전체 {len(merges)}개')
    dangerous = []
    for m in merges:
        sr = m.get('startRowIndex', 0) + 1
        er = m.get('endRowIndex', sr)
        sc = m.get('startColumnIndex', 0)
        ec = m.get('endColumnIndex', sc + 1)
        if er >= DATA_ROW and sc < 16:
            dangerous.append((sr, er, sc, ec))
    print(f'[병합] 데이터 영역 A:P과 겹침: {len(dangerous)}개')
    for sr, er, sc, ec in dangerous[:25]:
        print(f'  {label(sr, sc)}:{label(er, ec-1)}')
    if len(dangerous) > 25:
        print(f'  ... 추가 {len(dangerous)-25}개')

    rows = ws.get(f'A{DATA_ROW}:P{ws.row_count}')
    records = [(i + DATA_ROW, (r + [''] * 16)[:16]) for i, r in enumerate(rows)]
    nonempty = [(i, r) for i, r in records if any(str(x).strip() for x in r)]
    print(f'[데이터] A:P 값이 있는 행 {len(nonempty)}개')
    sha_rows = [(i, r) for i, r in nonempty if str(r[12]).strip()]
    print(f'[Git] SHA가 있는 행 {len(sha_rows)}개')
    print('[구분별 행 수]', dict(Counter(str(r[1]).strip() or '(빈값)' for _, r in nonempty)))

    print('[제목 후보] A열 정수, E/M열 공백인 행')
    title_candidates = []
    for i, r in nonempty:
        if str(r[0]).strip().isdigit() and not str(r[4]).strip() and not str(r[12]).strip():
            title_candidates.append((i, r))
            print(f'  {i}행 / WBS={r[0]!r} / 구분={r[1]!r} / 현황={r[3]!r}')

    db_titles = [(i, r) for i, r in title_candidates if str(r[1]).strip().upper() == 'DATABASE']
    if len(db_titles) != 1:
        print(f'[위험] DATABASE 제목 후보 {len(db_titles)}개 (정확히 1개 필요)')
    else:
        db_row, db = db_titles[0]
        following = [(i, r) for i, r in title_candidates if i > db_row]
        next_row = following[0][0] if following else None
        print(f'[DATABASE] 제목 {db_row}행 / WBS {db[0]} / 다음 제목 {next_row or "없음"}행')
        section = [(i, r) for i, r in nonempty if i > db_row and (next_row is None or i < next_row)]
        print(f'[DATABASE] 제목 다음 구간의 값 있는 행 {len(section)}개')
        for i, r in section[:15]:
            print(f'  {i}행 / WBS={r[0]!r} / 구분={r[1]!r} / 설명={str(r[4])[:65]!r}')
        if len(section) > 15:
            print(f'  ... 추가 {len(section)-15}개')
        if next_row is None:
            print('[위험] 다음 대분류 제목이 없어 삽입 위치를 안전하게 확정하기 어렵습니다.')
        elif next_row <= db_row + 1:
            print('[참고] DATABASE 제목 바로 아래에 다음 제목이 있습니다. 삽입 시 행 이동/병합 확인 필요.')

    print('[간트] Q열 이후 첫 8행의 비어 있지 않은 셀 일부')
    if ws.col_count >= 17:
        last = min(ws.col_count, 50)
        gantt = ws.get(f'Q1:{label(8, last-1)}')
        for rownum, cells in enumerate(gantt, 1):
            sample = [(label(rownum, c+16), str(v)[:32]) for c, v in enumerate(cells) if str(v).strip()]
            if sample:
                print(f'  {rownum}행: {sample[:14]}')
    else:
        print('  [경고] Q열 이후 없음')

    print('[읽기 전용] 시트 수정/행 삽입/백업 생성 없음')
    print('[다음] 위 출력 내용을 공유해 주세요. 비밀번호나 서비스 계정 JSON은 보내지 마세요.')


if __name__ == '__main__':
    main()
