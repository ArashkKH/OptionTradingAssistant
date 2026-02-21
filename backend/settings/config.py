import json
import os

SETTINGS_FILE = os.path.join(os.path.dirname(__file__), "api_keys.json")

def load_api_keys():
    if not os.path.exists(SETTINGS_FILE):
        return {"option_samurai": "", "ibkr": ""}
    with open(SETTINGS_FILE, "r") as f:
        return json.load(f)

def save_api_keys(option_samurai_key, ibkr_key):
    with open(SETTINGS_FILE, "w") as f:
        json.dump({
            "option_samurai": option_samurai_key,
            "ibkr": ibkr_key
        }, f, indent=2)

def validate_option_samurai_key(key):
    # Just a placeholder (real validation will need API call later)
    return len(key) > 10

def validate_ibkr_key(key):
    # IBKR doesn't have a simple API key, it uses TWS login - but keep this for structure
    return True
