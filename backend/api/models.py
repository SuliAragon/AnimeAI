from django.db import models

class SavedAnime(models.Model):
    anime_id = models.IntegerField(unique=True)
    title = models.CharField(max_length=255)
    image_url = models.URLField(blank=True, null=True)
    saved_at = models.DateTimeField(auto_now_add=True)
    rating = models.IntegerField(null=True, blank=True)
    genres = models.TextField(null=True, blank=True)
    num_episodes = models.IntegerField(null=True, blank=True)
    average_episode_duration = models.IntegerField(null=True, blank=True) # in seconds

    PLAN_TO_WATCH = 'plan_to_watch'
    WATCHING = 'watching'
    COMPLETED = 'completed'
    DROPPED = 'dropped'

    STATUS_CHOICES = [
        (PLAN_TO_WATCH, 'Plan to Watch'),
        (WATCHING, 'Watching'),
        (COMPLETED, 'Completed'),
        (DROPPED, 'Dropped'),
    ]

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=PLAN_TO_WATCH,
    )

    def __str__(self):
        return self.title

class SavedCollection(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    animes = models.ManyToManyField(SavedAnime)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title
