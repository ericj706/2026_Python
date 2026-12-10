from fastapi import APIRouter
router = APIRouter() # 라우터 객체
from Service import (ingest_doc,search_chunks,rag_gemini)

# 4) 3)과 결과는 같지만 AI파이프라인 만들기
@router.post("/chain")
async def chain(body: dict):
    return rag_chain(body['content'])


# 3) 질문 -> 청크 유사도 -> LLM API REST
@router.post("/rag")
async def rag(body:dict) :
    return rag_gemini(body['contents'])

# 2) 질문 -> 청크 유사도 조회 REST
@router.post("/search")
async def search(body:dict) :
    contents = body['contents']
    results = search_chunks(contents)
    return {'질문':contents , '결과': results}


# 1) 원문 -> 벡터 저장 REST
@router.post("/ingest")
async def ingest(body : dict) :
    return ingest_doc(body['contents'])
