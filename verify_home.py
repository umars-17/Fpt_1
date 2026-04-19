import requests
import psycopg2
from config import Config

# DB URL
DB_URL = Config.DATABASE_URL
FIRM_NAME = "Shark Funded"
API_URL = "http://127.0.0.1:5000/api/firms"

def run_test():
    print("Starting Home API Verification...")
    
    conn = psycopg2.connect(DB_URL)
    cur = conn.cursor()
    
    # 1. Clean DB for Shark Funded
    print("Cleaning DB...")
    # Get user id first? Assuming we delete ALL reviews for this firm for simplified testing?
    # Or just delete mine if I knew my ID. Let's delete ALL for 'Shark Funded' to be sure 
    # (Use with caution in prod, but this is dev/test env).
    cur.execute("DELETE FROM reviews WHERE firm_name = %s", (FIRM_NAME,))
    conn.commit()
    
    # 2. Check API -> Expect 0.0
    print("Checking API (Expect 0.0)...")
    resp = requests.get(API_URL)
    data = resp.json()
    
    shark_firm = next((f for f in data if f['name'] == FIRM_NAME), None)
    if not shark_firm:
        print(f"❌ Firm {FIRM_NAME} not found in API response.")
        return

    print(f"Current Rating: {shark_firm['rating']}")
    if shark_firm['rating'] == 0.0:
        print("✅ Correctly showing 0.0 for no reviews.")
    else:
        print(f"❌ Expected 0.0, got {shark_firm['rating']}")

    # 3. Add Review -> 5 Stars
    print("Adding 5-star review...")
    cur.execute("SELECT id FROM users LIMIT 1")
    user_row = cur.fetchone()
    if user_row:
        user_id = user_row[0]
    else:
        # Create temp
        cur.execute("INSERT INTO users (first_name, email, password_hash) VALUES ('Test', 't@t.com', 'h') RETURNING id")
        user_id = cur.fetchone()[0]
        conn.commit()

    cur.execute("INSERT INTO reviews (user_id, firm_name, rating, review_text) VALUES (%s, %s, %s, %s)", 
                (user_id, FIRM_NAME, 5, "Great!"))
    conn.commit()
    
    # 4. Check API -> Expect 5.0
    print("Checking API (Expect 5.0)...")
    resp = requests.get(API_URL)
    data = resp.json()
    shark_firm = next((f for f in data if f['name'] == FIRM_NAME), None)
    
    print(f"Current Rating: {shark_firm['rating']}")
    if shark_firm['rating'] == 5.0:
        print("✅ Correctly showing 5.0.")
    else:
        print(f"❌ Expected 5.0, got {shark_firm['rating']}")

    # 5. Check Rank Logic (Shark Funded should be near top with 5.0)
    # Filter only non-zero firms to compare or just check if it is #1 (assuming no other 5.0 with more reviews?)
    # or just check that it is better ranked than a 0.0 firm.
    print(f"Shark Funded Rank: {shark_firm['rank']}")
    
    # Simple check: Sort logic check
    # Check if index 0 has highest rating
    first_firm = data[0]
    print(f"Top Firm: {first_firm['name']} - {first_firm['rating']} stars")
    
    if first_firm['rating'] >= shark_firm['rating']:
         print("✅ Sorting by rating seems correct (Top firm has high rating).")
    else:
         print("❌ Sorting logic failed? Top firm has lower rating than Shark Funded.")

    # Cleanup
    print("Cleaning up...")
    cur.execute("DELETE FROM reviews WHERE firm_name = %s", (FIRM_NAME,))
    conn.commit()
    cur.close()
    conn.close()
    print("Done.")

if __name__ == "__main__":
    run_test()
