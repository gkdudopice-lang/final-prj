
import os
from pathlib import Path

from dotenv import load_dotenv
from pymongo import MongoClient

# rag 폴더에 있는 .env 파일을 명시적으로 로드
ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(ENV_PATH)

MONGODB_URI = os.getenv("MONGODB_URI")
MONGODB_DATABASE = os.getenv("MONGODB_DATABASE")
MONGODB_COLLECTION = os.getenv("MONGODB_COLLECTION")


if not MONGODB_URI:
    raise ValueError("MONGODB_URI 환경변수가 설정되지 않았습니다.")

if not MONGODB_DATABASE:
    raise ValueError("MONGODB_DATABASE 환경변수가 설정되지 않았습니다.")

if not MONGODB_COLLECTION:
    raise ValueError("MONGODB_COLLECTION 환경변수가 설정되지 않았습니다.")

client = MongoClient(MONGODB_URI)

db = client[MONGODB_DATABASE]
chat_collection = db[MONGODB_COLLECTION]
scenario_chunks_collection = db["scenario_chunks"]

def check_mongodb_connection():
    try:
        client.admin.command("ping")
        print("MongoDB Atlas 연결 성공!")
        return True

    except Exception as e:
        print(f"MongoDB 연결 실패: {e}")
        return False
