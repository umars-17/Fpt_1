import psycopg2
from psycopg2.extras import RealDictCursor
from config import Config

def check_reviews():
    try:
        conn = psycopg2.connect(Config.DATABASE_URL, cursor_factory=RealDictCursor)
        cur = conn.cursor()

        # Get all reviews
        cur.execute("""
            SELECT 
                id, user_id, firm_name, rating, 
                account_size, evaluation_type,
                rating_support, rating_conditions, 
                rating_dashboard, rating_payout,
                review_text, created_at
            FROM reviews
            ORDER BY created_at DESC
            LIMIT 10
        """)
        
        reviews = cur.fetchall()
        
        print(f"\n{'='*80}")
        print(f"TOTAL REVIEWS IN DATABASE: {len(reviews)}")
        print(f"{'='*80}\n")
        
        if reviews:
            for idx, review in enumerate(reviews, 1):
                print(f"Review #{idx}")
                print(f"  ID: {review['id']}")
                print(f"  User ID: {review['user_id']}")
                print(f"  Firm: {review['firm_name']}")
                print(f"  Overall Rating: {review['rating']}")
                print(f"  Account Size: {review['account_size']}")
                print(f"  Evaluation Type: {review['evaluation_type']}")
                print(f"  Ratings:")
                print(f"    - Support: {review['rating_support']}")
                print(f"    - Conditions: {review['rating_conditions']}")
                print(f"    - Dashboard: {review['rating_dashboard']}")
                print(f"    - Payout: {review['rating_payout']}")
                print(f"  Review Text: {review['review_text'][:100]}..." if review['review_text'] and len(review['review_text']) > 100 else f"  Review Text: {review['review_text']}")
                print(f"  Created: {review['created_at']}")
                print(f"{'-'*80}\n")
        else:
            print("No reviews found in the database yet.")
        
        cur.close()
        conn.close()
        
    except Exception as e:
        print(f"❌ Error checking reviews: {e}")

if __name__ == "__main__":
    check_reviews()
