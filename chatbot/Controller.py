from fastapi import APIRouter, HTTPException, Request, Response

router = APIRouter()
from Service import (ingest_doc,search_chunks,rag_gemini,
                     rag_chain,rag_agent,rag_pointer,
                     delete_pointer,history_pointer,list_rooms)

@router.get('/api/rooms')
def get_rooms(request: Request, response: Response):
    if not request.client or request.client.host not in ('127.0.0.1', '::1'):
        raise HTTPException(403, '로컬에서만 대화방 목록을 조회할 수 있습니다.')
    response.headers['Cache-Control'] = 'no-store'
    return list_rooms()

# 6-3) 대화 목록 조회(전체 대화 내용 확인)
@router.get('/pointer')     
async def pointer3(thread_id:str) :
    return history_pointer(thread_id)

# 6-2) 대화 삭제
@router.delete('/pointer')
async def pointer2(thread_id:str) :
    return delete_pointer(thread_id)

# 6-1) 대화기록 checkpointer
@router.post('/pointer')   # ?thread_id = 방번호
async def pointer1(body : dict, thread_id:str) :
    return rag_pointer(body['contents'], thread_id)

# 5) 랭그래프 
@router.post("/agent")
async def agent( body: dict ):
    return rag_agent( body['contents'] )

# 4) 3)과 결과는 같지만 AI파이프라인 만들기
@router.post("/chain")
async def chain(body: dict):
    from Service import rag_chain

    return rag_chain(body['content'])


# 3) 질문 -> LangGraph 도구 실행 -> 답변
@router.post("/rag")
def rag(body: dict):
    from Service import rag_agent

    return rag_agent(body["contents"])

# 2) 질문 -> 청크 유사도 조회 REST
@router.post("/search")
async def search(body:dict) :
    from Service import search_chunks

    contents = body['contents']
    results = search_chunks(contents)
    return {'질문':contents , '결과': results}


# 1) 원문 -> 벡터 저장 REST
@router.post("/ingest")
async def ingest(body : dict) :
    from Service import ingest_doc

    return ingest_doc(body['contents'])
