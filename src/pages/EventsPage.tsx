import { useEffect, useState } from 'react';
import { useFamilyStore } from '../store/familyStore';
import { useEventStore } from '../store/eventStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { formatDate } from '../lib/utils';
import type { EventType } from '../types';
import {
  Calendar,
  Plus,
  Gift,
  Heart,
  GraduationCap,
  Star,
  Clock,
  MapPin
} from 'lucide-react';

const eventTypes: { value: EventType; label: string; icon: typeof Gift; color: string }[] = [
  { value: 'birthday', label: 'Birthday', icon: Gift, color: 'text-pink-500' },
  { value: 'wedding', label: 'Wedding', icon: Heart, color: 'text-red-500' },
  { value: 'anniversary', label: 'Anniversary', icon: Heart, color: 'text-purple-500' },
  { value: 'graduation', label: 'Graduation', icon: GraduationCap, color: 'text-blue-500' },
  { value: 'other', label: 'Other', icon: Star, color: 'text-yellow-500' }
];

export function EventsPage() {
  const { currentFamily } = useFamilyStore();
  const {
    upcomingEvents,
    pastEvents,
    loading,
    fetchEvents,
    createEvent,
    deleteEvent
  } = useEventStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<EventType>('birthday');
  const [eventDate, setEventDate] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');

  useEffect(() => {
    if (currentFamily?.id) {
      fetchEvents(currentFamily.id);
    }
  }, [currentFamily?.id, fetchEvents]);

  const handleCreateEvent = async () => {
    if (!title.trim() || !eventDate || !currentFamily) return;

    try {
      await createEvent(
        currentFamily.id,
        title,
        eventType,
        eventDate,
        description,
        location
      );
      setShowCreateModal(false);
      setTitle('');
      setEventType('birthday');
      setEventDate('');
      setDescription('');
      setLocation('');
    } catch (error) {
      console.error('Failed to create event:', error);
    }
  };

  const getEventIcon = (type: EventType) => {
    const eventTypeConfig = eventTypes.find(e => e.value === type);
    const Icon = eventTypeConfig?.icon || Star;
    const color = eventTypeConfig?.color || 'text-gray-500';
    return <Icon className={`w-5 h-5 ${color}`} />;
  };

  const getEventColor = (type: EventType) => {
    const colors: Record<EventType, string> = {
      birthday: 'bg-pink-100 dark:bg-pink-900/20 border-pink-200 dark:border-pink-800',
      wedding: 'bg-red-100 dark:bg-red-900/20 border-red-200 dark:border-red-800',
      anniversary: 'bg-purple-100 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800',
      graduation: 'bg-blue-100 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
      other: 'bg-yellow-100 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
    };
    return colors[type];
  };

  if (!currentFamily) {
    return (
      <Card className="text-center py-12">
        <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
          No Events Yet
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Join a family to start tracking events.
        </p>
      </Card>
    );
  }

  const events = activeTab === 'upcoming' ? upcomingEvents : pastEvents;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Events</h1>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          New Event
        </Button>
      </div>

      <div className="flex gap-2 mb-6">
        <Button
          variant={activeTab === 'upcoming' ? 'primary' : 'secondary'}
          onClick={() => setActiveTab('upcoming')}
        >
          <Clock className="w-4 h-4 mr-2" />
          Upcoming ({upcomingEvents.length})
        </Button>
        <Button
          variant={activeTab === 'past' ? 'primary' : 'secondary'}
          onClick={() => setActiveTab('past')}
        >
          <Calendar className="w-4 h-4 mr-2" />
          Past ({pastEvents.length})
        </Button>
      </div>

      {events.length === 0 ? (
        <Card className="text-center py-12">
          <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No {activeTab === 'upcoming' ? 'Upcoming' : 'Past'} Events
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {activeTab === 'upcoming'
              ? 'Create your first event to track birthdays, weddings, and more.'
              : 'Past events will appear here.'}
          </p>
          {activeTab === 'upcoming' && (
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create First Event
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-4">
          {events.map(event => (
            <Card
              key={event.id}
              className={`border-2 ${getEventColor(event.event_type)}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-white dark:bg-gray-800 flex items-center justify-center shadow-sm">
                    {getEventIcon(event.event_type)}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {event.title}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">
                      {event.event_type}
                    </p>
                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {formatDate(event.event_date)}
                      </div>
                      {event.location && (
                        <div className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {event.location}
                        </div>
                      )}
                    </div>
                    {event.description && (
                      <p className="mt-2 text-gray-600 dark:text-gray-400">
                        {event.description}
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (confirm('Delete this event?')) {
                      deleteEvent(event.id);
                    }
                  }}
                  className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create New Event" size="lg">
        <div className="space-y-4">
          <Input
            label="Event Title"
            placeholder="John's Birthday Party"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Event Type
            </label>
            <div className="grid grid-cols-5 gap-2">
              {eventTypes.map(type => (
                <button
                  key={type.value}
                  onClick={() => setEventType(type.value)}
                  className={`p-3 rounded-lg border-2 flex flex-col items-center gap-1 transition-colors ${
                    eventType === type.value
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
                  }`}
                >
                  <type.icon className={`w-5 h-5 ${type.color}`} />
                  <span className="text-xs text-gray-700 dark:text-gray-300">{type.label}</span>
                </button>
              ))}
            </div>
          </div>

          <Input
            label="Event Date"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
          />

          <Input
            label="Location (optional)"
            placeholder="123 Family Lane, Celebration City"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />

          <Input
            label="Description (optional)"
            placeholder="Details about the event"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="flex gap-3 justify-end pt-4">
            <Button variant="outline" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateEvent}
              loading={loading}
              disabled={!title.trim() || !eventDate}
            >
              Create Event
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
