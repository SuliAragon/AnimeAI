from django.urls import path
from .views import MyListView, SaveAnimeView, ChatBridgeView, UpdateStatusView, StatsView, ExportCSVView, ImportCSVView, SmartCollectionsView, SearchAnimeView, ScheduleView, DeleteAnimeView

urlpatterns = [
    path('my-list/', MyListView.as_view(), name='my-list'),
    path('save-anime/', SaveAnimeView.as_view(), name='save-anime'),
    path('chat/', ChatBridgeView.as_view(), name='chat'),
    path('update-status/<int:anime_id>/', UpdateStatusView.as_view(), name='update-status'),
    path('delete-anime/<int:anime_id>/', DeleteAnimeView.as_view(), name='delete-anime'),
    path('stats/', StatsView.as_view(), name='stats'),
    path('export-csv/', ExportCSVView.as_view(), name='export-csv'),
    path('import-csv/', ImportCSVView.as_view(), name='import-csv'),
    path('collections/', SmartCollectionsView.as_view(), name='smart-collections'),
    path('search-anime/', SearchAnimeView.as_view(), name='search-anime'),
    path('schedule-recommendation/', ScheduleView.as_view(), name='schedule-recommendation'),
]
