import psycopg2
import requests
import time
import sys

# DB Creds from config.py
DB_URL = "postgresql://fpt_db1_user:Uf02a6IEQvy0sLf0jXf8JsmdhJFan7fn@dpg-d5l7f1mr433s73f21mk0-a.singapore-postgres.render.com/fpt_db1"

FIRM_NAME = "Shark Funded"
# Handling space in URL for requests
FIRM_URL = "http://127.0.0.1:5000/firm/Shark%20Funded"

LOG_FILE = "verification_direct_log.txt"

def log(msg):
    print(msg)
    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(msg + "\n")

def run_test():
    # Clear log
    with open(LOG_FILE, "w", encoding="utf-8") as f:
        f.write("Starting Direct Verification...\n")

    conn = None
    try:
        log("Connecting to DB...")
        conn = psycopg2.connect(DB_URL)
        cur = conn.cursor()
        log("Connected.")

        # Create user if needed
        email = "test_rating_bot_direct@example.com"
        cur.execute("SELECT id FROM users WHERE email = %s", (email,))
        user = cur.fetchone()
        if not user:
            log("Creating new user...")
            cur.execute("INSERT INTO users (first_name, last_name, email, password_hash) VALUES (%s, %s, %s, %s) RETURNING id", 
                        ('Test', 'Bot', email, 'hash'))
            user_id = cur.fetchone()[0]
            conn.commit()
        else:
            user_id = user[0]
        log(f"User ID: {user_id}")

        # Clean reviews for this firm/user combo
        cur.execute("DELETE FROM reviews WHERE firm_name = %s AND user_id = %s", (FIRM_NAME, user_id))
        conn.commit()

        # Check Initial State
        log(f"Fetching {FIRM_URL}...")
        try:
            resp = requests.get(FIRM_URL)
            log(f"Response Code: {resp.status_code}")
            
            # Since firm might have other reviews in DB (I am only deleting MINE), 
            # I cannot strictly assert 0.0 unless I know DB is empty.
            # But I can assert that adding my review CHANGES the content.
            
            initial_content = resp.text
            if "0.0" in initial_content:
                log("Initial rating is 0.0.")
            else:
                # Extract current rating maybe?
                log("Initial rating is NOT 0.0 (maybe other reviews exist).")
                
        except Exception as e:
            log(f"Request failed: {e}")
            return

        # Insert 5-star
        log("Inserting 5-star review...")
        cur.execute("INSERT INTO reviews (user_id, firm_name, rating, review_text) VALUES (%s, %s, %s, %s)", 
                    (user_id, FIRM_NAME, 5, "Excellent!"))
        conn.commit()
        
        # Check
        resp = requests.get(FIRM_URL)
        if "5.0" in resp.text:
             log("✅ Found '5.0' after update (Assuming verified successfully if it was 0 or updated correctly).")
        else:
             log("❌ Did NOT find '5.0'.")
             # snippet
             log(f"Snippet: {resp.text[:200]}...")

        # Insert 1-star
        log("Inserting 1-star review...")
        cur.execute("INSERT INTO reviews (user_id, firm_name, rating, review_text) VALUES (%s, %s, %s, %s)", 
                    (user_id, FIRM_NAME, 1, "Poor!"))
        conn.commit()

        # Check (Average of 5 and 1 -> 3.0)
        resp = requests.get(FIRM_URL)
        if "3.0" in resp.text:
             log("✅ Found '3.0' after second review.")
        else:
             log("❌ Did NOT find '3.0'.")

        # Cleanup
        log("Cleaning up...")
        cur.execute("DELETE FROM reviews WHERE firm_name = %s AND user_id = %s", (FIRM_NAME, user_id))
        conn.commit()
        log("Done.")

    except Exception as e:
        log(f"❌ Error: {e}")
        import traceback
        with open(LOG_FILE, "a") as f:
            traceback.print_exc(file=f)
    finally:
        if conn: conn.close()

if __name__ == "__main__":
    run_test()
