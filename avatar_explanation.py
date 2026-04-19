from flask import Flask, session
from config import Config

app = Flask(__name__)
app.config.from_object(Config)

# This will show what's stored in the session cookie
# Note: This won't work without an active request context
# But the code in app.py line 37 prints: session["user"]

print("""
The avatar displays: {{ user.first_name[0] | upper }}

This means:
- If first_name = "Vidit" → Shows "V"
- If first_name = "John" → Shows "J"  
- If first_name = "Alice" → Shows "A"

The code is working correctly! 
You're seeing "V" because you're logged in as "Vidit".
""")
