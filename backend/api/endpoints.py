from fastapi import FastAPI, HTTPException, Request
from ib_insync import LimitOrder
from fastapi.middleware.cors import CORSMiddleware
from modules.scanner import fetch_strategy_results
from modules.ibkr_service import IBKRService
from pydantic import BaseModel
from typing import List

app = FastAPI()
ibkr_service = IBKRService()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class CancelRequest(BaseModel):
    contracts: list[str]


@app.get("/api/iron-condor")
def get_iron_condor_opportunities():
    return fetch_strategy_results("iron_condor")

@app.get("/ibkr/connect")
async def connect_ibkr():
    try:
        ibkr_service.connect()
        return {"status": "Connected to IBKR"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Model based on expected shape from React `tradeData`
class TradeLeg(BaseModel):
    contract: str
    quantity: int
    bid: float
    ask: float

class TradePayload(BaseModel):
    legs: List[TradeLeg]
    strategy_size: int = 1


@app.post("/ibkr/submit-position")
async def submit_position(payload: TradePayload):
    try:
        if not ibkr_service.is_connected_status():
            ibkr_service.connect()

        orders_summary = []

        for leg in payload.legs:
            try:
                contract = ibkr_service.build_option_contract(leg.contract)
                qualified = ibkr_service.ib.qualifyContracts(contract)
                if not qualified:
                    raise ValueError(f"Failed to qualify contract: {leg.contract}")

                is_sell = leg.quantity < 0
                qty = abs(leg.quantity) * payload.strategy_size
                spread = leg.ask - leg.bid
                limit_price = round(leg.ask - 0.33 * spread if is_sell else leg.bid + 0.33 * spread, 2)

                order = LimitOrder('SELL' if is_sell else 'BUY', qty, limit_price)
                trade = ibkr_service.ib.placeOrder(contract, order)
                ibkr_service.ib.sleep(1)

                orders_summary.append({
                    "contract": leg.contract,
                    "side": "SELL" if is_sell else "BUY",
                    "qty": qty,
                    "limit_price": limit_price,
                    "status": trade.orderStatus.status
                })
            except Exception as leg_err:
                orders_summary.append({
                    "contract": leg.contract,
                    "error": str(leg_err)
                })

        return {
            "status": "Trade processed",
            "orders": orders_summary
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Trade submission failed: {e}")

@app.get("/ibkr/active-strategies")
async def list_active_strategies():
    try:
        strategies = ibkr_service.get_open_trades()
        return {"strategies": strategies}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch positions: {e}")




@app.post("/ibkr/cancel-orders")
async def cancel_orders(cancel_req: CancelRequest):
    try:
        canceled = ibkr_service.cancel_orders_by_contracts(cancel_req.contracts)
        return {"canceled": canceled}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to cancel orders: {e}")


@app.get("/ibkr/all-trades")
async def get_all_trades():
    try:
        trades = ibkr_service.get_all_trades()
        return {"trades": trades}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch all trades: {e}")
