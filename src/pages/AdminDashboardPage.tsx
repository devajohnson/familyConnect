import { useEffect } from 'react';
import { useFamilyStore } from '../store/familyStore';
import { useFeedStore } from '../store/feedStore';
import { useEventStore } from '../store/eventStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { formatDate } from '../lib/utils';
import {
  Users,
  FileText,
  Images,
  Calendar,
  Shield,
  UserCheck,
  UserX,
  Settings
} from 'lucide-react';

export function AdminDashboardPage() {
  const {
    currentFamily,
    familyMembers,
    fetchFamilyMembers,
    updateMemberStatus,
    regenerateInviteCode
  } = useFamilyStore();
  const { posts, fetchPosts } = useFeedStore();
  const { events, fetchEvents } = useEventStore();

  useEffect(() => {
    if (currentFamily?.id) {
      fetchFamilyMembers(currentFamily.id);
      fetchPosts(currentFamily.id, true);
      fetchEvents(currentFamily.id);
    }
  }, [currentFamily?.id, fetchFamilyMembers, fetchPosts, fetchEvents]);

  if (!currentFamily || currentFamily.membership?.role !== 'admin') {
    return (
      <Card className="text-center py-12">
        <Shield className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
          Admin Access Required
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Only family admins can access this dashboard.
        </p>
      </Card>
    );
  }

  const pendingMembers = familyMembers.filter(m => m.status === 'pending');
  const approvedMembers = familyMembers.filter(m => m.status === 'approved');

  const stats = [
    {
      label: 'Family Members',
      value: approvedMembers.length,
      icon: Users,
      color: 'bg-blue-500'
    },
    {
      label: 'Total Posts',
      value: posts.length,
      icon: FileText,
      color: 'bg-green-500'
    },
    {
      label: 'Albums',
      value: 0,
      icon: Images,
      color: 'bg-purple-500'
    },
    {
      label: 'Events',
      value: events.length,
      icon: Calendar,
      color: 'bg-orange-500'
    }
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Admin Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage {currentFamily.name}
          </p>
        </div>
        <Button variant="outline" onClick={() => window.location.href = '/settings'}>
          <Settings className="w-4 h-4 mr-2" />
          Family Settings
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {stats.map(stat => (
          <Card key={stat.label}>
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stat.value}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {stat.label}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <UserCheck className="w-5 h-5" />
            Pending Requests ({pendingMembers.length})
          </h2>

          {pendingMembers.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400 text-center py-4">
              No pending requests
            </p>
          ) : (
            <div className="space-y-3">
              {pendingMembers.map(member => (
                <div key={member.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700">
                  <div className="flex items-center gap-3">
                    <Avatar
                      src={(member as { profile?: { avatar_url?: string } }).profile?.avatar_url}
                      name={(member as { profile?: { full_name?: string } }).profile?.full_name || 'Member'}
                      size="sm"
                    />
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {(member as { profile?: { full_name?: string } }).profile?.full_name}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Requested {formatDate(member.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => updateMemberStatus(currentFamily.id, member.user_id, 'approved')}
                    >
                      <UserCheck className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => updateMemberStatus(currentFamily.id, member.user_id, 'rejected')}
                    >
                      <UserX className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Users className="w-5 h-5" />
            Family Members ({approvedMembers.length})
          </h2>

          <div className="space-y-3 max-h-64 overflow-y-auto">
            {approvedMembers.map(member => (
              <div key={member.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar
                    src={(member as { profile?: { avatar_url?: string } }).profile?.avatar_url}
                    name={(member as { profile?: { full_name?: string } }).profile?.full_name || 'Member'}
                    size="sm"
                  />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {(member as { profile?: { full_name?: string } }).profile?.full_name}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">
                      {member.role}
                    </p>
                  </div>
                </div>
                {member.user_id !== currentFamily.created_by && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500"
                  >
                    <UserX className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Invite Settings
        </h2>
        <div className="flex items-center justify-between p-4 rounded-lg bg-gray-50 dark:bg-gray-700">
          <div>
            <p className="font-medium text-gray-900 dark:text-white">Invite Code</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Share this code to invite family members
            </p>
          </div>
          <div className="flex items-center gap-3">
            <code className="px-4 py-2 bg-white dark:bg-gray-800 rounded-lg text-lg font-mono font-bold text-gray-900 dark:text-white">
              {currentFamily.invite_code}
            </code>
            <Button
              variant="outline"
              onClick={() => {
                navigator.clipboard.writeText(currentFamily.invite_code);
              }}
            >
              Copy
            </Button>
            <Button
              variant="ghost"
              onClick={async () => {
                await regenerateInviteCode(currentFamily.id);
              }}
            >
              Regenerate
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
