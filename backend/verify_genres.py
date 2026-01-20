import os
import django
import sys

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'anime_backend.settings')
django.setup()

from api.models import SavedAnime

def verify_genre_saving():
    try:
        # Simulate LLM output arguments
        arguments = {
            'anime_id': 999999,
            'title': 'Genre Test Anime',
            'image_url': 'http://example.com/image.jpg',
            'status': 'plan_to_watch',
            'genres': ['Action', 'Adventure', 'Fantasy']
        }

        print(f"Simulating save_anime with genres: {arguments['genres']}")

        # Simulate the logic in views.py
        obj, created = SavedAnime.objects.update_or_create(
            anime_id=arguments.get('anime_id'),
            defaults={
                'title': arguments.get('title'),
                'image_url': arguments.get('image_url'),
                'genres': ", ".join(arguments.get('genres', [])), # This is the key change
                'status': arguments.get('status', 'plan_to_watch')
            }
        )

        print(f"Saved: {obj.title} (ID: {obj.anime_id})")
        print(f"Stored Genres: '{obj.genres}'")

        expected_genres = "Action, Adventure, Fantasy"
        if obj.genres == expected_genres:
            print("SUCCESS: Genres saved correctly!")
            
            # Cleanup
            obj.delete()
            print("Cleanup: Test entry deleted.")
            return True
        else:
            print(f"FAILURE: Genres mismatch. Expected '{expected_genres}', got '{obj.genres}'")
            return False

    except Exception as e:
        print(f"Error during verification: {e}")
        return False

if __name__ == "__main__":
    verify_genre_saving()
