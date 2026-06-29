import { useEffect, useState } from 'react';
import { useFamilyStore } from '../store/familyStore';
import { useAlbumStore } from '../store/albumStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import {
  Images,
  Plus,
  ArrowLeft,
  Image as ImageIcon,
  Trash2
} from 'lucide-react';

export function AlbumsPage() {
  const { currentFamily } = useFamilyStore();
  const {
    albums,
    currentAlbum,
    loading,
    fetchAlbums,
    createAlbum,
    fetchAlbumPhotos,
    deleteAlbum,
    deletePhoto
  } = useAlbumStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [albumName, setAlbumName] = useState('');
  const [albumDescription, setAlbumDescription] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  useEffect(() => {
    if (currentFamily?.id) {
      fetchAlbums(currentFamily.id);
    }
  }, [currentFamily?.id, fetchAlbums]);

  const handleCreateAlbum = async () => {
    if (!albumName.trim() || !currentFamily) return;

    try {
      await createAlbum(currentFamily.id, albumName, albumDescription);
      setShowCreateModal(false);
      setAlbumName('');
      setAlbumDescription('');
    } catch (error) {
      console.error('Failed to create album:', error);
    }
  };

  const handleOpenAlbum = (albumId: string) => {
    fetchAlbumPhotos(albumId);
  };

  const handleBackToAlbums = () => {
    useAlbumStore.setState({ currentAlbum: null });
  };

  if (!currentFamily) {
    return (
      <Card className="text-center py-12">
        <Images className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
          No Albums Yet
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Join a family to start sharing photos.
        </p>
      </Card>
    );
  }

  if (currentAlbum) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <button
              onClick={handleBackToAlbums}
              className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Albums
            </button>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {currentAlbum.name}
            </h1>
            {currentAlbum.description && (
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                {currentAlbum.description}
              </p>
            )}
          </div>
          <Button variant="danger" size="sm" onClick={() => {
            if (confirm('Delete this album and all its photos?')) {
              deleteAlbum(currentAlbum.id);
            }
          }}>
            <Trash2 className="w-4 h-4 mr-2" />
            Delete Album
          </Button>
        </div>

        {currentAlbum.photos.length === 0 ? (
          <Card className="text-center py-12">
            <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">No photos yet</p>
          </Card>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {currentAlbum.photos.map(photo => (
              <div
                key={photo.id}
                className="relative group aspect-square rounded-lg overflow-hidden cursor-pointer"
                onClick={() => setSelectedPhoto(photo.url)}
              >
                <img
                  src={photo.url}
                  alt={photo.caption || 'Photo'}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm('Delete this photo?')) {
                        deletePhoto(photo.id);
                      }
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                {photo.caption && (
                  <p className="absolute bottom-0 left-0 right-0 p-2 bg-black/50 text-white text-sm">
                    {photo.caption}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Albums</h1>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          New Album
        </Button>
      </div>

      {albums.length === 0 ? (
        <Card className="text-center py-12">
          <Images className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No Albums Yet
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Create an album to start sharing photos with your family.
          </p>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create First Album
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {albums.map(album => (
            <Card
              key={album.id}
              padding="none"
              hover
              onClick={() => handleOpenAlbum(album.id)}
              className="overflow-hidden cursor-pointer"
            >
              <div className="aspect-square bg-gray-100 dark:bg-gray-700">
                {album.photos[0] ? (
                  <img
                    src={album.photos[0].url}
                    alt={album.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Images className="w-12 h-12 text-gray-400" />
                  </div>
                )}
              </div>
              <div className="p-3">
                <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                  {album.name}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {album.photo_count} photo{album.photo_count !== 1 ? 's' : ''}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create New Album">
        <div className="space-y-4">
          <Input
            label="Album Name"
            placeholder="Family Vacation 2024"
            value={albumName}
            onChange={(e) => setAlbumName(e.target.value)}
          />
          <Input
            label="Description (optional)"
            placeholder="Summer vacation photos"
            value={albumDescription}
            onChange={(e) => setAlbumDescription(e.target.value)}
          />
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateAlbum} loading={loading}>
              Create Album
            </Button>
          </div>
        </div>
      </Modal>

      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <img
            src={selectedPhoto}
            alt="Full size"
            className="max-w-full max-h-full object-contain"
          />
          <button
            className="absolute top-4 right-4 text-white"
            onClick={() => setSelectedPhoto(null)}
          >
            X
          </button>
        </div>
      )}
    </div>
  );
}
