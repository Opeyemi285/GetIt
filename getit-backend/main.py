from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import auth, home, store, orders, cart, messages, errands, runner, addresses

app = FastAPI(title="GetIt API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(home.router)
app.include_router(store.router)
app.include_router(orders.router)
app.include_router(cart.router)
app.include_router(messages.router)
app.include_router(errands.router)
app.include_router(runner.router)
app.include_router(addresses.router)

@app.get("/")
def root():
    return {"status": "GetIt API is running"}

@app.get("/health")
def health_check():
    return {"status": "OK"}