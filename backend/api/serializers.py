from rest_framework import serializers
from .models import SavedAnime, SavedCollection

class SavedAnimeSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedAnime
        fields = ['id', 'anime_id', 'title', 'image_url', 'status', 'saved_at', 'rating', 'genres', 'num_episodes', 'average_episode_duration']

class SavedCollectionSerializer(serializers.ModelSerializer):
    animes = SavedAnimeSerializer(many=True, read_only=True)
    class Meta:
        model = SavedCollection
        fields = ['id', 'title', 'description', 'animes', 'created_at']
