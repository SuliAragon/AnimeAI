import os
import django
import sys
import csv
import io
from django.test import RequestFactory

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'anime_backend.settings')
django.setup()

from api.models import SavedAnime
from api.views import ExportCSVView, ImportCSVView

def verify_csv_feature():
    print("Starting CSV Verification...")
    
    # 1. Setup Data
    anime_id = 12345
    title = "CSV Test Anime"
    SavedAnime.objects.filter(anime_id=anime_id).delete() # Cleanup
    
    SavedAnime.objects.create(
        anime_id=anime_id,
        title=title,
        image_url="http://test.com/img.jpg",
        status="watching",
        rating=5,
        genres="Action, Comedy"
    )
    print("-> Created test data.")

    # 2. Test Export
    factory = RequestFactory()
    request = factory.get('/api/export-csv/')
    view = ExportCSVView.as_view()
    response = view(request)
    
    content = response.content.decode('utf-8')
    print("-> Exported CSV content:")
    print(content)
    
    if title not in content:
        print("FAILURE: Exported CSV does not contain test anime.")
        return False
        
    print("-> Export verification passed.")

    # 3. Test Import
    # Clear data
    SavedAnime.objects.filter(anime_id=anime_id).delete()
    if SavedAnime.objects.filter(anime_id=anime_id).exists():
        print("FAILURE: Could not clear test data.")
        return False
    print("-> Cleared test data.")

    # Prepare Upload
    csv_file = io.BytesIO(response.content)
    csv_file.name = 'test.csv'
    
    request = factory.post('/api/import-csv/', {'file': csv_file})
    view = ImportCSVView.as_view()
    response = view(request)
    
    if response.status_code == 200:
        print(f"-> Import Response: {response.data}")
        
        # Verify persistence
        obj = SavedAnime.objects.filter(anime_id=anime_id).first()
        if obj:
            print(f"-> Found imported object: {obj.title}, Rating: {obj.rating}, Genres: {obj.genres}")
            if obj.rating == 5 and obj.genres == "Action, Comedy":
                 print("SUCCESS: Full cycle verification passed!")
                 obj.delete() # Cleanup
                 return True
            else:
                 print("FAILURE: Imported data mismatches.")
                 return False
        else:
            print("FAILURE: Object not found after import.")
            return False
    else:
        print(f"FAILURE: Import request failed: {response.data}")
        return False

if __name__ == "__main__":
    verify_csv_feature()
