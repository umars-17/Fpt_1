from db import get_db

conn = get_db()
cur = conn.cursor()

email = "shishupalkunal94@gmail.com"
print(f"Checking for user: {email}")

cur.execute("SELECT * FROM users WHERE email = %s", (email,))
user = cur.fetchone()

if user:
    print("✅ User found!")
    print(f"ID: {user['id']}")
    print(f"First Name: {user['first_name']}")
    print(f"Last Name: {user['last_name']}")
    print(f"Email: {user['email']}")
    print(f"Password Hash: {user['password_hash']}")
else:
    print("❌ User NOT found in database.")

cur.close()
conn.close()
