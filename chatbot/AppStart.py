from pathlib import Path

import uvicorn
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from Controller import router

app = FastAPI()
app.include_router(router)
frontend = Path(__file__).resolve().parent / "frontend"
app.mount("/static", StaticFiles(directory=frontend), name="static")


@app.get("/", include_in_schema=False)
def home():
    return FileResponse(frontend / "index.html")


@app.get("/rooms", include_in_schema=False)
def rooms():
    return FileResponse(frontend / "rooms.html")

# 1) fastAPI 실행
if __name__ == "__main__":
    uvicorn.run("AppStart:app",
                host = "127.0.0.1",
                port = 8000,
                reload = True )
