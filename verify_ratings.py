import requests
import re

BASE_URL = "http://127.0.0.1:5000"
LOGIN_URL = f"{BASE_URL}/login"
ADD_REVIEW_URL = f"{BASE_URL}/add-review"
FIRM_NAME = "Shark Funded" 
FIRM_URL = f"{BASE_URL}/firm/{FIRM_NAME}"

# User credentials (assuming these exist or I can register, but using existing user is better)
# I saw a user login in the logs: "Email: 'umar@example.com'" (just a guess, or I can see from previous context if available)
# Actually, I don't have a guaranteed user. I will try to sign up a test user first.

def run_test():
    with open("verification_log.txt", "w", encoding="utf-8") as log:
        log.write("Starting test...\n")
        try:
            from app import app, get_db
            
            with app.app_context():
                log.write("App context created. Connecting to DB...\n")
                conn = get_db()
                cur = conn.cursor()
                log.write("DB Connected.\n")
                
                # Check user
                email = "test_rating_bot@example.com"
                cur.execute("SELECT id FROM users WHERE email = %s", (email,))
                user = cur.fetchone()
                if not user:
                    log.write("Creating temp user...\n")
                    cur.execute("INSERT INTO users (first_name, last_name, email, password_hash) VALUES (%s, %s, %s, %s) RETURNING id", 
                                ('Test', 'Bot', email, 'hash'))
                    user_id = cur.fetchone()['id']
                    conn.commit()
                else:
                    user_id = user['id']
                log.write(f"User ID: {user_id}\n")

                # Clean start
                cur.execute("DELETE FROM reviews WHERE firm_name = %s AND user_id = %s", (FIRM_NAME, user_id))
                conn.commit()
                
                log.write(f"Fetching {FIRM_URL} for initial state...\n")
                response = requests.get(FIRM_URL)
                log.write(f"Response Status: {response.status_code}\n")
                
                # Check for 0.0 or effectively 0. (Shark Funded might have existing reviews from other users! 
                # The JSON had 35 total reviews. If the DB is empty for everyone else, my code returns 0.
                # If DB has data from others, it won't be 0.
                # Assuming DB is empty except for what I add, or populated?
                # The prompt said "If the firm is having zero reviews in DB, give it zero".
                # If I just implemented it, and didn't migrate JSON data to DB, then DB should be empty!
                # So it SHOULD show 0.0.
                
                if "0.0" in response.text and ("0 total reviews" in response.text or "0 total reviews" in response.text):
                     log.write("✅ Initial State: 0.0 and 0 reviews confirmed.\n")
                else:
                     log.write(f"⚠️ Initial State: Expected 0.0 but found content. Maybe DB not empty? Code: {response.status_code}\n")
                     # Log a snippet
                     snippet = response.text[0:500].replace('\n', ' ')
                     log.write(f"Snippet: {snippet}...\n")

                # Review 1: 5 Stars
                log.write("Inserting 5-star review...\n")
                cur.execute("INSERT INTO reviews (user_id, firm_name, rating, review_text) VALUES (%s, %s, %s, %s)", 
                            (user_id, FIRM_NAME, 5, "Good"))
                conn.commit()
                
                response = requests.get(FIRM_URL)
                # If clean DB, should be 5.0 (1 review). If not clean, it will average.
                # But we can check if it CHANGED or contains the new count?
                log.write(f"After 5-star review. Checking content...\n")
                if '5.0' in response.text:
                    log.write("✅ Found '5.0' rating.\n")
                else:
                    log.write(f"❌ '5.0' not found.\n")

                # Review 2: 1 Star
                log.write("Inserting 1-star review...\n")
                cur.execute("INSERT INTO reviews (user_id, firm_name, rating, review_text) VALUES (%s, %s, %s, %s)", 
                            (user_id, FIRM_NAME, 1, "Bad"))
                conn.commit()
                
                response = requests.get(FIRM_URL)
                log.write(f"After 1-star review. Checking content...\n")
                # If clean, average (5+1)/2 = 3.0.
                if '3.0' in response.text:
                    log.write("✅ Found '3.0' rating.\n")
                else:
                    log.write(f"❌ '3.0' not found.\n")
                
                # Clean up
                log.write("Cleaning up...\n")
                cur.execute("DELETE FROM reviews WHERE firm_name = %s AND user_id = %s", (FIRM_NAME, user_id))
                conn.commit()
                log.write("Done.\n")
                
        except Exception as e:
            log.write(f"❌ EXCEPTION: {e}\n")
            import traceback
            traceback.print_exc(file=log)

if __name__ == "__main__":
    run_test()
