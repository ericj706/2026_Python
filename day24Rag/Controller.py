from fastapi import APIRouter
router = APIRouter() # 라우터 객체
from Service import (ingest_doc,search_chunks,rag_gemini,
                     rag_chain,rag_agent,rag_pointer,
                     delete_pointer,history_pointer)

# 6-3) 대화 목록 조회(전체 대화 내용 확인)
@router.get('/pointer')     
async def get_pointer(thread_id) :
    return history_pointer(thread_id)

# 6-2) 대화 삭제
@router.delete('/pointer')
async def delete_pointer(thread_id) :
    return delete_pointer(thread_id)

# 6-1) 대화기록 checkpointer
@router.post('/pointer')   # ?thread_id = 방번호
async def rag_pointer(body : dict, thread_id) :
    return rag_pointer(body['contents'], thread_id)

# 5) 랭그래프 
@router.post("/agent")
async def agent( body: dict ):
    return rag_agent( body['contents'] )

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
