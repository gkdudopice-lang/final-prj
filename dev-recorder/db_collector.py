"""Read-only MySQL schema inspection for the final_prj development recorder.

Requires: pip install pymysql python-dotenv
Environment: DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
"""
import os
import pymysql

from pathlib import Path
from dotenv import load_dotenv

PROJECT_ROOT = Path(__file__).resolve().parent.parent
ENV_PATH = PROJECT_ROOT / ".env"

load_dotenv(dotenv_path=ENV_PATH, override=True)

print(f"[환경설정] .env 경로: {ENV_PATH}")
print(f"[환경설정] .env 존재 여부: {ENV_PATH.exists()}")

def connect():
    return pymysql.connect(
        host=os.getenv('DB_HOST', '127.0.0.1'),
        port=int(os.getenv('DB_PORT', '3306')),
        user=os.environ['DB_USER'],
        password=os.environ['DB_PASSWORD'],
        database=os.getenv('DB_NAME', 'final_prj'),
        charset='utf8mb4',
        connect_timeout=5,
        read_timeout=10,
        autocommit=True,
        cursorclass=pymysql.cursors.DictCursor,
    )


def inspect_schema():
    with connect() as conn:
        with conn.cursor() as cursor:
            cursor.execute('SET SESSION TRANSACTION READ ONLY')
            cursor.execute('SELECT DATABASE() AS db_name, VERSION() AS mysql_version')
            info = cursor.fetchone()
            cursor.execute('''
                SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE,
                       COLUMN_KEY, EXTRA
                FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE()
                ORDER BY TABLE_NAME, ORDINAL_POSITION
            ''')
            columns = cursor.fetchall()
            cursor.execute('''
                SELECT TABLE_NAME, INDEX_NAME, COLUMN_NAME, NON_UNIQUE
                FROM information_schema.STATISTICS
                WHERE TABLE_SCHEMA = DATABASE()
                ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX
            ''')
            indexes = cursor.fetchall()
    return info, columns, indexes


def main():
    try:
        info, columns, indexes = inspect_schema()
    except KeyError as exc:
        print(f'[설정 오류] .env에 {exc.args[0]} 값을 설정해 주세요.')
        raise SystemExit(1)
    except pymysql.MySQLError as exc:
        print(f'[연결 실패] MySQL 오류: {exc}')
        raise SystemExit(1)

    tables = {}
    for col in columns:
        tables.setdefault(col['TABLE_NAME'], []).append(col)

    print(f"[연결 성공] DB: {info['db_name']} / MySQL: {info['mysql_version']}")
    print(f'[스키마 확인] 테이블 {len(tables)}개 / 컬럼 {len(columns)}개 / 인덱스 항목 {len(indexes)}개')
    for table, cols in tables.items():
        print(f' - {table}: {len(cols)}개 컬럼')
    print('[안전] 데이터 조회/변경 없이 information_schema만 확인했습니다.')


if __name__ == '__main__':
    main()
