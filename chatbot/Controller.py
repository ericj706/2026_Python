from fastapi import APIRouter

router = APIRouter()

# 4) 3)과 결과는 같지만 AI파이프라인 만들기
@router.post("/chain")
async def chain(body: dict):
    from Service import rag_chain

    return rag_chain(body['content'])


# 3) 질문 -> 청크 유사도 -> LLM API REST
@router.post("/rag")
async def rag(body:dict) :
    from Service import rag_gemini

    return rag_gemini(body['contents'])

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
