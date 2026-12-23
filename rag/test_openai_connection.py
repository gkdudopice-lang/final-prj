
import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

api_key = os.getenv("OPENAI_API_KEY")
model = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")

if not api_key:
    raise RuntimeError("OPENAI_API_KEY가 설정되지 않았습니다.")

client = OpenAI(api_key=api_key)

response = client.responses.create(
    model=model,
    input="안녕하세요. 연결 테스트입니다. 짧게 답변해 주세요.",
    max_output_tokens=100
)

print("OpenAI API 연결 성공!")
print("AI 응답:", response.output_text)
