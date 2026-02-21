# IBKR_Service.py

from ib_insync import IB, Stock, Option, MarketOrder, LimitOrder, util
from typing import Optional, List, Dict

class IBKRService:
    def __init__(self, host: str = '127.0.0.1', port: int = 7497, client_id: int = 1):
        self.host = host
        self.port = port
        self.client_id = client_id
        self.ib = IB()
        self.is_connected = False

    def connect(self) -> bool:
        try:
            util.startLoop()  # <<< THIS FIXES the asyncio conflict
            self.ib.connect(self.host, self.port, clientId=self.client_id)
            self.is_connected = True
            return True
        except Exception as e:
            print(f"Error connecting to IBKR: {e}")
            self.is_connected = False
            return False

    def disconnect(self):
        self.ib.disconnect()
        self.is_connected = False

    def get_option_chain(self, symbol: str) -> Optional[Dict]:
        if not self.is_connected:
            self.connect()

        stock = Stock(symbol, 'SMART', 'USD')
        self.ib.qualifyContracts(stock)
        chains = self.ib.reqSecDefOptParams(stock.symbol, '', stock.secType, stock.conId)

        if not chains:
            return None

        return chains[0].__dict__

    def place_market_order(self, contract, quantity: int, action: str):
        if not self.is_connected:
            self.connect()
        order = MarketOrder(action, quantity)
        trade = self.ib.placeOrder(contract, order)
        self.ib.sleep(1)
        return trade.orderStatus.status

    def get_option_contract(self, symbol: str, expiry: str, strike: float, right: str) -> Option:
        # right: 'C' or 'P'
        return Option(symbol, expiry, strike, right, 'SMART')

    def get_order_status(self, order_id: int):
        order = next((o for o in self.ib.openOrders() if o.orderId == order_id), None)
        if order:
            return order.orderStatus.status
        return "Order not found"

    def is_connected_status(self):
        return self.ib.isConnected()
    
    def build_option_contract(self, contract_str: str) -> Option:
        """
        Parses OCC-style contract string, e.g. 'NFLX250613P1020' or 'AAPL240517C175000'
        """
        import re
        match = re.match(r"^([A-Z]+)(\d{6})([CP])(\d+)$", contract_str)
        if not match:
            raise ValueError(f"Invalid contract format: {contract_str}")

        symbol, date, right, strike_raw = match.groups()
        expiry = f"20{date}"  # already correct

        # This fixes the bug: correctly parse strike
        strike = float(strike_raw)
        if len(strike_raw) <= 4:  # e.g., "1020" → 1020.0
            strike = float(strike_raw)
        elif len(strike_raw) == 8:
            # padded OCC strike e.g. "00102000"
            strike = float(strike_raw) / 1000
        else:
            raise ValueError(f"Unrecognized strike format: {strike_raw}")

        return Option(symbol, expiry, strike, right, 'SMART')

    def get_open_trades(self):
        if not self.is_connected_status():
            self.connect()

        self.ib.reqPositions()
        self.ib.sleep(1)

        positions = self.ib.positions()
        active = []

        for pos in positions:
            contract = pos.contract
            if contract.secType == 'OPT' and pos.position != 0:
                market_price = self.ib.reqMktData(contract, "", False, False).last
                unrealized = (market_price - pos.avgCost) * pos.position if market_price else None
                active.append({
                    "symbol": contract.symbol,
                    "contract": contract.localSymbol,
                    "expiry": contract.lastTradeDateOrContractMonth,
                    "strike": contract.strike,
                    "right": contract.right,
                    "quantity": pos.position,
                    "avg_cost": pos.avgCost,
                    "market_price": market_price,
                    "unrealized_pl": unrealized,
                })

        return active
    
    def cancel_orders_by_contracts(self, contract_ids: list):
        if not self.is_connected_status():
            self.connect()

        open_orders = self.ib.openTrades()
        canceled = []

        for trade in open_orders:
            if trade.contract.localSymbol in contract_ids:
                self.ib.cancelOrder(trade.order)
                canceled.append(trade.contract.localSymbol)

        return canceled



def get_all_trades(self):
    if not self.is_connected_status():
        self.connect()

    self.ib.reqOpenOrders()
    self.ib.sleep(1)

    # Open & Pending orders
    open_trades = self.ib.openTrades()

    # Completed: Filled / Cancelled
    completed_orders = self.ib.completedOrders()

    all_trades = []

    for trade in open_trades:
        all_trades.append({
            "source": "open",
            "status": trade.orderStatus.status,
            "contract": trade.contract.localSymbol,
            "symbol": trade.contract.symbol,
            "expiry": trade.contract.lastTradeDateOrContractMonth,
            "strike": trade.contract.strike,
            "right": trade.contract.right,
            "side": trade.order.action,
            "quantity": trade.order.totalQuantity,
            "limit_price": trade.order.lmtPrice,
        })

    for order, order_state in completed_orders:
        contract = order.contract
        if contract.secType == 'OPT':
            all_trades.append({
                "source": "completed",
                "status": order_state.status,
                "contract": contract.localSymbol,
                "symbol": contract.symbol,
                "expiry": contract.lastTradeDateOrContractMonth,
                "strike": contract.strike,
                "right": contract.right,
                "side": order.action,
                "quantity": order.totalQuantity,
                "limit_price": order.lmtPrice,
            })

    return all_trades
