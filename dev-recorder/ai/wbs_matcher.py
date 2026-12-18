
import re
from pathlib import PurePosixPath


# ==========================================
# 매칭 기준
# ==========================================

WORK_TYPE_KEYWORDS = {
    "Config": [
        "config", "설정", "환경설정", "환경 구성",
        "배포", "초기 설정"
    ],
    "Frontend": [
        "frontend", "front", "layout", "화면",
        "페이지", "컴포넌트", "ui", "프론트",
        "react"
    ],
    "Backend": [
        "backend", "back", "entity", "repository",
        "service", "controller", "function",
        "api", "websocket", "auth", "백엔드",
        "spring boot"
    ],
    "RAG": [
        "rag", "ai agent", "embedding",
        "검색", "하이브리드 검색", "벡터"
    ],
    "Test": [
        "test", "테스트", "검증"
    ]
}

SYNONYMS = {
    "chat": ["채팅"],
    "chatroom": ["채팅방", "대기방"],
    "chatlist": ["채팅목록", "채팅방목록"],
    "chatmessage": ["채팅메시지", "채팅 메시지"],
    "chatroomparticipant": ["채팅방참가자", "참가자목록"],
    "participant": ["참가자", "참여자"],
    "member": ["회원", "사용자"],
    "login": ["로그인", "인증"],
    "signup": ["회원가입"],
    "join": ["회원가입"],
    "auth": ["인증", "로그인"],
    "jwt": ["인증", "토큰"],
    "repository": ["저장소", "리포지토리"],
    "entity": ["엔티티"],
    "service": ["서비스"],
    "controller": ["컨트롤러"],
    "websocket": ["웹소켓", "실시간채팅"],
    "frontend": ["프론트엔드", "화면"],
    "backend": ["백엔드"],
    "rag": ["검색", "문서검색"],
    "embedding": ["임베딩", "벡터"],
    "config": ["설정", "환경설정"],
    "mypage": ["마이페이지"],
    "newchat": ["채팅방생성", "채팅방 생성"],
    "owner": ["방장", "소유자"],
    "owneruserid": ["방장", "방장권한"],
    "message": ["메시지"],
    "layout": ["레이아웃"],
    "test": ["테스트", "검증"]
}


def normalize_text(text):
    if not text:
        return ""

    text = str(text)

    # CamelCase 분리
    text = re.sub(
        r"([a-z0-9])([A-Z])",
        r"\1 \2",
        text
    )

    text = re.sub(
        r"([A-Z])([A-Z][a-z])",
        r"\1 \2",
        text
    )

    text = text.lower()

    text = re.sub(
        r"[^가-힣a-z0-9]",
        " ",
        text
    )

    return " ".join(text.split())


def compact_text(text):
    return normalize_text(text).replace(" ", "")


# ==========================================
# 토큰 추출 및 유사어 확장
# ==========================================

def extract_tokens(text):
    if not text:
        return set()

    normalized = normalize_text(text)

    tokens = set(normalized.split())

    # CamelCase 원본 클래스명도 보존
    raw_words = re.findall(
        r"[가-힣a-zA-Z0-9]+",
        str(text)
    )

    for word in raw_words:
        compact = compact_text(word)

        if compact:
            tokens.add(compact)

    # chat room -> chatroom
    # chat room participant -> chatroomparticipant
    words = normalized.split()

    for size in (2, 3, 4):
        for index in range(len(words) - size + 1):
            joined = "".join(
                words[index:index + size]
            )

            if joined in SYNONYMS:
                tokens.add(joined)

    expanded = set(tokens)

    # 양방향 유사어 처리
    for key, synonyms in SYNONYMS.items():

        group = {compact_text(key)}

        for synonym in synonyms:
            group.add(compact_text(synonym))

        if tokens & group:
            expanded.update(group)

    return expanded


# ==========================================
# 파일 경로 분석
# ==========================================

def extract_file_context(files):
    contexts = []
    categories = set()

    if not isinstance(files, list):
        return "", categories

    path_keywords = {
        "entity": ["entity", "entities", "model"],
        "repository": [
            "repository", "repositories", "dao"
        ],
        "service": ["service"],
        "controller": ["controller", "api"],
        "dto": ["dto", "request", "response"],
        "config": ["config", "configuration"],
        "security": ["security", "auth", "jwt"],
        "websocket": ["websocket", "socket", "ws"],
        "frontend": [
            "frontend", "components", "pages"
        ],
        "rag": [
            "rag", "embedding", "retriever", "vector"
        ],
        "test": ["test", "tests"]
    }

    for file in files:

        if isinstance(file, dict):
            path = file.get("path", "")

        elif isinstance(file, str):
            path = file

        else:
            continue

        if not path:
            continue

        path = str(path).replace("\\", "/")

        # 전체 경로보다 파일명 중심으로 분석
        filename = PurePosixPath(path).stem

        contexts.append(filename)

        path_tokens = extract_tokens(path)

        for category, keywords in path_keywords.items():

            if any(
                keyword in path_tokens
                for keyword in keywords
            ):
                categories.add(category)
                contexts.append(category)

    return " ".join(contexts), categories


# ==========================================
# 파일명 목록 추출
# ==========================================

def extract_file_names(files):
    filenames = []

    if not isinstance(files, list):
        return filenames

    for file in files:

        if isinstance(file, dict):
            path = file.get("path", "")

        elif isinstance(file, str):
            path = file

        else:
            continue

        if path:
            path = str(path).replace("\\", "/")

            filenames.append(
                PurePosixPath(path).stem
            )

    return filenames


# ==========================================
# WBS / 보고서 텍스트 구성
# ==========================================

def get_wbs_text(item):
    return " ".join([
        str(item.get("구분") or ""),
        str(item.get("설명") or ""),
        str(item.get("목표 명") or "")
    ]).strip()


def get_wbs_task_text(item):
    return " ".join([
        str(item.get("설명") or ""),
        str(item.get("목표 명") or "")
    ]).strip()


def get_report_text(report):
    code_changes = report.get("code_changes", [])

    if not isinstance(code_changes, list):
        code_changes = []

    return " ".join([
        str(report.get("work_type") or ""),
        str(report.get("main_task") or ""),
        str(report.get("purpose") or ""),
        " ".join(map(str, code_changes))
    ]).strip()


def get_code_change_text(report):
    code_changes = report.get("code_changes", [])

    if isinstance(code_changes, list):
        return " ".join(
            map(str, code_changes)
        )

    if isinstance(code_changes, str):
        return code_changes

    return ""


# ==========================================
# 작업 유형 검사
# ==========================================

def get_assignee_names(assignee):

    if not assignee:
        return set()

    return {
        name.strip()
        for name in re.split(
            r"[,;/\n、]+",
            str(assignee)
        )
        if name.strip()
    }


def is_assignee_mismatch(
    assignee,
    author
):
    names = get_assignee_names(assignee)

    if not names or "공통" in names:
        return False

    if not author:
        return False

    return str(author).strip() not in names


def classify_wbs_kind(item):
    category = compact_text(item.get("구분", ""))
    description = compact_text(item.get("설명", ""))
    combined = category + " " + description

    if any(k in category for k in ("키워드정리", "요구사항", "entity정리")):
        return "planning"
    if "entity생성" in category:
        return "entity"
    if "repository" in category:
        return "repository"
    if "layout" in category:
        return "frontend"
    if "function" in category:
        return "function"
    if "base" in category:
        return "base"
    return "other"


def classify_change_kinds(report, file_categories):
    # AI 텍스트만으로 판단하지 않고 실제 변경 파일 경로를 우선한다.
    kinds = set()
    paths = [
        str(f.get("path", "") if isinstance(f, dict) else f).replace("\\", "/").lower()
        for f in report.get("files", [])
        if isinstance(f, (dict, str))
    ]
    for path in paths:
        if "/test/" in path or "/tests/" in path or path.endswith(".test.js"):
            kinds.add("test")
        if "/entity/" in path:
            kinds.add("entity")
        if "/repository/" in path:
            kinds.add("repository")
        if "/controller/" in path or "/service/" in path:
            kinds.add("function")
        if path.startswith("frontend/"):
            kinds.add("frontend")
        if "/config/" in path or path.endswith("application.properties"):
            kinds.add("config")
    return kinds


# ==========================================
# 점수 없는 근거 기반 WBS 매칭
# ==========================================

# 의미가 없는 공통 단어는 WBS 연결 근거로 사용하지 않는다.
GENERIC_TERMS = {
    "추가", "수정", "변경", "기능", "구현", "작업", "코드", "개발", "처리", "관련",
    "기존", "신규", "개선", "확인", "정리", "생성", "삭제", "적용", "사용",
    "테스트", "검증", "페이지", "컴포넌트", "파일", "화면", "설정", "서비스",
    "백엔드", "프론트엔드", "frontend", "backend", "entity", "repository",
    "controller", "service", "function", "base", "layout", "api", "java", "js",
    "src", "main", "react", "spring", "boot", "class", "import", "export",
}


def meaningful_tokens(text):
    return {
        token for token in extract_tokens(text)
        if len(token) >= 3 and token not in GENERIC_TERMS
    }


def _file_paths(files):
    paths = []
    for entry in files if isinstance(files, list) else []:
        path = entry.get("path", "") if isinstance(entry, dict) else entry
        if isinstance(path, str) and path.strip():
            paths.append(path.replace("\\", "/"))
    return paths


def _file_role(path):
    p = path.replace('\\', '/').lower()
    name = PurePosixPath(p).name
    if '/test/' in p or '/tests/' in p or name.endswith(('.test.js', '.spec.js', '.test.jsx')):
        return 'test'
    if p.startswith('rag/'):
        return 'rag'
    if '/config/' in p or name.endswith(('.properties', '.yml', '.yaml', '.env')) or name in {'build.gradle', 'settings.gradle', 'package.json'}:
        return 'config'
    if '/entity/' in p:
        return 'entity'
    if '/repository/' in p:
        return 'repository'
    if '/controller/' in p or '/service/' in p or '/handler/' in p:
        return 'function'
    if p.startswith('frontend/') and name.endswith(('.js', '.jsx', '.ts', '.tsx')):
        return 'frontend'
    if '/dto/' in p:
        return 'dto'
    return 'other'


def _wbs_role(item):
    category = compact_text(item.get('구분', ''))
    if any(x in category for x in ('요구사항', '키워드정리', 'entity정리')):
        return 'planning'
    if 'entity생성' in category:
        return 'entity'
    if 'repository' in category:
        return 'repository'
    if 'layout' in category or '레이아웃' in category:
        return 'frontend'
    if 'function' in category:
        return 'function'
    if 'base' in category:
        return 'base'
    if any(x in category for x in ('config', '환경설정', '설정')):
        return 'config'
    if any(x in category for x in ('rag', 'agent', 'embedding')):
        return 'rag'
    if 'test' in category or '테스트' in category:
        return 'test'
    return 'other'


def _task_parts(item):
    return [compact_text(item.get(k, '')) for k in ('설명', '목표 명') if compact_text(item.get(k, ''))]


def _filename_subject(path, role):
    stem = compact_text(PurePosixPath(path).stem)
    if role == 'repository' and stem.endswith('repository'):
        return stem[:-10]
    return stem


def _diff_by_file(diff_text):
    """collector의 ===== FILE: 경계를 사용해 파일별 patch를 분리한다."""
    sections = {}
    current = None
    for line in (diff_text or '').splitlines():
        match = re.match(r'^===== FILE: (.*?) =====\s*$', line)
        if match:
            current = match.group(1).replace('\\', '/')
            sections.setdefault(current, [])
        elif current is not None:
            sections[current].append(line)
    return {path: '\n'.join(lines) for path, lines in sections.items()}


def _changed_lines(patch):
    """헤더와 context를 제외한 실제 추가/삭제 라인만 반환한다."""
    return [line[1:] for line in patch.splitlines()
            if (line.startswith('+') and not line.startswith('+++'))
            or (line.startswith('-') and not line.startswith('---'))]


def _substantive_change(patch):
    """주석/공백만 바뀐 patch는 후보 근거에서 제외한다. 완전한 구문 분석은 아니다."""
    lines = _changed_lines(patch)
    if not lines:
        return False
    meaningful = []
    for line in lines:
        stripped = line.strip()
        if not stripped or stripped.startswith(('//', '*', '/*', '*/', '#')):
            continue
        meaningful.append(re.sub(r'\s+', '', stripped))
    # 같은 코드가 이동/포맷만 변경되었다면 무시
    added = sorted(re.sub(r'\s+', '', x[1:].strip()) for x in patch.splitlines()
                   if x.startswith('+') and not x.startswith('+++') and x[1:].strip())
    removed = sorted(re.sub(r'\s+', '', x[1:].strip()) for x in patch.splitlines()
                     if x.startswith('-') and not x.startswith('---') and x[1:].strip())
    return bool(meaningful) and added != removed


def _file_evidence(item, path, role, patch):
    """파일 역할 + 해당 파일의 실질적 변경 + WBS 식별자를 모두 확인한다."""
    if not patch or not _substantive_change(patch):
        return None
    wrole = _wbs_role(item)
    if wrole == 'base':
        if role not in {'entity', 'repository', 'function'}:
            return None
    elif wrole != role:
        return None
    parts = _task_parts(item)
    if not parts:
        return None
    stem = compact_text(PurePosixPath(path).stem)
    subject = _filename_subject(path, role)
    changed = '\n'.join(_changed_lines(patch))
    if wrole in {'entity', 'repository', 'base'}:
        if any(part == subject or part == stem for part in parts):
            return '파일 역할·이름 일치 및 코드 변경 확인'
        return None
    if wrole == 'frontend':
        aliases = {
            'signup': {'회원가입', '회원가입로그인'},
            'login': {'로그인', '회원가입로그인'},
            'mypage': {'마이페이지', '홈마이페이지'},
            'home': {'홈', '홈마이페이지', 'homechatlist'},
            'chatting': {'채팅방채팅방', '채팅방대기방'},
            'terms': {'약관', '회원가입로그인'},
        }
        if any(part == stem for part in parts):
            return '화면 파일명 일치 및 코드 변경 확인'
        if any(part in aliases.get(stem, set()) for part in parts):
            # Chatting.js는 대기방/채팅방 공용일 수 있으므로 둘 중 하나를 단정하지 않는다.
            return '화면 파일 대응 및 코드 변경 확인 (화면 세부 구분 검토 필요)'
        return None
    if wrole == 'function':
        if any(part == stem or part == subject for part in parts):
            return '파일명 일치 및 코드 변경 확인'
        # WBS의 함수 식별자가 실제 추가/삭제 코드에 나타날 때만 연결한다.
        # 자연어 문장/유사어만으로 함수가 같다고 추정하지 않는다.
        identifiers = set(re.findall(r'\b[A-Za-z_$][A-Za-z0-9_$]*\b', changed))
        for part in parts:
            if re.fullmatch(r'[a-z][a-z0-9_$]*', part) and part in {x.lower() for x in identifiers}:
                return '변경 코드에서 WBS 함수 식별자 확인'
        return None
    if wrole in {'config', 'rag', 'test'}:
        if any(part == stem for part in parts):
            return '파일명 일치 및 코드 변경 확인'
    return None


def _assignee_status(assignee, author):
    names = get_assignee_names(assignee)
    if not names:
        return '미지정'
    if '공통' in names:
        return '공통'
    if not author:
        return '확인 불가'
    return '일치' if author.strip() in names else '불일치'


def find_wbs_candidates(report, wbs_list):
    """File-by-file matching without numeric confidence scores or automatic sheet writes."""
    paths = _file_paths(report.get('files', [])) if isinstance(report, dict) else []
    if not paths:
        return {'match_status': 'REVIEW_REQUIRED', 'candidates': [],
                'reason': '실제 변경 파일이 없어 WBS를 연결할 수 없습니다.'}
    eligible = [(p, _file_role(p)) for p in paths if _file_role(p) not in {'other', 'dto'}]
    if not eligible:
        return {'match_status': 'NEW_TASK_REVIEW', 'candidates': [],
                'reason': 'WBS와 직접 연결할 수 있는 파일 유형이 없습니다.'}
    if all(role == 'config' for _, role in eligible):
        # No blanket match to Member/Login even if SecurityConfig appears.
        eligible = [(p, r) for p, r in eligible if r == 'config']
    patches = _diff_by_file(report.get('diff', ''))
    if not patches:
        return {'match_status': 'REVIEW_REQUIRED', 'candidates': [],
                'reason': '파일별 Git Diff가 없어 변경 내용을 검증할 수 없습니다.'}
    author = str(report.get('author') or '').strip()
    ranked = []
    for item in wbs_list if isinstance(wbs_list, list) else []:
        if not isinstance(item, dict) or not str(item.get('WBS 순번') or '').strip():
            continue
        matched = [(p, evidence) for p, role in eligible
                   if (evidence := _file_evidence(item, p, role, patches.get(p, '')))]
        if not matched:
            continue
        assignee = item.get('담당자', '')
        status = _assignee_status(assignee, author)
        if status == '불일치':
            continue
        evidence = list(dict.fromkeys(e for _, e in matched))
        if status == '일치':
            evidence.append('담당자 일치')
        candidate = {
            'wbs_no': item.get('WBS 순번', ''),
            'category': item.get('구분', ''),
            'description': item.get('설명', ''),
            'target': item.get('목표 명', ''),
            'assignee': assignee,
            'row_number': item.get('_row_number'),
            'assignee_mismatch': False,
            'assignee_status': status,
            'match_evidence': evidence,
            'matched_files': [p for p, _ in matched],
        }
        ranked.append(candidate)
    if not ranked:
        return {'match_status': 'NEW_TASK_REVIEW', 'candidates': [],
                'reason': 'Git Diff와 파일 역할을 함께 검증했으나 WBS 후보가 없습니다. 기존 WBS를 수동 확인하세요.'}
    ranked.sort(key=lambda c: (len(c['matched_files']),
                              c['assignee_status'] == '일치',
                              str(c['wbs_no'])), reverse=True)
    # Even one strong candidate requires review when the commit touches multiple roles.
    matched_roles = {_file_role(p) for c in ranked for p in c['matched_files']}
    certain = len(ranked) == 1 and len(matched_roles) == 1 and len(eligible) == 1
    return {'match_status': 'MATCH_CANDIDATE' if certain else 'REVIEW_REQUIRED',
            'candidates': ranked[:3],
            'reason': ('Git Diff에서 실질적 변경을 확인했습니다. 기록 전 검토가 필요합니다.'
                       if certain else '여러 파일/작업이 포함되어 후보를 수동 검토해야 합니다.')}


def print_match_result(result):
    print('\n========== WBS 매칭 결과 ==========')
    print(f"상태: {result.get('match_status', 'UNKNOWN')}")
    print(f"판단: {result.get('reason', '')}")
    candidates = result.get('candidates', [])
    if not candidates:
        print('매칭 후보가 없습니다.')
        return
    for index, candidate in enumerate(candidates, 1):
        print(f'\n[{index}순위]')
        print(f"WBS: {candidate.get('wbs_no', '')}")
        print(f"구분: {candidate.get('category', '')}")
        print(f"설명: {candidate.get('description', '')}")
        print(f"목표: {candidate.get('target', '')}")
        print(f"담당자: {candidate.get('assignee', '')}")
        print(f"담당자 확인: {candidate.get('assignee_status', '확인 불가')}")
        print('매칭 근거: ' + ', '.join(candidate.get('match_evidence', [])))
        print('관련 파일: ' + ', '.join(candidate.get('matched_files', [])))
