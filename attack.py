import requests
import threading

TARGET_URL = "http://localhost:8000/api/system/trust-status"
THREADS = 300

def send_request():
    try:
        requests.get(TARGET_URL, timeout=2)
    except Exception:
        pass

print("=" * 50)
print("  CONSTRUCTGUARD — LIVE HTTP FLOOD SIMULATION")
print(f"  Target : {TARGET_URL}")
print(f"  Threads: {THREADS} concurrent requests")
print("=" * 50)
print("Launching attack... watch the Dashboard!")
print()

threads = [threading.Thread(target=send_request) for _ in range(THREADS)]
for t in threads:
    t.start()
for t in threads:
    t.join()

print("Attack complete. S007 should now appear on the Dashboard.")
print("Click EXECUTE to remediate and watch URES recover.")
