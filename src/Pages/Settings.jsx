import React, { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Lock, ShieldCheck, User, Camera, CalendarDays, Fingerprint, Copy, CheckCircle2, Building2 } from 'lucide-react';

function Settings() {
  const { user, updateAuthUser } = useAuth();
  
  // Security State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [secLoading, setSecLoading] = useState(false);

  // Profile State
  const [companyName, setCompanyName] = useState(user?.companyName || 'StaffPro Workspace');
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || '');
  const [profLoading, setProfLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef(null);

  const staffId = user?.id ? user.id.slice(-8).toUpperCase() : 'N/A';
  const joinDate = user?.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';

  const handleCopyId = () => {
    navigator.clipboard.writeText(staffId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Staff ID copied to clipboard');
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) return toast.error('New passwords do not match!');
    if (newPassword.length < 6) return toast.error('Password must be at least 6 characters');

    setSecLoading(true);
    try {
      await api.updatePassword({ userId: user.id, currentPassword, newPassword });
      toast.success('Password securely updated!');
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (err) {
      toast.error(err.message || 'Failed to update password');
    } finally {
      setSecLoading(false);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setProfLoading(true);
    try {
      const response = await api.updateProfile({ userId: user.id, avatar: avatarPreview, companyName: companyName });
      updateAuthUser(response.user);
      toast.success('Workspace updated successfully!');
    } catch (err) {
      toast.error(err.message || 'Update failed');
    } finally {
      setProfLoading(false);
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast.error("Image must be smaller than 2MB");
    
    // Preview the image instantly
    const reader = new FileReader();
    reader.onloadend = async () => {
      setAvatarPreview(reader.result);
      // Auto-save the avatar for better UX
      try {
        const response = await api.updateProfile({ userId: user.id, avatar: reader.result });
        updateAuthUser(response.user);
        toast.success("Profile picture updated!");
      } catch (err) {
        toast.error("Failed to save picture");
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 animate-fadeIn w-full relative">
      {/* Decorative Background Glows */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/10 dark:bg-indigo-500/20 rounded-full blur-[100px] pointer-events-none mix-blend-multiply dark:mix-blend-screen"></div>
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-violet-500/10 dark:bg-violet-500/20 rounded-full blur-[100px] pointer-events-none mix-blend-multiply dark:mix-blend-screen"></div>

      {/* Header */}
      <div className="mb-10 relative z-10">
        <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">Account Settings</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2 text-lg font-medium">Manage your digital workspace identity.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
        
        {/* LEFT COLUMN: Identity & Bio (Bento Layout) */}
        <div className="lg:col-span-1 space-y-8">
          
          {/* Identity Card */}
          <div className="bg-white/70 dark:bg-slate-800/60 backdrop-blur-xl rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-700 relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-br from-indigo-500 via-purple-500 to-violet-500 opacity-90"></div>
            
            <div className="relative mt-8 flex flex-col items-center">
              <div className="relative">
                <div className="w-28 h-28 rounded-2xl border-4 border-white dark:border-slate-800 shadow-xl overflow-hidden bg-slate-50 dark:bg-slate-900 flex items-center justify-center transform transition-transform group-hover:scale-105">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <User size={48} className="text-slate-300 dark:text-slate-600" />
                  )}
                </div>
                <button 
                  onClick={() => fileInputRef.current.click()}
                  className="absolute -bottom-3 -right-3 w-10 h-10 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl shadow-lg flex items-center justify-center hover:bg-indigo-600 dark:hover:bg-indigo-400 dark:hover:text-white transition-colors border-2 border-white dark:border-slate-800"
                  title="Upload Picture"
                >
                  <Camera size={18} />
                </button>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageChange} />
              </div>

              <div className="mt-6 text-center">
                <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight capitalize">{user?.name}</h2>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold uppercase tracking-wider mt-2">
                  <ShieldCheck size={14} className={user?.role === 'admin' ? "text-indigo-500 dark:text-indigo-400" : "text-emerald-500 dark:text-emerald-400"} />
                  {user?.role} Account
                </div>
                <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mt-3">{user?.email}</p>
              </div>
            </div>
          </div>

          {/* Verification Badges */}
          <div className="bg-white/70 dark:bg-slate-800/60 backdrop-blur-xl rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-700 space-y-4">
            <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4">Verification Metadata</h3>
            
            <div className="flex items-center justify-between p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-500/10 border border-indigo-50 dark:border-indigo-500/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-indigo-500 dark:text-indigo-400">
                  <Fingerprint size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold text-indigo-400 dark:text-indigo-500 uppercase tracking-wider">Staff ID</p>
                  <p className="text-slate-900 dark:text-indigo-100 font-black font-mono tracking-tight">{staffId}</p>
                </div>
              </div>
              <button onClick={handleCopyId} className="p-2 hover:bg-indigo-100 dark:hover:bg-indigo-500/30 rounded-lg transition-colors text-indigo-500 dark:text-indigo-400">
                {copied ? <CheckCircle2 size={18} /> : <Copy size={18} />}
              </button>
            </div>

            <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-700">
              <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                <CalendarDays size={20} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Member Since</p>
                <p className="text-slate-900 dark:text-white font-bold">{joinDate}</p>
              </div>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Settings Form */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Workspace Controls (Admin Only) */}
          {user?.role === 'admin' && (
            <div className="bg-white/70 dark:bg-slate-800/60 backdrop-blur-xl rounded-3xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
              <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                    <Building2 className="text-indigo-500 dark:text-indigo-400" /> Workspace Settings
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">Configure global environment branding.</p>
                </div>
              </div>
              <div className="p-8">
                <form onSubmit={handleProfileUpdate} className="space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Company Name</label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full px-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-indigo-500/10 dark:focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 transition-all font-medium text-slate-900 dark:text-white"
                      placeholder="Enter company name"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={profLoading}
                    className="px-6 py-3.5 rounded-2xl font-bold text-white dark:text-slate-900 bg-slate-900 dark:bg-white hover:bg-indigo-600 dark:hover:bg-indigo-400 transition-all shadow-lg hover:shadow-indigo-500/25 disabled:opacity-50"
                  >
                    {profLoading ? 'Syncing...' : 'Update Workspace'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Security Node */}
          <div className="bg-white/70 dark:bg-slate-800/60 backdrop-blur-xl rounded-3xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                <ShieldCheck className="text-emerald-500 dark:text-emerald-400" /> Security Node
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">Enforce cryptographic security parameters.</p>
            </div>
            
            <div className="p-8">
              <form onSubmit={handlePasswordChange} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Current Authentication Key</label>
                    <div className="relative">
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full pl-12 pr-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-emerald-500/10 dark:focus:ring-emerald-500/20 focus:border-emerald-500 dark:focus:border-emerald-400 transition-all text-slate-900 dark:text-white font-medium"
                        placeholder="••••••••"
                      />
                      <Lock size={18} className="absolute left-4 top-4 text-emerald-500 dark:text-emerald-400" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">New Protocol Key</label>
                    <div className="relative">
                      <input
                        type="password"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full pl-12 pr-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-emerald-500/10 dark:focus:ring-emerald-500/20 focus:border-emerald-500 dark:focus:border-emerald-400 transition-all text-slate-900 dark:text-white font-medium"
                        placeholder="Requires min 6 chars"
                      />
                      <Lock size={18} className="absolute left-4 top-4 text-slate-400 dark:text-slate-500" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Verify New Key</label>
                    <div className="relative">
                      <input
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full pl-12 pr-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-emerald-500/10 dark:focus:ring-emerald-500/20 focus:border-emerald-500 dark:focus:border-emerald-400 transition-all text-slate-900 dark:text-white font-medium"
                        placeholder="Retype new key"
                      />
                      <Lock size={18} className="absolute left-4 top-4 text-slate-400 dark:text-slate-500" />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-700 flex justify-end">
                  <button
                    type="submit"
                    disabled={secLoading}
                    className="px-8 py-3.5 rounded-2xl font-bold text-white dark:text-slate-900 bg-slate-900 dark:bg-emerald-400 hover:bg-emerald-500 dark:hover:bg-emerald-300 transition-all shadow-lg hover:shadow-emerald-500/25 disabled:opacity-50"
                  >
                    {secLoading ? 'Encrypting...' : 'Deploy Security Update'}
                  </button>
                </div>
              </form>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default Settings;
