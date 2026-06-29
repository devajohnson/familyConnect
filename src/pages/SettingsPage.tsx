import { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Avatar } from '../components/ui/Avatar';
import { useTheme } from '../hooks/useTheme';
import { Modal } from '../components/ui/Modal';
import toast from 'react-hot-toast';
import {
  User,
  Lock,
  Bell,
  Palette,
  Sun,
  Moon,
  LogOut,
  Camera
} from 'lucide-react';

export function SettingsPage() {
  const { user, updateProfile, signOut, loading } = useAuthStore();
  const { theme, setTheme } = useTheme();
  const [activeSection, setActiveSection] = useState<'profile' | 'account' | 'notifications' | 'appearance'>('profile');
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [location, setLocation] = useState(user?.location || '');
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const handleUpdateProfile = async () => {
    try {
      await updateProfile({
        full_name: fullName,
        bio,
        location
      });
      toast.success('Profile updated!');
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    window.location.href = '/login';
  };

  if (!user) return null;

  const menuItems = [
    { id: 'profile', icon: User, label: 'Profile', description: 'Update your personal information' },
    { id: 'account', icon: Lock, label: 'Account', description: 'Manage your account security' },
    { id: 'notifications', icon: Bell, label: 'Notifications', description: 'Configure notification preferences' },
    { id: 'appearance', icon: Palette, label: 'Appearance', description: 'Customize the look and feel' }
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Settings</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-2">
          {menuItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id as typeof activeSection)}
              className={`w-full p-4 rounded-lg text-left transition-colors ${
                activeSection === item.id
                  ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500'
                  : 'hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <div className="flex items-center gap-3">
                <item.icon className={`w-5 h-5 ${
                  activeSection === item.id
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-gray-500'
                }`} />
                <div>
                  <p className={`font-medium ${
                    activeSection === item.id
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-gray-900 dark:text-white'
                  }`}>
                    {item.label}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {item.description}
                  </p>
                </div>
              </div>
            </button>
          ))}

          <button
            onClick={handleSignOut}
            className="w-full p-4 rounded-lg text-left hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
              <LogOut className="w-5 h-5" />
              <span className="font-medium">Sign Out</span>
            </div>
          </button>
        </div>

        <div className="md:col-span-2">
          {activeSection === 'profile' && (
            <Card>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                Profile Information
              </h2>

              <div className="flex items-center gap-6 mb-6">
                <div className="relative">
                  <Avatar src={user.avatar_url} name={user.full_name} size="xl" />
                  <button className="absolute bottom-0 right-0 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-lg">
                    <Camera className="w-4 h-4" />
                  </button>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    {user.full_name}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {user.email}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <Input
                  label="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                <Input
                  label="Email"
                  value={user.email}
                  disabled
                  helperText="Email cannot be changed"
                />
                <Textarea
                  label="Bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell your family about yourself..."
                />
                <Input
                  label="Location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City, Country"
                />

                <div className="flex justify-end pt-4">
                  <Button onClick={handleUpdateProfile} loading={loading}>
                    Save Changes
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {activeSection === 'account' && (
            <Card>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                Account Security
              </h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-gray-50 dark:bg-gray-700">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Password</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Last changed 3 months ago
                    </p>
                  </div>
                  <Button variant="outline" onClick={() => setShowPasswordModal(true)}>
                    Change Password
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-gray-50 dark:bg-gray-700">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Two-Factor Authentication</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Not enabled
                    </p>
                  </div>
                  <Button variant="outline">Enable</Button>
                </div>
              </div>
            </Card>
          )}

          {activeSection === 'notifications' && (
            <Card>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                Notification Preferences
              </h2>

              <div className="space-y-4">
                {[
                  { label: 'New posts', description: 'When someone posts in your family' },
                  { label: 'Comments', description: 'When someone comments on your post' },
                  { label: 'Reactions', description: 'When someone reacts to your content' },
                  { label: 'Direct messages', description: 'When you receive a new message' },
                  { label: 'Events', description: 'Upcoming family events' }
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between p-4 rounded-lg bg-gray-50 dark:bg-gray-700">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{item.label}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{item.description}</p>
                    </div>
                    <input
                      type="checkbox"
                      defaultChecked
                      className="w-5 h-5 rounded border-gray-300"
                    />
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeSection === 'appearance' && (
            <Card>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                Appearance Settings
              </h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-gray-50 dark:bg-gray-700">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Theme</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Choose your preferred color scheme
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setTheme('light')}
                      className={`p-3 rounded-lg flex items-center gap-2 ${
                        theme === 'light'
                          ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400'
                          : 'bg-white dark:bg-gray-600 hover:bg-gray-50 dark:hover:bg-gray-500'
                      }`}
                    >
                      <Sun className="w-5 h-5" />
                      Light
                    </button>
                    <button
                      onClick={() => setTheme('dark')}
                      className={`p-3 rounded-lg flex items-center gap-2 ${
                        theme === 'dark'
                          ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400'
                          : 'bg-white dark:bg-gray-600 hover:bg-gray-50 dark:hover:bg-gray-500'
                      }`}
                    >
                      <Moon className="w-5 h-5" />
                      Dark
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>

      <Modal isOpen={showPasswordModal} onClose={() => setShowPasswordModal(false)} title="Change Password">
        <div className="space-y-4">
          <Input label="Current Password" type="password" placeholder="Enter current password" />
          <Input label="New Password" type="password" placeholder="Enter new password" />
          <Input label="Confirm New Password" type="password" placeholder="Confirm new password" />
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={() => setShowPasswordModal(false)}>Cancel</Button>
            <Button>Update Password</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
