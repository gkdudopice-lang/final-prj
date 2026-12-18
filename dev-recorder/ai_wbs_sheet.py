"""WBS sections + safe Git commit append + timeline for Google Sheets.
Replace dev-recorder/ai_wbs_sheet.py with this file (rename it).
"""
import re
from datetime import date, datetime, timedelta
import gspread

SHEET_NAME = 'AI 개발 로그'
TEMPLATE_NAME = '할 일'
HEADER_ROW = 4
DATA_START_ROW = 5
HEADERS = ['WBS 순번','구분','중요도','현황','설명','목표 명','link','담당자','시작일','종료일','소요일수','개발 기록 (AI 요약)','커밋 SHA','변경 파일','테스트 결과','검토 상태']
CATEGORIES = ['주제 및 요구사항','스토리보드','DATABASE','BACKEND','FRONTEND','RAG / AI','TEST','기타']
SHA = re.compile(r'[0-9a-f]{40}', re.I)


def _date(value):
    s = str(value or '').strip()
    m = re.search(r'\d{4}-\d{2}-\d{2}', s)
    if not m: return ''
    try: return date.fromisoformat(m.group()).isoformat()
    except ValueError: return ''


def _category(label, task='', files=''):
    label = str(label or '').lower()
    task = str(task or '').lower()
    paths = str(files or '').replace('\\','/').lower()
    words = label+' '+task
    if any(w in words for w in ('스토리보드','와이어프레임','화면 설계','화면설계','figma')): return '스토리보드'
    if any(w in words for w in ('주제 및 요구사항','요구사항','주제 선정','주제선정','기획서','기능 명세')): return '주제 및 요구사항'
    if any(w in words for w in ('database','데이터베이스 설계','db 스키마','테이블 설계')): return 'DATABASE'
    if any(w in words for w in ('rag','fastapi','에이전트','ai agent')) or 'rag/' in paths: return 'RAG / AI'
    if 'test' in label or any(w in words for w in ('테스트 코드','단위 테스트','pytest','junit')): return 'TEST'
    if 'backend' in label and 'frontend' not in label: return 'BACKEND'
    if 'frontend' in label and 'backend' not in label: return 'FRONTEND'
    if 'backend/' in paths and 'frontend/' not in paths: return 'BACKEND'
    if 'frontend/' in paths and 'backend/' not in paths: return 'FRONTEND'
    if 'backend/' in paths and 'frontend/' in paths: return '기타'
    return '기타'


def _row(p):
    sha = str(p.get('커밋 SHA') or '').strip().lower()
    if not SHA.fullmatch(sha): raise ValueError('40자리 SHA 필요: '+repr(sha))
    day = _date(p.get('커밋 일시'))
    task = str(p.get('설명') or '작업 내용 확인 필요')
    goal = str(p.get('목표 명') or '')
    files = str(p.get('변경 파일') or '')
    summary = f'커밋: {sha[:7]}\n커밋 일시: {p.get("커밋 일시", "")}\n작업: {task}\n목적: {goal}\n변경 파일: {files}'
    return ['', _category(p.get('구분'),task,files), '', '검토 필요', task, goal, '',
            str(p.get('담당자') or ''), day, day, 1 if day else '', summary, sha, files,
            str(p.get('테스트 결과') or '미확인'), str(p.get('상태') or '검토 필요')]


def preview(proposals):
    print(f'\n[미리보기] 신규 후보 {len(proposals)}개 (Google Sheets 변경 없음)')
    for p in proposals:
        r = _row(p)
        print(f'  {r[1]:<13} | {r[8]} | {r[12][:7]} | {r[4]}')


def _sheet_or_none(book):
    try: return book.worksheet(SHEET_NAME)
    except gspread.WorksheetNotFound: return None


def _verify(sheet):
    if sheet.row_values(HEADER_ROW)[:16] != HEADERS:
        raise RuntimeError('AI 개발 로그 4행 A:P 헤더 불일치: 안전을 위해 중단')


def get_existing_shas(get_spreadsheet):
    sheet = _sheet_or_none(get_spreadsheet())
    if sheet is None: return set()
    _verify(sheet)
    return {x.strip().lower() for x in sheet.col_values(13)[DATA_START_ROW-1:] if SHA.fullmatch(x.strip())}


def _read_records(sheet):
    values = sheet.get(f'A{DATA_START_ROW}:P{sheet.row_count}')
    result=[]
    for idx, raw in enumerate(values, DATA_START_ROW):
        row = (raw + ['']*16)[:16]
        sha = str(row[12]).strip().lower()
        if SHA.fullmatch(sha):
            if not row[8] and not row[9]:
                day = _date(row[11])
                if day: row[8], row[9], row[10] = day, day, 1
            result.append(row)
        elif any(str(x).strip() for x in row):
            # Existing WBS title rows have only A/B and optionally empty metadata.
            title = str(row[1]).strip().lower()
            is_title = (title in {c.lower() for c in CATEGORIES} and
                        not any(str(row[i]).strip() for i in range(2,16)))
            if not is_title:
                raise RuntimeError(f'{idx}행에 SHA 없는 수동 데이터가 있습니다. 손실 방지를 위해 중단합니다.')
    shas=[r[12].lower() for r in result]
    if len(shas)!=len(set(shas)):
        raise RuntimeError('기존 SHA 중복 행이 있어 자동 재정리를 중단합니다.')
    return result


def _organize(records):
    buckets={c:[] for c in CATEGORIES}
    for r in records:
        r=r[:]
        cat=_category(r[1],r[4],r[13])
        buckets[cat].append(r)
    output=[]; titles=[]
    for section, name in enumerate(CATEGORIES,1):
        # Show all section headings, even if no commits yet.
        title=['']*16
        title[0]=str(section); title[1]=name
        titles.append(DATA_START_ROW+len(output))
        output.append(title)
        for i,r in enumerate(buckets[name],1):
            r[0]=f'{section}-{i}'; r[1]=name
            output.append(r)
    return output,titles


def _backup(book,sheet):
    name='AI 개발 로그 백업 '+datetime.now().strftime('%Y%m%d_%H%M%S')
    copy=book.duplicate_sheet(sheet.id,new_sheet_name=name)
    print('[백업]',copy.title)


def _timeline(book,sheet,organized):
    days=[]
    for row in organized:
        if SHA.fullmatch(str(row[12])):
            for x in (row[8],row[9]):
                d=_date(x)
                if d: days.append(date.fromisoformat(d))
    if not days:
        print('[간트] 날짜 없음: 간트 생성 생략'); return
    first,last=min(days),max(days)
    span=(last-first).days+1
    if span>366:
        print('[간트] 366일 초과: 생성 생략'); return
    end_col=16+span
    if sheet.col_count<end_col: sheet.add_cols(end_col-sheet.col_count)
    last_col=gspread.utils.rowcol_to_a1(1,sheet.col_count).rstrip('1')
    sheet.batch_clear([f'Q{HEADER_ROW}:{last_col}{sheet.row_count}'])
    dates=[(first+timedelta(days=i)).isoformat() for i in range(span)]
    sheet.update(range_name=f'Q4:{gspread.utils.rowcol_to_a1(4,end_col)}',values=[dates],value_input_option='RAW')
    # Remove only conditional-format rules fully confined to Q+ (on this sheet).
    metadata=book.fetch_sheet_metadata(params={'fields':'sheets(properties(sheetId),conditionalFormats)'})
    current=next((x for x in metadata.get('sheets',[]) if x.get('properties',{}).get('sheetId')==sheet.id),{})
    req=[]
    for i in reversed(range(len(current.get('conditionalFormats',[])))):
        rule=current['conditionalFormats'][i]
        ranges=rule.get('ranges',[])
        if ranges and all(x.get('startColumnIndex',-1)>=16 for x in ranges):
            req.append({'deleteConditionalFormatRule':{'sheetId':sheet.id,'index':i}})
    # All dates are ISO strings; DATEVALUE handles both strings and date-typed existing cells.
    formula='=AND($M5<>"",$I5<>"",$J5<>"",IFERROR(DATEVALUE(Q$4),0)>=IFERROR(DATEVALUE($I5),999999),IFERROR(DATEVALUE(Q$4),0)<=IFERROR(DATEVALUE($J5),-1))'
    req.append({'addConditionalFormatRule':{'index':0,'rule':{'ranges':[{'sheetId':sheet.id,'startRowIndex':DATA_START_ROW-1,'endRowIndex':sheet.row_count,'startColumnIndex':16,'endColumnIndex':end_col}], 'booleanRule':{'condition':{'type':'CUSTOM_FORMULA','values':[{'userEnteredValue':formula}]},'format':{'backgroundColor':{'red':0.21,'green':0.52,'blue':0.83}}}}}})
    book.batch_update({'requests':req})
    print(f'[간트] {first} ~ {last} ({span}일) / Q열 이후')


def write_new_sheet(proposals,get_spreadsheet, reorganize_only=False):
    book=get_spreadsheet()
    sheet=_sheet_or_none(book)
    if sheet is None:
        if reorganize_only or not proposals:
            print('[기록] AI 개발 로그 없음'); return None
        template=book.worksheet(TEMPLATE_NAME)
        sheet=book.duplicate_sheet(template.id,new_sheet_name=SHEET_NAME)
        # Existing template data is not migrated. Only its copy is cleared.
        # Remove merges on the copy in A:P data area before clearing cells.
        metadata=book.fetch_sheet_metadata(params={'fields':'sheets(properties(sheetId),merges)'})
        entry=next((x for x in metadata.get('sheets',[]) if x.get('properties',{}).get('sheetId')==sheet.id),{})
        req=[]
        for m in entry.get('merges',[]):
            if m.get('endRowIndex',0)>HEADER_ROW and m.get('startColumnIndex',0)<16:
                req.append({'unmergeCells':{'range':dict(m,sheetId=sheet.id)}})
        if req: book.batch_update({'requests':req})
        sheet.batch_clear([f'A{DATA_START_ROW}:P{sheet.row_count}'])
        sheet.update(range_name='A4:P4',values=[HEADERS],value_input_option='RAW')
        old=[]
    else:
        _verify(sheet)
        old=_read_records(sheet)
        if not proposals and not reorganize_only:
            print('[기록] 신규 후보 없음'); return sheet
    existing={r[12].lower() for r in old}
    fresh=[]
    for p in proposals:
        r=_row(p)
        if r[12] not in existing:
            fresh.append(r);existing.add(r[12])
    if not fresh and not reorganize_only:
        print('[기록] 새 SHA 없음. 기존 시트 변경 안 함'); return sheet
    if old:
        _backup(book,sheet)
    arranged,title_rows=_organize(old+fresh)
    needed=DATA_START_ROW+len(arranged)-1
    if sheet.row_count<needed: sheet.add_rows(needed-sheet.row_count)
    # Abort if any data area merges remain, rather than overwrite merged content.
    meta=book.fetch_sheet_metadata(params={'fields':'sheets(properties(sheetId),merges)'})
    entry=next((x for x in meta.get('sheets',[]) if x.get('properties',{}).get('sheetId')==sheet.id),{})
    if any(m.get('endRowIndex',0)>HEADER_ROW and m.get('startColumnIndex',0)<16 for m in entry.get('merges',[])):
        raise RuntimeError('AI 개발 로그 A:P 기록 영역에 병합 셀이 남아 있어 중단했습니다. 백업은 생성되었습니다.')
    sheet.batch_clear([f'A{DATA_START_ROW}:P{sheet.row_count}'])
    sheet.update(range_name=f'A{DATA_START_ROW}:P{needed}',values=arranged,value_input_option='RAW')
    gray={'red':0.82,'green':0.84,'blue':0.87};white={'red':1,'green':1,'blue':1}
    req=[]
    for idx in range(DATA_START_ROW,needed+1):
        title=idx in title_rows
        req.append({'repeatCell':{'range':{'sheetId':sheet.id,'startRowIndex':idx-1,'endRowIndex':idx,'startColumnIndex':0,'endColumnIndex':16},'cell':{'userEnteredFormat':{'backgroundColor':gray if title else white,'textFormat':{'bold':title}}},'fields':'userEnteredFormat.backgroundColor,userEnteredFormat.textFormat.bold'}})
    book.batch_update({'requests':req})
    _timeline(book,sheet,arranged)
    print(f'[완료] 기존 {len(old)}개 + 신규 {len(fresh)}개 / 제목 행 {len(title_rows)}개')
    return sheet


def rebuild_existing(get_spreadsheet):
    return write_new_sheet([],get_spreadsheet,reorganize_only=True)
