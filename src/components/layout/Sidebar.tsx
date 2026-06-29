import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Users,
  GitBranch,
  Images,
  Calendar,
  Settings,
  X,
  Shield
} from 'lucide-react';
import { useFamilyStore } from '../../store/familyStore';
import { cn } from '../../lib/utils';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const navItems = [
  { path: '/', icon: Home, label: 'Feed' },
  { path: '/family', icon: Users, label: 'Family' },
  { path: '/tree', icon: GitBranch, label: 'Family Tree' },
  { path: '/albums', icon: Images, label: 'Albums' },
  { path: '/events', icon: Calendar, label: 'Events' },
  { path: '/settings', icon: Settings, label: 'Settings' }
];

export function Sidebar({ open, onClose }: SidebarProps) {
  const { families, currentFamily, setCurrentFamily } = useFamilyStore();
  const navigate = useNavigate();

  const isAdmin = currentFamily?.membership?.role === 'admin';

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transform transition-transform duration-200 ease-in-out lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900 dark:text-white">FamilyConnect</span>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <label className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Current Family
          </label>
          <select
            value={currentFamily?.id || ''}
            onChange={(e) => {
              const family = families.find(f => f.id === e.target.value);
              setCurrentFamily(family || null);
              navigate('/');
            }}
            className="mt-2 w-full px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 border-none text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={families.length === 0}
          >
            {families.length === 0 ? (
              <option value="">No families yet</option>
            ) : (
              families.map(family => (
                <option key={family.id} value={family.id}>
                  {family.name}
                </option>
              ))
            )}
          </select>
        </div>

        <nav className="p-4 space-y-1">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                )
              }
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </NavLink>
          ))}

          {isAdmin && (
            <NavLink
              to="/admin"
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                )
              }
            >
              <Shield className="w-5 h-5" />
              Admin Dashboard
            </NavLink>
          )}
        </nav>

        {currentFamily && (
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={() => {
                navigator.clipboard.writeText(currentFamily.invite_code);
              }}
              className="w-full px-3 py-2 text-sm text-center bg-gray-100 dark:bg-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Invite Code: <span className="font-mono font-bold">{currentFamily.invite_code}</span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
