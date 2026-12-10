import io
import os
import numpy as np
import onnxruntime as ort
import uvicorn
from fastapi import FastAPI, UploadFile
from PIL import Image, ImageOps

app = FastAPI()

session = ort.InferenceSession("best.onnx")
model_name = session.get_inputs()[0].name

@app.post("/onnx")
async def onnx(file: UploadFile):
    image_bytes = await file.read()
    img = Image.open(io.BytesIO(image_bytes))
    
    # 1) 사진 회전 정보(EXIF) 자동 보정 (가로/세로 뒤집힘 방지)
    img = ImageOps.exif_transpose(img).convert("RGB")
    img = ImageOps.pad(img, (640, 640), color=(114, 114, 114))

    img = np.array(img, dtype=np.float32) / 255.0
    img = np.transpose(img, (2, 0, 1))
    tensor = np.expand_dims(img, axis=0)

    raw_output = session.run(None, {model_name: tensor})[0]
    preds = raw_output[0]

    detections = []
    for row in preds:
        score = float(row[4])
        class_id = int(row[5])

        # 2) 임계값을 0.25로 낮추고, 모든 class_id를 함께 확인
        if score >= 0.25 and class_id == 0:
            detections.append({
                "클래스ID": class_id,
                "신뢰도": round(score, 4),
                "좌표": [int(row[0]), int(row[1]), int(row[2]), int(row[3])]
            })

    return {
        "출력텐서_모양": list(raw_output.shape),
        "탐지개수": len(detections),
        "탐지목록": detections
    }

if __name__ == "__main__":
    day22_dir = os.path.dirname(os.path.abspath(__file__))
    uvicorn.run("helmet_onnx:app", host="127.0.0.1", port=8000, reload=True, reload_dirs=[day22_dir])