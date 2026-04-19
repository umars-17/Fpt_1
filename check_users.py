from db import get_db

conn = get_db()
cur = conn.cursor()
cur.execute("SELECT id, first_name, last_name, email FROM users ORDER BY id")
users = cur.fetchall()

print("\n" + "="*60)
print("ALL USERS IN DATABASE:")
print("="*60)

for user in users:
    print(f"ID: {user['id']}")
    print(f"First Name: '{user['first_name']}'")
    print(f"Last Name: '{user['last_name']}'")
    print(f"Email: {user['email']}")
    print(f"First Letter: '{user['first_name'][0] if user['first_name'] else 'N/A'}'")
    print("-" * 60)

cur.close()
conn.close()
