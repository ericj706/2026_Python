import onnxruntime as ort
import uvicorn
from fastapi import FastAPI
import numpy as np
# 1)
app = FastAPI()
if __name__ == "__main__":
    uvicorn.run("onnx:app", host="127.0.0.1", port=8000, reload=True)

# 2) 
session = ort.InferenceSession("day23/model.onnx") # 세션에 오닉스 저장
from transformers import AutoTokenizer
from langchain_text_splitters import RecursiveCharacterTextSplitter
tokenizer = AutoTokenizer.from_pretrained('jhgan/ko-sroberta-multitask') # 임베딩 모델과 동일
splitter = RecursiveCharacterTextSplitter(
    chunk_size = 150 , chunk_overlap = 25 , separators = ['\n\n','\n','.',' ','']
)
# 3) Rest1 : 벡터 추출
@app.post('/ingest')
async def ingest(body : dict) : # 변수명:타입
    contents = body['contents'] # http body 본문의 content만 추출
    # 1) 청크 , 입력받은 값으로 청크들 만들기
    chunks = splitter.split_text(contents)
    # 2) 토큰나이즈 , 현재 환경에 파이토치 X numpy 사용
    encoded = tokenizer(chunks , padding = True, 
              truncation=True , max_length = 128, return_tensors = 'np')
    # 3) 임베딩 + 평균풀링
    onnx_inputs = {
        # onnx 형식 input:mask
        'input_ids' : encoded['input_ids'].astype(np.int64) , 
        'attention_mask' : encoded['attention_mask'].astype(np.int64)
    }
    ## 코랩 : model_ouput = model(**encoded) # 순전파
    embedding = session.run(None , onnx_inputs)[0]  # [0]첫번째 결과인 토큰 단위 임베딩 추출
    # 평균풀링 , np.expand_dims( )  넘파이 차원 추가 함수
    ## 차원확장
    mask_expanded = np.expand_dims(onnx_inputs['attention_mask'],axis=-1).astype(np.float32)
    ## 유효한 벡터만 계산
    sum_embeded = np.sum(embedding*mask_expanded , axis=1)
    sum_mask = np.clip(np.sum(mask_expanded , axis = 1) , a_min=1e-9 , a_max=None)
    # 최종 벡터
    chunk_vectors = sum_embeded / sum_mask
    # 반환
    return chunk_vectors[0]