import { useEffect, useState } from 'react';
import { useFamilyStore } from '../store/familyStore';
import { useAuthStore } from '../store/authStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Avatar } from '../components/ui/Avatar';
import { formatDate } from '../lib/utils';
import toast from 'react-hot-toast';
import {
  Users,
  Plus,
  UserPlus,
  Shield,
  Clock,
  Check,
  X,
  Copy,
  RefreshCw
} from 'lucide-react';

export function FamilyPage() {
  const {
    families,
    currentFamily,
    familyMembers,
    loading,
    fetchFamilies,
    createFamily,
    joinFamily,
    fetchFamilyMembers,
    updateMemberStatus,
    regenerateInviteCode,
    leaveFamily
  } = useFamilyStore();
  const { user } = useAuthStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [familyName, setFamilyName] = useState('');
  const [familyDescription, setFamilyDescription] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  useEffect(() => {
    fetchFamilies();
  }, [fetchFamilies]);

  useEffect(() => {
    if (currentFamily?.id) {
      fetchFamilyMembers(currentFamily.id);
    }
  }, [currentFamily?.id, fetchFamilyMembers]);

  const handleCreateFamily = async () => {
    if (!familyName.trim()) {
      toast.error('Please enter a family name');
      return;
    }

    try {
      await createFamily(familyName, familyDescription);
      toast.success('Family created successfully!');
      setShowCreateModal(false);
      setFamilyName('');
      setFamilyDescription('');
    } catch (error) {
      toast.error('Failed to create family');
    }
  };

  const handleJoinFamily = async () => {
    if (!inviteCode.trim()) {
      toast.error('Please enter an invite code');
      return;
    }

    try {
      await joinFamily(inviteCode);
      toast.success('Request sent! Waiting for admin approval.');
      setShowJoinModal(false);
      setInviteCode('');
      fetchFamilies();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to join family';
      toast.error(message);
    }
  };

  const handleUpdateStatus = async (userId: string, status: 'approved' | 'rejected') => {
    if (!currentFamily) return;

    try {
      await updateMemberStatus(currentFamily.id, userId, status);
      toast.success(status === 'approved' ? 'Member approved!' : 'Member rejected');
    } catch (error) {
      toast.error('Failed to update member status');
    }
  };

  const handleCopyInviteCode = () => {
    if (currentFamily?.invite_code) {
      navigator.clipboard.writeText(currentFamily.invite_code);
      toast.success('Invite code copied!');
    }
  };

  const handleRegenerateCode = async () => {
    if (!currentFamily) return;

    try {
      const newCode = await regenerateInviteCode(currentFamily.id);
      toast.success(`New invite code: ${newCode}`);
    } catch (error) {
      toast.error('Failed to regenerate code');
    }
  };

  const handleLeaveFamily = async () => {
    if (!currentFamily) return;

    if (!confirm('Are you sure you want to leave this family?')) return;

    try {
      await leaveFamily(currentFamily.id);
      toast.success('You have left the family');
    } catch (error) {
      toast.error('Failed to leave family');
    }
  };

  const isAdmin = currentFamily?.membership?.role === 'admin';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Family</h1>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => setShowJoinModal(true)}>
            <UserPlus className="w-4 h-4 mr-2" />
            Join Family
          </Button>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create Family
          </Button>
        </div>
      </div>

      {currentFamily && (
        <Card>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Users className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {currentFamily.name}
                </h2>
                {currentFamily.description && (
                  <p className="text-gray-600 dark:text-gray-400 mt-1">
                    {currentFamily.description}
                  </p>
                )}
                <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                  Created {formatDate(currentFamily.created_at)}
                </p>
              </div>
            </div>
            {isAdmin && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Invite Code:</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white">
                    {currentFamily.invite_code}
                  </span>
                  <button
                    onClick={handleCopyInviteCode}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
                <Button variant="ghost" size="sm" onClick={handleRegenerateCode}>
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}

      {currentFamily && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Users className="w-5 h-5" />
              Family Members ({familyMembers.filter(m => m.status === 'approved').length})
            </h3>

            <div className="space-y-4">
              {familyMembers
                .filter(m => m.status === 'approved')
                .map(member => (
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
                        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                          {member.role === 'admin' && (
                            <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                              <Shield className="w-3 h-3" />
                              Admin
                            </span>
                          )}
                          {member.joined_at && (
                            <span>Joined {formatDate(member.joined_at)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    {member.user_id === user?.id && member.role === 'admin' && (
                      <span className="text-sm text-gray-500">(You)</span>
                    )}
                  </div>
                ))}
            </div>
          </Card>

          {isAdmin && (
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Pending Requests ({familyMembers.filter(m => m.status === 'pending').length})
              </h3>

              {familyMembers.filter(m => m.status === 'pending').length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                  No pending requests
                </p>
              ) : (
                <div className="space-y-4">
                  {familyMembers
                    .filter(m => m.status === 'pending')
                    .map(member => (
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
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleUpdateStatus(member.user_id, 'approved')}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => handleUpdateStatus(member.user_id, 'rejected')}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {!currentFamily && families.length === 0 && (
        <Card className="text-center py-12">
          <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No Family Yet
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Create a new family or join an existing one to get started.
          </p>
          <div className="flex gap-4 justify-center">
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Family
            </Button>
            <Button variant="outline" onClick={() => setShowJoinModal(true)}>
              <UserPlus className="w-4 h-4 mr-2" />
              Join Family
            </Button>
          </div>
        </Card>
      )}

      {currentFamily && (
        <Card className="border-red-200 dark:border-red-900">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Leave Family</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                You will no longer have access to this family's content
              </p>
            </div>
            <Button variant="danger" onClick={handleLeaveFamily}>
              Leave Family
            </Button>
          </div>
        </Card>
      )}

      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create New Family">
        <div className="space-y-4">
          <Input
            label="Family Name"
            placeholder="The Smith Family"
            value={familyName}
            onChange={(e) => setFamilyName(e.target.value)}
          />
          <Input
            label="Description (optional)"
            placeholder="Our family tree and memories"
            value={familyDescription}
            onChange={(e) => setFamilyDescription(e.target.value)}
          />
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateFamily} loading={loading}>
              Create Family
            </Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showJoinModal} onClose={() => setShowJoinModal(false)} title="Join a Family">
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Enter the invite code shared by a family admin to request to join.
          </p>
          <Input
            label="Invite Code"
            placeholder="ABCD1234"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            maxLength={8}
          />
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={() => setShowJoinModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleJoinFamily} loading={loading}>
              Request to Join
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
