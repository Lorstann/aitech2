from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import admin, auth, evaluations, files, ideas, stages, users

app = FastAPI(title="InnovatEPAM Portal API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://localhost:\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(ideas.router, prefix="/ideas", tags=["ideas"])
app.include_router(evaluations.router, prefix="", tags=["evaluations"])
app.include_router(stages.router, prefix="", tags=["stages"])
app.include_router(files.router, prefix="", tags=["files"])
app.include_router(users.router, prefix="/users", tags=["users"])
app.include_router(admin.router, prefix="/admin", tags=["admin"])


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
