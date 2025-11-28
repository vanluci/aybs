import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AcademicCapIcon,
  UserIcon,
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  BriefcaseIcon,
  TrophyIcon,
  DocumentTextIcon,
  MagnifyingGlassIcon,
  ChatBubbleLeftRightIcon,
  EllipsisHorizontalIcon,
  BellIcon,
  CalendarIcon,
  NewspaperIcon,
  PencilIcon,
  CheckCircleIcon,
  PlusIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
  HomeIcon,
  UsersIcon
} from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

// MinSU Color Scheme (inspired by minsu.edu.ph)
const MinsuColors = {
  primary: '#0B3D2E',      // Dark green
  secondary: '#1E6B52',    // Medium green
  accent: '#2A9375',       // Light green
  gold: '#D4AF37',         // Gold accent
  light: '#F8FAFC',        // Light background
  dark: '#06281E'          // Very dark green
};

const getBackendBaseUrl = () => {
  const envUrl = import.meta.env.VITE_BACKEND_URL && import.meta.env.VITE_BACKEND_URL.trim();
  if (envUrl) return envUrl.replace(/\/$/, '');
  if (api?.defaults?.baseURL) return api.defaults.baseURL.replace(/\/$/, '');
  return 'http://localhost:8000';
};

function buildAssetUrl(path) {
  if (!path || typeof path !== 'string') return null;
  const normalized = path.trim();
  if (!normalized) return null;
  if (/^https?:\/\//i.test(normalized)) return normalized;

  const base = getBackendBaseUrl();
  let clean = normalized.replace(/\\/g, '/').replace(/^\/+/, '');

  if (clean.startsWith('api/')) {
    return `${base}/${clean}`;
  }
  if (clean.startsWith('/api/')) {
    return `${base}${clean}`;
  }

  if (clean.startsWith('storage/')) {
    clean = clean.slice(8);
  }
  if (clean.startsWith('public/')) {
    clean = clean.slice(7);
  }

  return `${base}/api/v1/media/${clean}`;
}

export default function AlumniDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('timeline');
  const [profile, setProfile] = useState({});
  const [timeline, setTimeline] = useState([]);
  const [alumni, setAlumni] = useState([]);
  const [events, setEvents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [messages, setMessages] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilters, setSearchFilters] = useState({
    batch_year: '',
    program: '',
    college: '',
    section: '',
    name: '',
    employment_status: ''
  });
  const [searchCategory, setSearchCategory] = useState('all');
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const [spotlightAlumni, setSpotlightAlumni] = useState(null);
  const [spotlightLoading, setSpotlightLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const directoryBootstrapRef = useRef(false);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [directoryError, setDirectoryError] = useState(null);

  const buildSearchParams = useCallback(
    (rawQuery, filters = searchFilters) => {
      const trimmedQuery = rawQuery?.trim() || '';
      const params = {
        college: filters.college?.trim() || undefined,
        program: filters.program?.trim() || undefined,
        section: filters.section?.trim() || undefined,
        batch_year: filters.batch_year || undefined,
        employment_status: filters.employment_status || undefined,
        name: filters.name?.trim() || undefined,
      };

      if (!trimmedQuery) {
        return params;
      }

      switch (searchCategory) {
        case 'batch_year':
          params.batch_year = trimmedQuery;
          break;
        case 'program':
          params.program = trimmedQuery;
          break;
        case 'section':
          params.section = trimmedQuery;
          break;
        case 'college':
          params.college = trimmedQuery;
          break;
        case 'name':
          params.name = trimmedQuery;
          break;
        default:
          params.q = trimmedQuery;
          params.name = trimmedQuery;
          break;
      }

      return params;
    },
    [searchFilters, searchCategory]
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editSection, setEditSection] = useState(null);
  const [awards, setAwards] = useState([]);
  const [certifications, setCertifications] = useState([]);
  const [showAddAward, setShowAddAward] = useState(false);
  const [showAddCertification, setShowAddCertification] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [contextMenuId, setContextMenuId] = useState(null);
  const notificationsRef = useRef(null);
  const notificationModalRef = useRef(null);

  const showToast = useCallback((message, tone = 'success') => {
    if (!message) return;
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, tone });
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false);
        setContextMenuId(null);
      }
      if (notificationModalRef.current && !notificationModalRef.current.contains(event.target)) {
        setContextMenuId(null);
      }
    };

    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setNotificationsOpen(false);
        setContextMenuId(null);
        setSelectedNotification(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    if (!toast) return undefined;
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, [toast]);

  function NotificationModal({ notification, onClose, onDelete }) {
    if (!notification) return null;
    const createdLabel = notification.created_at ? new Date(notification.created_at).toLocaleString() : 'Just now';

    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[70] px-4"
        >
          <motion.div
            initial={{ scale: 0.95, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 20, opacity: 0 }}
            className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden"
            ref={notificationModalRef}
          >
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Announcement</p>
                <h3 className="text-2xl font-black text-gray-900 mt-1">{notification.title || 'MinSU Announcement'}</h3>
                <p className="text-xs text-gray-400 mt-1">{createdLabel}</p>
              </div>
              <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100" aria-label="Close">
                <XMarkIcon className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-gray-700 leading-relaxed whitespace-pre-line">{notification.message}</p>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-between gap-3">
              <button
                type="button"
                onClick={onDelete}
                className="px-4 py-2 rounded-xl bg-red-50 text-red-600 font-semibold hover:bg-red-100"
              >
                Delete this notification
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }
  useEffect(() => {
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setSelectedNotification(null);
      }
    };

    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [selectedNotification]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setSuggestionLoading(false);
      return;
    }

    let cancelled = false;
    setSuggestionLoading(true);
    const timer = setTimeout(async () => {
      try {
        const params = { ...buildSearchParams(trimmed), limit: 8 };
        const res = await api.get('/api/v1/alumni/suggestions', { params });
        if (!cancelled) {
          setSuggestions(Array.isArray(res.data) ? res.data : res.data?.data || []);
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Suggestion fetch failed:', error);
        }
      } finally {
        if (!cancelled) {
          setSuggestionLoading(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [buildSearchParams, searchQuery]);

  const loadDashboardData = useCallback(async () => {
    try {
      const res = await api.get('/api/v1/student/dashboard');
      const profileRes = await api.get('/api/v1/student/profile');
      const data = res.data || {};

      setProfile(data.user || {});
      setAwards(profileRes.data.awards || []);
      setCertifications(profileRes.data.certifications || []);
      setNotifications(data.notifications || []);

      // Mock data for development - replace with actual API calls
      setTimeline([
        { id: 1, type: 'post', content: 'Updated my employment status', timestamp: new Date().toISOString(), user: data.user?.name },
        { id: 2, type: 'achievement', content: 'Added new certification', timestamp: new Date().toISOString(), user: data.user?.name }
      ]);

      setEvents([
        { id: 1, title: 'Alumni Homecoming 2025', date: '2025-12-15', location: 'MinSU Main Campus', description: 'Annual alumni reunion' },
        { id: 2, title: 'Career Fair', date: '2025-12-01', location: 'MinSU Gymnasium', description: 'Job opportunities for alumni' }
      ]);

    } catch (error) {
      console.error('Error loading dashboard:', error);
      if (error.response?.status === 401) {
        navigate('/login');
      }
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleDeleteNotification = useCallback(
    async (id, options = {}) => {
      if (!id) return false;
      try {
        await api.delete(`/api/v1/student/notifications/${id}`);
        setNotifications((prev) => prev.filter((notif) => notif.id !== id));
        if (selectedNotification?.id === id) {
          setSelectedNotification(null);
        }
        if (!options.silent) {
          showToast('Notification removed');
        }
        return true;
      } catch (error) {
        console.error('Failed to remove notification:', error);
        if (!options.silent) {
          showToast('Failed to remove notification', 'error');
        }
        return false;
      } finally {
        setContextMenuId(null);
      }
    },
    [selectedNotification, showToast]
  );

  const handleSearch = useCallback(
    async (options = {}) => {
      const stayOnCurrentTab = Boolean(options.stayOnCurrentTab);
      const silent = Boolean(options.silent);
      const extraParams = options.extraParams || {};
      setDirectoryError(null);
      setDirectoryLoading(true);
      try {
        const params = {
          ...buildSearchParams(options.query ?? searchQuery, options.filters ?? searchFilters),
          ...extraParams,
        };
        const res = await api.get('/api/v1/alumni', { params });
        const payload = res.data;
        const list = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.data)
            ? payload.data
            : Array.isArray(payload?.data?.data)
              ? payload.data.data
              : Array.isArray(payload?.results)
                ? payload.results
                : [];
        setAlumni(list);
        if (!stayOnCurrentTab) {
          setActiveTab('directory');
        }
        return list;
      } catch (error) {
        console.error('Search failed:', error);
        setDirectoryError(error.response?.data?.message || 'Unable to load alumni directory.');
        if (!silent) {
          showToast('Failed to load alumni directory', 'error');
        }
        if (!stayOnCurrentTab) {
          setActiveTab('directory');
        }
        throw error;
      } finally {
        setDirectoryLoading(false);
      }
    },
    [buildSearchParams, searchFilters, searchQuery, showToast]
  );

  const loadAlumniSpotlight = useCallback(async (alumniId) => {
    if (!alumniId) return;
    setSpotlightLoading(true);
    try {
      const res = await api.get(`/api/v1/alumni/${alumniId}`);
      setSpotlightAlumni(res.data);
    } catch (error) {
      console.error('Failed to load alumni profile:', error);
    } finally {
      setSpotlightLoading(false);
    }
  }, []);

  const handleSuggestionPick = useCallback(
    async (item) => {
      if (!item) return;
      setSearchQuery(item.name || '');
      setSuggestionOpen(false);
      const updatedFilters = {
        ...searchFilters,
        batch_year: item.batch_year || searchFilters.batch_year,
        program: item.program || searchFilters.program,
        section: item.section || searchFilters.section,
        college: item.college || searchFilters.college,
      };
      setSearchFilters(updatedFilters);
      await handleSearch({ query: item.name, filters: updatedFilters });
      setActiveTab('directory');
      loadAlumniSpotlight(item.id);
    },
    [handleSearch, loadAlumniSpotlight, searchFilters]
  );

  const clearSpotlight = useCallback(() => {
    setSpotlightAlumni(null);
  }, []);

  async function handleLogout() {
    try {
      await api.post('/api/v1/logout');
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      navigate('/login');
    }
  }

  useEffect(() => {
    if (directoryBootstrapRef.current) return;
    directoryBootstrapRef.current = true;
    handleSearch({ stayOnCurrentTab: true, extraParams: { per_page: 500, all: true }, silent: true }).catch(() => {});
  }, [handleSearch]);

  useEffect(() => {
    if (activeTab !== 'directory') return;
    if (alumni.length > 0 || directoryLoading) return;
    handleSearch({ stayOnCurrentTab: true, extraParams: { per_page: 500, all: true }, silent: true }).catch(() => {});
  }, [activeTab, alumni.length, directoryLoading, handleSearch]);

  const handleDirectoryReload = useCallback(() => {
    return handleSearch({ stayOnCurrentTab: true, extraParams: { per_page: 500, all: true } });
  }, [handleSearch]);

  const colleges = [
    'College of Arts and Sciences',
    'College of Business and Management',
    'College of Computer Studies',
    'College of Criminal Justice Education',
    'College of Teacher Education',
    'Institute of Fisheries'
  ];

  const programs = [
    'Bachelor of Arts in Political Science',
    'Bachelor of Science in Entrepreneurship',
    'Bachelor of Science in Tourism Management',
    'Bachelor of Science in Hospitality Management',
    'Bachelor of Science in Information Technology',
    'Bachelor of Science in Computer Engineering',
    'Bachelor of Science in Fisheries',
    'Bachelor of Secondary Education',
    'Bachelor of Elementary Education'
  ];
  const sections = ['Section 1', 'Section 2', 'Section 3', 'Section 4', 'Section 5'];

  const SEARCH_SCOPES = [
    { id: 'all', label: 'All fields' },
    { id: 'name', label: 'Name' },
    { id: 'program', label: 'Program' },
    { id: 'batch_year', label: 'Batch' },
    { id: 'section', label: 'Section' },
    { id: 'college', label: 'College' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Top Navigation Bar */}
      <nav 
        className="sticky top-0 z-50 shadow-lg"
        style={{ background: `linear-gradient(135deg, ${MinsuColors.primary} 0%, ${MinsuColors.secondary} 50%, ${MinsuColors.accent} 100%)` }}
      >
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo and Brand */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-all text-white"
              >
                <Bars3Icon className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
              <div className="flex items-center gap-2 sm:gap-3">
                <img 
                  src="https://tse4.mm.bing.net/th/id/OIP.wcf5H6n81eX0GVXnJPIOrwHaHa?rs=1&pid=ImgDetMain"
                  alt="MinSU Logo"
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg object-cover bg-white/20 p-1"
                />
                <div className="hidden sm:block">
                  <h1 className="text-base sm:text-xl font-black text-white tracking-tight">MinSU E-YearBook</h1>
                  <p className="text-xs text-white/90">Alumni Network Portal</p>
                </div>
              </div>
            </div>

            {/* Search Bar (Desktop) */}
            <GlobalSearchBar
              variant="desktop"
              searchQuery={searchQuery}
              onChange={setSearchQuery}
              onSubmit={handleSearch}
              suggestions={suggestions}
              suggestionLoading={suggestionLoading}
              suggestionOpen={suggestionOpen}
              setSuggestionOpen={setSuggestionOpen}
              onSuggestionSelect={handleSuggestionPick}
              searchCategory={searchCategory}
              setSearchCategory={setSearchCategory}
              scopes={SEARCH_SCOPES}
            />

            {/* Right Actions */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="relative" ref={notificationsRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen((prev) => !prev);
                    setContextMenuId(null);
                  }}
                  className={`relative p-2 rounded-lg transition-all ${
                    notificationsOpen ? 'bg-white/40 text-[#2A9375]' : 'bg-white/20 hover:bg-white/30 text-white'
                  }`}
                >
                  <BellIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                  {notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                      {notifications.length}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notificationsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute right-0 mt-3 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50"
                    >
                      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                        <div>
                          <p className="text-sm font-semibold text-gray-900">Announcements</p>
                          <p className="text-xs text-gray-500">Stay updated with admin posts</p>
                        </div>
                        <button type="button" onClick={() => setNotificationsOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100">
                          <XMarkIcon className="w-4 h-4 text-gray-500" />
                        </button>
                      </div>

                      <div className="max-h-80 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="px-4 py-6 text-sm text-gray-500 text-center">No announcements yet.</div>
                        ) : (
                          notifications.map((notif) => (
                            <div key={notif.id || `${notif.title}-${notif.created_at}` } className="border-b border-gray-100 last:border-b-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedNotification(notif);
                                  setNotificationsOpen(false);
                                  setContextMenuId(null);
                                }}
                                className="w-full text-left px-4 py-3 hover:bg-gray-50"
                              >
                                <div className="flex items-start gap-3">
                                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[var(--minsu-primary)] to-[var(--minsu-secondary)] text-white flex items-center justify-center font-bold">
                                    <BellIcon className="w-5 h-5" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-gray-900 truncate">{notif.title || 'Announcement'}</p>
                                    <p className="text-sm text-gray-600 line-clamp-2">{notif.message}</p>
                                    <p className="text-xs text-gray-400 mt-1">
                                      {notif.created_at ? new Date(notif.created_at).toLocaleString() : 'Just now'}
                                    </p>
                                  </div>
                                  <div className="relative">
                                    <button
                                      type="button"
                                      className="p-1.5 rounded-full hover:bg-gray-200"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setContextMenuId((prev) => (prev === notif.id ? null : notif.id));
                                      }}
                                    >
                                      <EllipsisHorizontalIcon className="w-5 h-5 text-gray-500" />
                                    </button>
                                    <AnimatePresence>
                                      {contextMenuId === notif.id && (
                                        <motion.div
                                          initial={{ opacity: 0, scale: 0.95 }}
                                          animate={{ opacity: 1, scale: 1 }}
                                          exit={{ opacity: 0, scale: 0.95 }}
                                          className="absolute right-0 mt-2 w-44 bg-white border border-gray-100 rounded-xl shadow-lg z-50"
                                        >
                                          <button
                                            type="button"
                                            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50"
                                            onClick={() => {
                                              setSelectedNotification(notif);
                                              setContextMenuId(null);
                                              setNotificationsOpen(false);
                                            }}
                                          >
                                            Manage notification
                                          </button>
                                          <button
                                            type="button"
                                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                            onClick={() => handleDeleteNotification(notif.id)}
                                          >
                                            Delete this notification
                                          </button>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                </div>
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="px-4 py-3 text-right border-t border-gray-100">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!notifications.length) {
                              setNotificationsOpen(false);
                              return;
                            }
                            setContextMenuId(null);
                            setSelectedNotification(null);
                            setNotificationsOpen(false);
                            const results = await Promise.all(
                              notifications.map((notif) => handleDeleteNotification(notif.id, { silent: true }))
                            );
                            const hasError = results.some((result) => !result);
                            showToast(
                              hasError
                                ? 'Some announcements could not be cleared'
                                : 'All announcements cleared',
                              hasError ? 'error' : 'success'
                            );
                          }}
                          className="text-xs font-semibold text-red-500 hover:text-red-600"
                        >
                          Clear all announcements
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="hidden sm:flex items-center gap-2 pl-2 sm:pl-3 border-l border-white/30">
                <div
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-full overflow-hidden bg-white/20 border-2 border-white/50 cursor-pointer"
                  onClick={() => setActiveTab('profile')}
                >
                  {profile.profile_photo_path ? (
                    <img
                      src={buildAssetUrl(profile.profile_photo_path)}
                      alt={profile.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.parentElement.innerHTML = '<svg class="w-full h-full p-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>';
                      }}
                    />
                  ) : (
                    <UserIcon className="w-full h-full p-2 text-white" />
                  )}
                </div>
                <div className="text-left hidden lg:block">
                  <p className="text-xs sm:text-sm font-semibold text-white truncate max-w-[120px]">{profile.name}</p>
                  <p className="text-xs text-white/80 truncate max-w-[120px]">{profile.program || profile.school}</p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="p-2 rounded-lg bg-white/20 hover:bg-red-500/80 transition-all text-white"
                title="Logout"
              >
                <ArrowRightOnRectangleIcon className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Search */}
        <GlobalSearchBar
          variant="mobile"
          searchQuery={searchQuery}
          onChange={setSearchQuery}
          onSubmit={handleSearch}
          suggestions={suggestions}
          suggestionLoading={suggestionLoading}
          suggestionOpen={suggestionOpen}
          setSuggestionOpen={setSuggestionOpen}
          onSuggestionSelect={handleSuggestionPick}
          searchCategory={searchCategory}
          setSearchCategory={setSearchCategory}
          scopes={SEARCH_SCOPES}
        />
      </nav>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              className="fixed inset-y-0 left-0 w-72 bg-white shadow-2xl z-50 lg:hidden overflow-y-auto"
            >
              <MobileSidebar 
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                setSidebarOpen={setSidebarOpen}
                profile={profile}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 max-w-[1920px] mx-auto">
          {/* Left Sidebar - Desktop Navigation */}
          <div className="hidden lg:block lg:col-span-3">
            <DesktopSidebar 
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              profile={profile}
            />
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-9 w-full">
            {activeTab === 'timeline' && (
              <TimelineTab 
                profile={profile}
                timeline={timeline}
                setActiveTab={setActiveTab}
                setEditSection={setEditSection}
              />
            )}
            {activeTab === 'profile' && (
              <ProfileTab 
                profile={profile}
                setEditSection={setEditSection}
                onUpdate={loadDashboardData}
                onNotify={showToast}
              />
            )}
            {activeTab === 'directory' && (
              <DirectoryTab 
                alumni={alumni}
                searchFilters={searchFilters}
                setSearchFilters={setSearchFilters}
                loading={directoryLoading}
                error={directoryError}
                onReload={handleDirectoryReload}
              />
            )}
            {activeTab === 'messages' && (
              <MessagesTab messages={messages} />
            )}
            {activeTab === 'events' && (
              <EventsTab events={events} />
            )}
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editSection === 'personal' && (
        <EditPersonalModal 
          profile={profile}
          onClose={() => setEditSection(null)}
          onSaved={async () => { await loadDashboardData(); setEditSection(null); }}
          onNotify={showToast}
        />
      )}
      {editSection === 'academic' && (
        <EditAcademicModal 
          profile={profile}
          colleges={colleges}
          programs={programs}
          sections={sections}
          onClose={() => setEditSection(null)}
          onSaved={async () => { await loadDashboardData(); setEditSection(null); }}
          onNotify={showToast}
        />
      )}
      {editSection === 'employment' && (
        <EditEmploymentModal 
          profile={profile}
          onClose={() => setEditSection(null)}
          onSaved={async () => { await loadDashboardData(); setEditSection(null); }}
          onNotify={showToast}
        />
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />

      <NotificationModal
        notification={selectedNotification}
        onClose={() => setSelectedNotification(null)}
        onDelete={() => selectedNotification && handleDeleteNotification(selectedNotification.id)}
      />
    </div>
  );
}

function GlobalSearchBar({
  variant,
  searchQuery,
  onChange,
  onSubmit,
  suggestions,
  suggestionLoading,
  suggestionOpen,
  setSuggestionOpen,
  onSuggestionSelect,
  searchCategory,
  setSearchCategory,
  scopes
}) {
  const containerClass =
    variant === 'desktop'
      ? 'hidden md:flex flex-1 max-w-md lg:max-w-xl mx-4 lg:mx-6'
      : 'md:hidden px-4 pb-3';
  const layoutClass = variant === 'desktop' ? 'flex gap-2' : 'space-y-2';
  const showSuggestions = suggestionOpen && searchQuery.trim().length >= 2;

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSubmit();
      setSuggestionOpen(false);
    }
  };

  return (
    <div className={containerClass}>
      <div className="relative w-full">
        <div className={layoutClass}>
          <select
            value={searchCategory}
            onChange={(e) => setSearchCategory(e.target.value)}
            className="w-full md:w-32 rounded-xl bg-white/90 backdrop-blur text-sm border border-white/30 md:border-0 shadow md:shadow-none px-3 py-2 text-gray-700"
          >
            {scopes.map((scope) => (
              <option key={scope.id} value={scope.id}>
                {scope.label}
              </option>
            ))}
          </select>
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              placeholder="Search alumni by name, batch, program..."
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setSuggestionOpen(true)}
              onBlur={() => setTimeout(() => setSuggestionOpen(false), 150)}
              className="w-full pl-9 pr-12 py-2 text-sm rounded-xl bg-white/95 backdrop-blur border-0 focus:ring-2 focus:ring-white/60 placeholder-gray-400"
            />
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onSubmit();
                setSuggestionOpen(false);
              }}
              className="absolute right-1 top-1/2 -translate-y-1/2 p-2 rounded-full hover:bg-gray-100 text-gray-600"
              title="Search"
            >
              <MagnifyingGlassIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {showSuggestions && (
          <div className="absolute left-0 right-0 mt-2 bg-white/98 backdrop-blur border border-gray-200 rounded-2xl shadow-2xl z-50 max-h-72 overflow-y-auto">
            {suggestionLoading ? (
              <div className="p-4 text-sm text-gray-500 animate-pulse">Searching alumni...</div>
            ) : suggestions.length === 0 ? (
              <div className="p-4 text-sm text-gray-500">No suggestions yet. Keep typing to refine the search.</div>
            ) : (
              suggestions.map((item) => (
                <button
                  key={item.id}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onSuggestionSelect(item);
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-gray-50 transition flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-sm font-semibold text-gray-500">
                    {item.name?.[0] || '?'}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{item.name}</p>
                    <p className="text-xs text-gray-500 truncate">
                      {(item.program || 'Program N/A') + ' • Batch ' + (item.batch_year || '—')}
                    </p>
                    {(item.section || item.college) && (
                      <p className="text-xs text-gray-400 truncate">
                        {[item.section, item.college].filter(Boolean).join(' • ')}
                      </p>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Desktop Sidebar Component
function DesktopSidebar({ activeTab, setActiveTab, profile }) {
  const menuItems = [
    { id: 'timeline', label: 'Timeline', icon: HomeIcon },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'directory', label: 'Alumni Directory', icon: UsersIcon },
    { id: 'messages', label: 'Messages', icon: ChatBubbleLeftRightIcon, badge: 3 },
    { id: 'events', label: 'Events', icon: CalendarIcon }
  ];

  const profilePicUrl = buildAssetUrl(profile.profile_photo_path);

  return (
    <div className="bg-white rounded-2xl shadow-lg sticky top-24 overflow-hidden">
      {/* Profile Card */}
      <div 
        className="p-6 text-white"
        style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
      >
        <div className="flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-full overflow-hidden bg-white/20 border-4 border-white/50 mb-3">
            {profilePicUrl ? (
              <img 
                src={profilePicUrl} 
                alt={profile.name} 
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = '<svg class="w-full h-full p-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>';
                }}
              />
            ) : (
              <UserIcon className="w-full h-full p-4 text-white" />
            )}
          </div>
          <h3 className="text-lg font-bold">{profile.name}</h3>
          <p className="text-sm text-white/90">{profile.program || profile.school}</p>
          <p className="text-xs text-white/80 mt-1">Batch {profile.batch_year}</p>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="p-4">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl mb-2 transition-all ${
              activeTab === item.id
                ? 'text-white shadow-lg'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
            style={activeTab === item.id ? { background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` } : {}}
          >
            <div className="flex items-center gap-3">
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </div>
            {item.badge && (
              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                activeTab === item.id ? 'bg-white/30 text-white' : 'bg-red-500 text-white'
              }`}>
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}

// Mobile Sidebar Component
function MobileSidebar({ activeTab, setActiveTab, setSidebarOpen, profile }) {
  const menuItems = [
    { id: 'timeline', label: 'Timeline', icon: HomeIcon },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'directory', label: 'Alumni Directory', icon: UsersIcon },
    { id: 'messages', label: 'Messages', icon: ChatBubbleLeftRightIcon, badge: 3 },
    { id: 'events', label: 'Events', icon: CalendarIcon }
  ];

  const profilePicUrl = buildAssetUrl(profile.profile_photo_path);

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div 
        className="p-6 text-white"
        style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">Menu</h2>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-all"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full overflow-hidden bg-white/20 border-2 border-white/50">
            {profilePicUrl ? (
              <img 
                src={profilePicUrl} 
                alt={profile.name} 
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = '<svg class="w-full h-full p-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>';
                }}
              />
            ) : (
              <UserIcon className="w-full h-full p-2 text-white" />
            )}
          </div>
          <div>
            <p className="text-sm font-semibold">{profile.name}</p>
            <p className="text-xs text-white/80">{profile.program || profile.school}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 overflow-y-auto">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setActiveTab(item.id);
              setSidebarOpen(false);
            }}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl mb-2 transition-all ${
              activeTab === item.id
                ? 'text-white shadow-lg'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
            style={activeTab === item.id ? { background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` } : {}}
          >
            <div className="flex items-center gap-3">
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </div>
            {item.badge && (
              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                activeTab === item.id ? 'bg-white/30 text-white' : 'bg-red-500 text-white'
              }`}>
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}

// Timeline Tab Component
function TimelineTab({ profile, timeline, setActiveTab, setEditSection }) {
  const profilePicUrl = buildAssetUrl(profile.profile_photo_path);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Profile Summary Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-lg overflow-hidden"
      >
        <div 
          className="h-24 sm:h-32"
          style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
        />
        <div className="px-4 sm:px-6 pb-4 sm:pb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 -mt-12 sm:-mt-16">
            <div className="relative group">
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full overflow-hidden bg-white border-4 border-white shadow-xl cursor-pointer">
                {profilePicUrl ? (
                  <img 
                    src={profilePicUrl} 
                    alt={profile.name} 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.parentElement.innerHTML = '<svg class="w-full h-full p-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>';
                    }}
                  />
                ) : (
                  <UserIcon className="w-full h-full p-6 text-gray-400" />
                )}
              </div>
            </div>
            <div className="flex-1">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900">{profile.name}</h2>
              <p className="text-sm sm:text-base text-gray-600">{profile.program || profile.school}</p>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-2 text-xs sm:text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <MapPinIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                  {profile.address || 'Location not set'}
                </span>
                <span className="flex items-center gap-1">
                  <AcademicCapIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                  Batch {profile.batch_year}
                </span>
              </div>
            </div>
            <button
              onClick={() => { setActiveTab('profile'); setEditSection('personal'); }}
              className="px-4 sm:px-6 py-2 text-sm sm:text-base rounded-xl text-white font-semibold shadow-lg hover:shadow-xl transition-all"
              style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
            >
              Edit Profile
            </button>
          </div>
        </div>
      </motion.div>

      {/* Create Post Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl shadow-lg p-4 sm:p-6"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
            {profilePicUrl ? (
              <img 
                src={profilePicUrl} 
                alt={profile.name} 
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = '<svg class="w-full h-full p-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>';
                }}
              />
            ) : (
              <UserIcon className="w-full h-full p-2 text-gray-400" />
            )}
          </div>
          <input
            type="text"
            placeholder="Share an update with fellow alumni..."
            className="flex-1 px-4 py-2 text-sm sm:text-base rounded-full bg-gray-100 border-0 focus:ring-2 focus:ring-[var(--minsu-accent)] placeholder-gray-400"
            style={{ '--minsu-accent': MinsuColors.accent }}
          />
          <button
            className="p-2 rounded-full hover:bg-gray-100 transition-all flex-shrink-0"
            style={{ color: MinsuColors.accent }}
          >
            <PlusIcon className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      </motion.div>

      {/* Timeline Posts */}
      <div className="space-y-4">
        {timeline.map((post, index) => (
          <motion.div
            key={post.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + index * 0.1 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                <UserIcon className="w-full h-full p-2 text-gray-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold text-gray-900">{post.user}</h4>
                    <p className="text-sm text-gray-500">{new Date(post.timestamp).toLocaleString()}</p>
                  </div>
                </div>
                <p className="mt-3 text-gray-700">{post.content}</p>
                {post.type === 'achievement' && (
                  <div className="mt-3 p-3 rounded-lg bg-gradient-to-r from-yellow-50 to-amber-50 border border-yellow-200">
                    <div className="flex items-center gap-2 text-amber-700">
                      <TrophyIcon className="w-5 h-5" />
                      <span className="font-medium">New Achievement</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// Profile Tab Component  
function ProfileTab({ profile, setEditSection, onUpdate, onNotify }) {
    const [awards, setAwards] = useState([]);
    const [certifications, setCertifications] = useState([]);
    const [showAddAward, setShowAddAward] = useState(false);
    const [showAddCertification, setShowAddCertification] = useState(false);

    useEffect(() => {
      loadProfileData();
    }, []);

    async function loadProfileData() {
      try {
        const res = await api.get('/api/v1/student/profile');
        setAwards(res.data.awards || []);
        setCertifications(res.data.certifications || []);
      } catch (error) {
        console.error('Error loading profile:', error);
        onNotify?.('Failed to load profile details', 'error');
      }
    }

    async function deleteAward(awardId) {
      if (!confirm('Delete this award?')) return;
      try {
        await api.delete(`/api/v1/student/profile/awards/${awardId}`);
        setAwards(awards.filter(a => a.id !== awardId));
        onNotify?.('Award removed successfully');
      } catch (error) {
        console.error('Error deleting award:', error);
        onNotify?.('Failed to delete award', 'error');
      }
    }

    async function deleteCertification(certId) {
      if (!confirm('Delete this certification?')) return;
      try {
        await api.delete(`/api/v1/student/profile/certifications/${certId}`);
        setCertifications(certifications.filter(c => c.id !== certId));
        onNotify?.('Certification removed successfully');
      } catch (error) {
        console.error('Error deleting certification:', error);
        onNotify?.('Failed to delete certification', 'error');
      }
    }

  const sections = [
    {
      id: 'personal',
      title: 'Personal Information',
      icon: UserIcon,
      fields: [
        { label: 'Full Name', value: profile.name },
        { label: 'Email', value: profile.email },
        { label: 'Contact Number', value: profile.phone },
        { label: 'Address', value: profile.address },
        { label: 'Gender', value: profile.gender }
      ]
    },
    {
      id: 'academic',
      title: 'Academic Information',
      icon: AcademicCapIcon,
      fields: [
        { label: 'Department/College', value: profile.college || 'Not specified' },
        { label: 'Program/Course', value: profile.program || profile.school },
        { label: 'Batch Year', value: profile.batch_year },
        { label: 'Section', value: profile.section || 'Not specified' }
      ]
    },
    {
      id: 'employment',
      title: 'Present Employment',
      icon: BriefcaseIcon,
      fields: [
        { label: 'Company', value: profile.company || 'Not specified' },
        { label: 'Position', value: profile.position || 'Not specified' },
        { label: 'Employment Status', value: profile.employment_status || 'Not specified' }
      ]
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">My Profile</h2>
      </div>

      {sections.map((section, index) => (
        <motion.div
          key={section.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div 
                className="p-3 rounded-xl text-white"
                style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
              >
                <section.icon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">{section.title}</h3>
            </div>
            <button
              onClick={() => setEditSection(section.id)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border-2 font-medium transition-all hover:scale-105"
              style={{ borderColor: MinsuColors.accent, color: MinsuColors.accent }}
            >
              <PencilIcon className="w-4 h-4" />
              Edit
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {section.fields.map((field, idx) => (
              <div key={idx} className="border-b border-gray-100 pb-3">
                <label className="text-sm font-medium text-gray-500 mb-1 block">{field.label}</label>
                <p className="text-gray-900 font-medium">{field.value || 'Not provided'}</p>
              </div>
            ))}
          </div>
        </motion.div>
      ))}

      {/* Additional Sections (Placeholder for future features) */}
      {/* Awards Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white rounded-2xl shadow-lg p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div 
              className="p-3 rounded-xl text-white"
              style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
            >
              <TrophyIcon className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">Awards & Recognitions</h3>
          </div>
          <button
            onClick={() => setShowAddAward(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-medium transition-all hover:scale-105"
            style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
          >
            <PlusIcon className="w-4 h-4" />
            Add Award
          </button>
        </div>
        {awards.length > 0 ? (
          <div className="space-y-4">
            {awards.map((award) => (
              <div key={award.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-all">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900">{award.title}</h4>
                    {award.issuer && <p className="text-sm text-gray-600 mt-1">{award.issuer}</p>}
                    {award.date && <p className="text-sm text-gray-500 mt-1">{new Date(award.date).toLocaleDateString()}</p>}
                    {award.description && <p className="text-sm text-gray-700 mt-2">{award.description}</p>}
                  </div>
                  <button
                    onClick={() => deleteAward(award.id)}
                    className="text-red-500 hover:text-red-700 p-2"
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No awards added yet. Click "Add Award" to showcase your achievements!</p>
        )}
      </motion.div>

      {/* Certifications Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white rounded-2xl shadow-lg p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div 
              className="p-3 rounded-xl text-white"
              style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
            >
              <DocumentTextIcon className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">Certifications</h3>
          </div>
          <button
            onClick={() => setShowAddCertification(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-medium transition-all hover:scale-105"
            style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
          >
            <PlusIcon className="w-4 h-4" />
            Add Certification
          </button>
        </div>
        {certifications.length > 0 ? (
          <div className="space-y-4">
            {certifications.map((cert) => (
              <div key={cert.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-all">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900">{cert.title}</h4>
                    {cert.issuer && <p className="text-sm text-gray-600 mt-1">{cert.issuer}</p>}
                    <div className="flex gap-4 mt-1 text-sm text-gray-500">
                      {cert.date && <span>Issued: {new Date(cert.date).toLocaleDateString()}</span>}
                      {cert.expiry_date && <span>Expires: {new Date(cert.expiry_date).toLocaleDateString()}</span>}
                    </div>
                    {cert.credential_id && <p className="text-xs text-gray-500 mt-2">ID: {cert.credential_id}</p>}
                  </div>
                  <button
                    onClick={() => deleteCertification(cert.id)}
                    className="text-red-500 hover:text-red-700 p-2"
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No certifications added yet. Click "Add Certification" to display your credentials!</p>
        )}
      </motion.div>

      {/* Add Award Modal */}
      {showAddAward && (
        <AddAwardModal 
          onClose={() => setShowAddAward(false)}
          onAdd={(newAward) => { setAwards([...awards, newAward]); setShowAddAward(false); }}
          onNotify={onNotify}
        />
      )}

      {/* Add Certification Modal */}
      {showAddCertification && (
        <AddCertificationModal 
          onClose={() => setShowAddCertification(false)}
          onAdd={(newCert) => { setCertifications([...certifications, newCert]); setShowAddCertification(false); }}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}

// Directory Tab Component
function DirectoryTab({ alumni, searchFilters, setSearchFilters, loading, error, onReload }) {
  const [sortOrder, setSortOrder] = useState('desc');
  const [expandedId, setExpandedId] = useState(null);
  const results = Array.isArray(alumni) ? alumni : [];
  const invokeReload = useCallback(() => {
    if (typeof onReload === 'function') {
      onReload();
    }
  }, [onReload]);

  const normalizeValue = (value) => (value ?? '').toString().trim();
  const normalizeLower = (value) => normalizeValue(value).toLowerCase();
  const equalsValue = (a, b) => normalizeLower(a) === normalizeLower(b);

  const selectedBatch = searchFilters.batch_year || '';
  const selectedProgram = searchFilters.program || '';
  const selectedSection = searchFilters.section || '';

  const filteredResults = useMemo(() => {
    const nameQuery = normalizeLower(searchFilters.name);
    const employmentQuery = normalizeLower(searchFilters.employment_status);
    const hasNameQuery = Boolean(nameQuery);
    const hasEmploymentQuery = Boolean(employmentQuery);

    const contains = (source, query) => normalizeLower(source).includes(query);

    return results.filter((profile) => {
      if (hasNameQuery) {
        const searchableFields = [
          profile.name,
          profile.full_name,
          profile.email,
          profile.batch_year,
          profile.program,
          profile.program_name,
          profile.section,
          profile.section_name,
        ];
        const matches = searchableFields.some((field) => contains(field || '', nameQuery));
        if (!matches) {
          return false;
        }
      }
      if (selectedBatch && !equalsValue(profile.batch_year, selectedBatch)) {
        return false;
      }
      if (selectedProgram) {
        const programSource = profile.program || profile.program_name || profile.school;
        if (!equalsValue(programSource, selectedProgram)) {
          return false;
        }
      }
      if (selectedSection) {
        const sectionSource = profile.section || profile.section_name;
        if (!equalsValue(sectionSource, selectedSection)) {
          return false;
        }
      }
      if (hasEmploymentQuery) {
        const status = normalizeLower(profile.employment_status);
        if (status !== employmentQuery) {
          return false;
        }
      }
      return true;
    });
  }, [results, searchFilters.name, searchFilters.employment_status, selectedBatch, selectedProgram, selectedSection]);

  const sortedResults = useMemo(() => {
    return [...filteredResults].sort((a, b) => {
      const aDate = new Date(a.updated_at || a.created_at || 0).getTime();
      const bDate = new Date(b.updated_at || b.created_at || 0).getTime();
      return sortOrder === 'desc' ? bDate - aDate : aDate - bDate;
    });
  }, [filteredResults, sortOrder]);

  const toKey = (value) => normalizeLower(value);
  const formatLabel = (value, fallback = '') => {
    const trimmed = normalizeValue(value);
    return trimmed || fallback;
  };

  const groupedDirectory = useMemo(() => {
    const batchMap = new Map();

    results.forEach((profile) => {
      const batchLabel = formatLabel(profile.batch_year, '');
      if (!batchLabel) return;
      const batchKey = toKey(batchLabel);
      if (!batchMap.has(batchKey)) {
        batchMap.set(batchKey, {
          key: batchKey,
          label: batchLabel,
          numericValue: Number(batchLabel),
          total: 0,
          programs: new Map(),
        });
      }
      const batchEntry = batchMap.get(batchKey);

      const programLabel = formatLabel(profile.program_name || profile.program || profile.school, 'Unspecified Program');
      const programKey = toKey(programLabel) || programLabel;
      if (!batchEntry.programs.has(programKey)) {
        batchEntry.programs.set(programKey, {
          key: programKey,
          label: programLabel,
          total: 0,
          sections: new Map(),
        });
      }
      const programEntry = batchEntry.programs.get(programKey);

      const sectionLabel = formatLabel(profile.section_name || profile.section, 'Unspecified Section');
      const sectionKey = toKey(sectionLabel) || sectionLabel;
      if (!programEntry.sections.has(sectionKey)) {
        programEntry.sections.set(sectionKey, {
          key: sectionKey,
          label: sectionLabel,
          alumni: [],
        });
      }
      const sectionEntry = programEntry.sections.get(sectionKey);
      sectionEntry.alumni.push(profile);
      programEntry.total += 1;
      batchEntry.total += 1;
    });

    const sortByLabel = (a, b) => a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: 'base' });

    return Array.from(batchMap.values())
      .sort((a, b) => {
        const aNum = Number.isFinite(a.numericValue) ? a.numericValue : null;
        const bNum = Number.isFinite(b.numericValue) ? b.numericValue : null;
        if (aNum !== null && bNum !== null && aNum !== bNum) {
          return bNum - aNum;
        }
        return b.label.localeCompare(a.label);
      })
      .map((batch) => ({
        key: batch.key,
        label: batch.label,
        total: batch.total,
        programs: Array.from(batch.programs.values())
          .sort(sortByLabel)
          .map((program) => ({
            key: program.key,
            label: program.label,
            total: program.total,
            sections: Array.from(program.sections.values())
              .sort(sortByLabel)
              .map((section) => ({
                key: section.key,
                label: section.label,
                alumni: section.alumni,
              })),
          })),
      }));
  }, [results]);

  const selectedBatchData = useMemo(
    () => groupedDirectory.find((batch) => equalsValue(batch.label, selectedBatch)),
    [groupedDirectory, selectedBatch]
  );
  const programList = selectedBatchData?.programs || [];
  const selectedProgramData = useMemo(
    () => programList.find((program) => equalsValue(program.label, selectedProgram)),
    [programList, selectedProgram]
  );
  const sectionList = selectedProgramData?.sections || [];

  const breadcrumbSegments = useMemo(() => {
    const segments = ['Directory'];
    if (selectedBatch) segments.push(`Batch ${selectedBatch}`);
    if (selectedProgram) segments.push(selectedProgram);
    if (selectedSection) segments.push(selectedSection);
    return segments;
  }, [selectedBatch, selectedProgram, selectedSection]);

  const handleFilterChange = (key, value) => {
    setSearchFilters((prev) => ({ ...prev, [key]: value }));
    setExpandedId(null);
  };

  const handleBatchSelect = (value) => {
    setSearchFilters((prev) => {
      const same = equalsValue(prev.batch_year, value);
      return {
        ...prev,
        batch_year: same ? '' : value,
        program: '',
        section: '',
      };
    });
    setExpandedId(null);
  };

  const handleProgramSelect = (value) => {
    if (!selectedBatch) return;
    setSearchFilters((prev) => {
      const same = equalsValue(prev.program, value);
      return {
        ...prev,
        program: same ? '' : value,
        section: '',
      };
    });
    setExpandedId(null);
  };

  const handleSectionSelect = (value) => {
    if (!selectedBatch || !selectedProgram) return;
    setSearchFilters((prev) => {
      const same = equalsValue(prev.section, value);
      return {
        ...prev,
        section: same ? '' : value,
      };
    });
    setExpandedId(null);
  };

  const resetFilters = () => {
    setSearchFilters((prev) => ({
      ...prev,
      batch_year: '',
      program: '',
      college: '',
      section: '',
      name: '',
      employment_status: ''
    }));
    setExpandedId(null);
  };

  const totalResults = sortedResults.length;
  const filterSummaryParts = [];
  if (selectedBatch) filterSummaryParts.push(`Batch ${selectedBatch}`);
  if (selectedProgram) filterSummaryParts.push(selectedProgram);
  if (selectedSection) filterSummaryParts.push(selectedSection);
  if (searchFilters.employment_status)
    filterSummaryParts.push(searchFilters.employment_status.replace(/_/g, ' ').toUpperCase());
  const filterSummary = filterSummaryParts.length ? filterSummaryParts.join(' • ') : 'All Batches';
  const breadcrumbText = breadcrumbSegments.join(' > ');
  const resultsEmptyMessage = filterSummaryParts.length ? 'No alumni found for the current filters.' : 'No alumni available yet.';

  const getAvatar = (profile = {}) => {
    const candidates = [
      profile.profile_photo_url,
      profile.profile_picture_url,
      profile.photo_url,
      profile.avatar_url,
      profile.profile_photo_path,
    ];
    for (const candidate of candidates) {
      const resolved = buildAssetUrl(candidate);
      if (resolved) return resolved;
    }
    return null;
  };

  const getInitials = (name = '') => {
    const parts = name.split(' ').filter(Boolean);
    if (!parts.length) return 'A';
    return parts.slice(0, 2).map((segment) => segment.charAt(0).toUpperCase()).join('');
  };

  const getContact = (profile = {}) =>
    profile.contact ||
    profile.contact_number ||
    profile.phone ||
    profile.phone_number ||
    profile.email ||
    '—';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Alumni Directory</h2>
        <p className="text-gray-600 mt-1">Connect with fellow MinSU alumni</p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-xl border border-gray-200"
      >
        <div className="p-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase font-semibold text-gray-500 tracking-wide">Directory Filters</p>
            <p className="text-sm text-gray-600">{filterSummary}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetFilters}
              className="px-3 py-2 text-sm font-semibold text-gray-600 border border-gray-200 rounded-lg hover:text-[var(--minsu-primary)] hover:border-[var(--minsu-primary)]"
            >
              Clear Filters
            </button>
            <button
              type="button"
              onClick={invokeReload}
              disabled={loading}
              className={`px-3 py-2 text-sm font-semibold rounded-lg border transition ${
                loading
                  ? 'text-gray-400 border-gray-200 cursor-not-allowed'
                  : 'text-[var(--minsu-primary)] border-[var(--minsu-primary)] hover:bg-[var(--minsu-primary)]/5'
              }`}
            >
              {loading ? 'Refreshing…' : 'Refresh Data'}
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="md:col-span-2 flex items-center gap-3 border border-gray-200 rounded-xl px-4 py-2 bg-gray-50">
              <MagnifyingGlassIcon className="h-5 w-5 text-gray-500" />
              <input
                type="text"
                value={searchFilters.name}
                onChange={(e) => handleFilterChange('name', e.target.value)}
                placeholder="Search by name, email, or batch"
                className="flex-1 bg-transparent outline-none text-sm"
              />
            </div>
            <select
              value={selectedBatch}
              onChange={(e) => handleBatchSelect(e.target.value || '')}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 text-sm"
            >
              <option value="">Batch Year</option>
              {groupedDirectory.map((batch) => (
                <option key={batch.key || batch.label} value={batch.label}>
                  {batch.label} ({batch.total})
                </option>
              ))}
            </select>
            <select
              value={selectedProgram}
              onChange={(e) => handleProgramSelect(e.target.value || '')}
              disabled={!selectedBatch}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 text-sm disabled:opacity-60"
            >
              <option value="">Program</option>
              {programList.map((program) => (
                <option key={program.key || program.label} value={program.label}>
                  {program.label}
                </option>
              ))}
            </select>
            <select
              value={selectedSection}
              onChange={(e) => handleSectionSelect(e.target.value || '')}
              disabled={!selectedProgram}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 text-sm disabled:opacity-60"
            >
              <option value="">Section</option>
              {sectionList.map((section) => (
                <option key={section.key || section.label} value={section.label}>
                  {section.label}
                </option>
              ))}
            </select>
            <select
              value={searchFilters.employment_status}
              onChange={(e) => handleFilterChange('employment_status', e.target.value)}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 text-sm"
            >
              <option value="">Employment</option>
              <option value="employed">Employed</option>
              <option value="unemployed">Unemployed</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-2 items-center text-xs text-gray-500">
            <span>Breadcrumb:</span>
            <span className="font-semibold text-gray-700">{breadcrumbText}</span>
            <span className="hidden sm:inline">•</span>
            <span>{totalResults.toLocaleString()} result{totalResults === 1 ? '' : 's'}</span>
          </div>
        </div>

        {error && (
          <div className="px-5 pb-4 text-sm text-red-600 bg-red-50 border-t border-red-100 flex flex-wrap items-center gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={invokeReload}
              className="text-xs font-semibold text-red-700 underline"
            >
              Retry
            </button>
          </div>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl shadow-xl border border-gray-200">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-gray-100">
          <div>
            <p className="text-sm font-semibold text-gray-900">Alumni ({totalResults})</p>
            <p className="text-xs text-gray-500">{filterSummary}</p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 bg-gray-50"
            >
              <option value="desc">Newest → Oldest</option>
              <option value="asc">Oldest → Newest</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500">
            <svg
              className="mx-auto h-10 w-10 text-[var(--minsu-primary)] animate-spin"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
            </svg>
            <h3 className="text-lg font-semibold text-gray-700 mt-4">Loading directory</h3>
            <p className="text-sm">Fetching the latest alumni records…</p>
          </div>
        ) : totalResults === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <UsersIcon className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-semibold text-gray-700">No alumni found</h3>
            <p className="text-sm">{resultsEmptyMessage}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {sortedResults.map((alum) => {
              const avatarUrl = getAvatar(alum);
              const name = alum.name || alum.full_name || 'Unnamed Alumni';
              const initials = getInitials(name);
              const program = alum.program || alum.program_name || '—';
              const college = alum.college || alum.college_name || '—';
              const section = alum.section || alum.section_name || '—';
              const batchLabel = alum.batch_year ? `Batch ${alum.batch_year}` : 'Batch —';
              const badgeColor = (alum.employment_status || '').toLowerCase() === 'employed'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800';
              const employmentStatus = alum.employment_status || 'Unknown';
              const presentEmployment = alum.company || alum.position
                ? `${alum.position || 'Role not set'}${alum.company ? ` @ ${alum.company}` : ''}`
                : 'No current job info';
              const employmentNotes = alum.employment_reason || (employmentStatus === 'employed' ? '—' : 'No reason provided');
              const contactInfo = getContact(alum);
              const isExpanded = expandedId === alum.id;

              return (
                <div key={alum.id || `${name}-${batchLabel}`} className="px-4 md:px-6 py-4">
                  <div className="grid md:grid-cols-[minmax(220px,2fr)_minmax(150px,1fr)_minmax(140px,1fr)_auto] items-center gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[var(--minsu-primary)] to-[var(--minsu-accent)] text-white flex items-center justify-center font-bold overflow-hidden shadow">
                        {avatarUrl ? (
                          <img src={avatarUrl} alt={name} className="w-full h-full object-cover" loading="lazy" />
                        ) : (
                          initials
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{name}</p>
                        <p className="text-sm text-gray-500 break-all">{alum.email || 'No email provided'}</p>
                        <p className="text-xs text-gray-400">{batchLabel}</p>
                      </div>
                    </div>
                    <div className="text-sm text-gray-700">
                      <p className="font-medium">{program}</p>
                      <p className="text-xs text-gray-500">{college}</p>
                      <p className="text-xs text-gray-500">Section {section}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${badgeColor}`}>
                        {employmentStatus}
                      </span>
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : alum.id)}
                        className="text-xs font-semibold text-[var(--minsu-primary)] inline-flex items-center gap-1"
                      >
                        {isExpanded ? 'Hide details' : 'Quick view'}
                        {isExpanded ? <ChevronUpIcon className="w-4 h-4" /> : <ChevronDownIcon className="w-4 h-4" />}
                      </button>
                    </div>
                    <div className="justify-self-end text-sm text-right text-gray-500">
                      <p>Updated {alum.updated_at ? new Date(alum.updated_at).toLocaleDateString() : '—'}</p>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 bg-gray-50 rounded-xl p-4 border border-dashed border-gray-200 text-sm text-gray-600">
                      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Contact</p>
                          <p className="font-semibold text-gray-900">{contactInfo}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Present Employment</p>
                          <p className="font-semibold text-gray-900">{presentEmployment}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Department / College</p>
                          <p className="font-semibold text-gray-900">{college}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Program / Section</p>
                          <p className="font-semibold text-gray-900">{program} • {section}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Employment Status</p>
                          <p className="font-semibold text-gray-900">{employmentStatus}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Employment Reason / Notes</p>
                          <p className="font-semibold text-gray-900">{employmentNotes}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}

// Messages Tab Component
function MessagesTab({ messages }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Messages</h2>
        <p className="text-gray-600 mt-1">Connect with alumni and admin</p>
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <ChatBubbleLeftRightIcon className="w-20 h-20 mx-auto mb-4 text-gray-300" />
        <h3 className="text-xl font-bold text-gray-900 mb-2">Messaging Coming Soon</h3>
        <p className="text-gray-600">Stay tuned for alumni-to-alumni and alumni-to-admin messaging</p>
      </div>
    </div>
  );
}

// Events Tab Component
function EventsTab({ events }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Events & News</h2>
        <p className="text-gray-600 mt-1">Stay updated with alumni activities</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {events.map((event, index) => (
          <motion.div
            key={event.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all"
          >
            <div 
              className="h-32 p-6 text-white flex flex-col justify-end"
              style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
            >
              <h3 className="text-xl font-bold">{event.title}</h3>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-2 text-gray-600 mb-3">
                <CalendarIcon className="w-5 h-5" />
                <span className="text-sm">{new Date(event.date).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-600 mb-3">
                <MapPinIcon className="w-5 h-5" />
                <span className="text-sm">{event.location}</span>
              </div>
              <p className="text-gray-600 text-sm mb-4">{event.description}</p>
              <button 
                className="w-full py-2 px-4 rounded-xl text-white font-semibold shadow-lg hover:shadow-xl transition-all"
                style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
              >
                Learn More
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// Notifications Tab Component
function NotificationsTab({ notifications }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Notifications</h2>
        <p className="text-gray-600 mt-1">Stay updated with important announcements</p>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
          <BellIcon className="w-20 h-20 mx-auto mb-4 text-gray-300" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">No New Notifications</h3>
          <p className="text-gray-600">You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notif, index) => (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all"
            >
              <div className="flex items-start gap-4">
                <div 
                  className="p-3 rounded-full text-white flex-shrink-0"
                  style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
                >
                  <BellIcon className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 mb-1">{notif.title}</h4>
                  <p className="text-gray-600 text-sm mb-2">{notif.message}</p>
                  <p className="text-xs text-gray-400">{new Date(notif.created_at).toLocaleString()}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

// Edit Profile Modal Component
function EditProfileModal({ profile, onClose, onUpdate }) {
  const [formData, setFormData] = useState(profile);

  const handleSubmit = async (e) => {
    e.preventDefault();
    // TODO: Implement update API call
    console.log('Updating profile:', formData);
    onUpdate();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-gray-900">Edit Profile</h3>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-all"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Full Name</label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[var(--minsu-accent)] focus:border-transparent"
                style={{ '--minsu-accent': MinsuColors.accent }}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Email</label>
              <input
                type="email"
                value={formData.email || ''}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[var(--minsu-accent)] focus:border-transparent"
                style={{ '--minsu-accent': MinsuColors.accent }}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Contact Number</label>
              <input
                type="tel"
                value={formData.phone || ''}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[var(--minsu-accent)] focus:border-transparent"
                style={{ '--minsu-accent': MinsuColors.accent }}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Gender</label>
              <select
                value={formData.gender || ''}
                onChange={(e) => setFormData({...formData, gender: e.target.value})}
                className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[var(--minsu-accent)] focus:border-transparent"
                style={{ '--minsu-accent': MinsuColors.accent }}
              >
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-gray-700 mb-2 block">Address</label>
              <textarea
                value={formData.address || ''}
                onChange={(e) => setFormData({...formData, address: e.target.value})}
                rows="3"
                className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[var(--minsu-accent)] focus:border-transparent resize-none"
                style={{ '--minsu-accent': MinsuColors.accent }}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-3 rounded-xl text-white font-semibold shadow-lg hover:shadow-xl transition-all"
              style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
            >
              Save Changes
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function ModalShell({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-gray-900">{title}</h3>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 transition-all">
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

function EditPersonalModal({ profile, onClose, onSaved, onNotify }) {
  const [form, setForm] = useState({
    name: profile.name || '',
    email: profile.email || '',
    phone: profile.phone || '',
    address: profile.address || '',
    gender: profile.gender || ''
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const currentPhotoUrl = buildAssetUrl(profile.profile_photo_path);

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      if (photoFile) {
        const fd = new FormData();
        fd.append('profile_picture', photoFile);
        await api.post('/api/v1/student/profile/update-photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      await api.patch('/api/v1/student/profile/personal', form);
      onNotify?.('Personal information updated successfully');
      await onSaved();
    } catch (err) {
      console.error(err);
      onNotify?.('Failed to update personal info', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell title="Edit Personal Information" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">Profile Picture</label>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200">
              {photoFile ? (
                <img src={URL.createObjectURL(photoFile)} alt="preview" className="w-full h-full object-cover" />
              ) : currentPhotoUrl ? (
                <img src={currentPhotoUrl} alt={profile.name} className="w-full h-full object-cover" />
              ) : (
                <UserIcon className="w-full h-full p-3 text-gray-400" />
              )}
            </div>
            <input type="file" accept="image/*" onChange={(e)=>setPhotoFile(e.target.files?.[0] || null)} />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Full Name</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Email</label>
            <input type="email" className="w-full px-4 py-2 rounded-xl border" value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Contact Number</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.phone} onChange={(e)=>setForm({...form,phone:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Gender</label>
            <select className="w-full px-4 py-2 rounded-xl border" value={form.gender} onChange={(e)=>setForm({...form,gender:e.target.value})}>
              <option value="">Select</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-gray-700 mb-2 block">Address</label>
            <textarea className="w-full px-4 py-2 rounded-xl border" rows={3} value={form.address} onChange={(e)=>setForm({...form,address:e.target.value})} />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl border">Cancel</button>
          <button
            type="submit"
            disabled={saving}
            className={`px-6 py-3 rounded-xl text-white flex items-center justify-center gap-2 ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
            style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
          >
            {saving ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" strokeOpacity="0.3" />
                  <path d="M21 12a9 9 0 01-9 9" />
                </svg>
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function EditAcademicModal({ profile, onClose, onSaved, onNotify, colleges = [], programs = [], sections = [] }) {
  const [form, setForm] = useState({
    college: profile.college || '',
    program: profile.program || profile.school || '',
    batch_year: profile.batch_year || '',
    section: profile.section || ''
  });
  const [saving, setSaving] = useState(false);
  const collegeOptions = Array.isArray(colleges) ? colleges : [];
  const programOptions = Array.isArray(programs) ? programs : [];
  const sectionOptions = Array.isArray(sections) && sections.length ? sections : ['Section 1', 'Section 2', 'Section 3', 'Section 4', 'Section 5'];

  const renderCustomOption = (value, options, keySuffix) => {
    if (!value || options.includes(value)) return null;
    return (
      <option key={`custom-${keySuffix}`} value={value}>
        {value}
      </option>
    );
  };

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await api.patch('/api/v1/student/profile/academic', form);
      onNotify?.('Academic information updated successfully');
      await onSaved();
    } catch (err) {
      console.error(err);
      onNotify?.('Failed to update academic info', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell title="Edit Academic Information" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Department/College</label>
            <select
              className="w-full px-4 py-2 rounded-xl border bg-white"
              value={form.college}
              onChange={(e)=>setForm({...form,college:e.target.value})}
            >
              <option value="">Select Department/College</option>
              {renderCustomOption(form.college, collegeOptions, 'college')}
              {collegeOptions.map((college) => (
                <option key={college} value={college}>{college}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Program/Course</label>
            <select
              className="w-full px-4 py-2 rounded-xl border bg-white"
              value={form.program}
              onChange={(e)=>setForm({...form,program:e.target.value})}
            >
              <option value="">Select Program/Course</option>
              {renderCustomOption(form.program, programOptions, 'program')}
              {programOptions.map((program) => (
                <option key={program} value={program}>{program}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Batch Year</label>
            <input type="number" className="w-full px-4 py-2 rounded-xl border" value={form.batch_year} onChange={(e)=>setForm({...form,batch_year:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Section</label>
            <select
              className="w-full px-4 py-2 rounded-xl border bg-white"
              value={form.section}
              onChange={(e)=>setForm({...form,section:e.target.value})}
            >
              <option value="">Select Section</option>
              {renderCustomOption(form.section, sectionOptions, 'section')}
              {sectionOptions.map((section) => (
                <option key={section} value={section}>{section}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl border">Cancel</button>
          <button
            type="submit"
            disabled={saving}
            className={`px-6 py-3 rounded-xl text-white flex items-center justify-center gap-2 ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
            style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
          >
            {saving ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" strokeOpacity="0.3" />
                  <path d="M21 12a9 9 0 01-9 9" />
                </svg>
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function EditEmploymentModal({ profile, onClose, onSaved, onNotify }) {
  const [form, setForm] = useState({
    company: profile.company || '',
    position: profile.position || '',
    employment_status: profile.employment_status || ''
  });
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await api.patch('/api/v1/student/profile/employment', form);
      onNotify?.('Employment information updated successfully');
      await onSaved();
    } catch (err) {
      console.error(err);
      onNotify?.('Failed to update employment info', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell title="Edit Employment Information" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Company</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.company} onChange={(e)=>setForm({...form,company:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Position</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.position} onChange={(e)=>setForm({...form,position:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Employment Status</label>
            <select className="w-full px-4 py-2 rounded-xl border" value={form.employment_status} onChange={(e)=>setForm({...form,employment_status:e.target.value})}>
              <option value="">Select</option>
              <option value="employed">Employed</option>
              <option value="unemployed">Unemployed</option>
              <option value="self-employed">Self-Employed</option>
              <option value="student">Student</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl border">Cancel</button>
          <button
            type="submit"
            disabled={saving}
            className={`px-6 py-3 rounded-xl text-white flex items-center justify-center gap-2 ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
            style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
          >
            {saving ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" strokeOpacity="0.3" />
                  <path d="M21 12a9 9 0 01-9 9" />
                </svg>
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function AddAwardModal({ onClose, onAdd, onNotify }) {
  const [form, setForm] = useState({ title: '', issuer: '', date: '', description: '' });
  async function submit(e) {
    e.preventDefault();
    try {
      const res = await api.post('/api/v1/student/profile/awards', form);
      onAdd(res.data.award);
      onNotify?.('Award added successfully');
    } catch (err) {
      console.error(err);
      onNotify?.('Failed to add award', 'error');
    }
  }
  return (
    <ModalShell title="Add Award" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">Title</label>
          <input className="w-full px-4 py-2 rounded-xl border" value={form.title} onChange={(e)=>setForm({...form,title:e.target.value})} required />
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Issuer</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.issuer} onChange={(e)=>setForm({...form,issuer:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Date</label>
            <input type="date" className="w-full px-4 py-2 rounded-xl border" value={form.date} onChange={(e)=>setForm({...form,date:e.target.value})} />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">Description</label>
          <textarea className="w-full px-4 py-2 rounded-xl border" rows={3} value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} />
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl border">Cancel</button>
          <button type="submit" className="px-6 py-3 rounded-xl text-white" style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}>Add Award</button>
        </div>
      </form>
    </ModalShell>
  );
}

function AddCertificationModal({ onClose, onAdd, onNotify }) {
  const [form, setForm] = useState({ title: '', issuer: '', date: '', expiry_date: '', credential_id: '' });
  async function submit(e) {
    e.preventDefault();
    try {
      const res = await api.post('/api/v1/student/profile/certifications', form);
      onAdd(res.data.certification);
      onNotify?.('Certification added successfully');
    } catch (err) {
      console.error(err);
      onNotify?.('Failed to add certification', 'error');
    }
  }
  return (
    <ModalShell title="Add Certification" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">Title</label>
          <input className="w-full px-4 py-2 rounded-xl border" value={form.title} onChange={(e)=>setForm({...form,title:e.target.value})} required />
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Issuer</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.issuer} onChange={(e)=>setForm({...form,issuer:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Issued Date</label>
            <input type="date" className="w-full px-4 py-2 rounded-xl border" value={form.date} onChange={(e)=>setForm({...form,date:e.target.value})} />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Expiry Date</label>
            <input type="date" className="w-full px-4 py-2 rounded-xl border" value={form.expiry_date} onChange={(e)=>setForm({...form,expiry_date:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Credential ID</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.credential_id} onChange={(e)=>setForm({...form,credential_id:e.target.value})} />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl border">Cancel</button>
          <button type="submit" className="px-6 py-3 rounded-xl text-white" style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}>Add Certification</button>
        </div>
      </form>
    </ModalShell>
  );
}

function Toast({ toast, onClose }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-4 right-4 z-[120]"
        >
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl text-white ${
              toast.tone === 'error' ? 'bg-red-600' : 'bg-emerald-600'
            }`}
          >
            <CheckCircleIcon className="w-5 h-5" />
            <p className="text-sm font-semibold">{toast.message}</p>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20">
              <XMarkIcon className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
