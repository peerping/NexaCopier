#!/usr/bin/env python3
"""
NexaCopier Universal Institutional Bridge (Fortex / LMAX FIX / FXCM / Custom REST)
Streams real-time Master/Slave account equity & open positions to https://nexacopier.com
and executes incoming sub-second copy commands with zero VPS lock-in.

Usage:
  NEXA_TOKEN="nx_ea_your_token_here" python3 nexacopier_bridge.py
"""
import json
import os
import time
import urllib.request

API_BASE = os.environ.get("NEXA_API_URL", "https://nexacopier.com").rstrip("/")
EA_TOKEN = os.environ.get("NEXA_TOKEN", "").strip()


def post_json(path: str, payload: dict) -> dict:
    req = urllib.request.Request(
        f"{API_BASE}{path}",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=8) as resp:
        return json.loads(resp.read().decode("utf-8"))


def get_broker_snapshot() -> dict:
    """Plug your Fortex WebSocket/REST, LMAX FIX, or FXCM SDK state reader here."""
    return {
        "balance": 0.0,
        "equity": 0.0,
        "freeMargin": 0.0,
        "currency": "USD",
        "positions": [],
    }


def execute_broker_command(cmd: dict) -> tuple[bool, str]:
    """Plug your Fortex / LMAX / FXCM order placement call here."""
    print(f"[NexaCopier Bridge] Executing {cmd.get('type')} {cmd.get('side')} {cmd.get('lots')} {cmd.get('symbol')}")
    return True, "Executed"


def main():
    if not EA_TOKEN:
        raise SystemExit("Set NEXA_TOKEN='nx_ea_...' from your NexaCopier Cockpit.")
    print(f"[NexaCopier Bridge] Connected to {API_BASE} with token {EA_TOKEN[:12]}...")
    while True:
        try:
            snap = get_broker_snapshot()
            res = post_json(
                "/api/ea/heartbeat",
                {
                    "eaToken": EA_TOKEN,
                    "balance": snap["balance"],
                    "equity": snap["equity"],
                    "freeMargin": snap["freeMargin"],
                    "currency": snap["currency"],
                    "openTrades": len(snap["positions"]),
                    "positions": snap["positions"],
                },
            )
            for cmd in res.get("commands", []):
                ok, msg = execute_broker_command(cmd)
                post_json(
                    "/api/ea/ack",
                    {"eaToken": EA_TOKEN, "commandId": cmd["id"], "ok": ok, "message": msg},
                )
        except Exception as exc:
            print(f"[NexaCopier Bridge] Retry after warning: {exc}")
        time.sleep(0.5)


if __name__ == "__main__":
    main()
