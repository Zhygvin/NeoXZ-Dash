import React, { useState, useEffect } from 'react';
import { 
  Users, Plus, Trash2, RefreshCw, CheckCircle, Search, User, Mail, Phone, Briefcase
} from 'lucide-react';
import { 
  listGoogleContacts, createGoogleContact, deleteGoogleContact, PersonContact 
} from '../lib/workspace';
import { isValidGoogleAccessToken } from '../lib/firebase';
import WorkspaceAuthBanner from './WorkspaceAuthBanner';

interface ContactsTabProps {
  token: string;
}

export default function ContactsTab({ token }: ContactsTabProps) {
  const [contacts, setContacts] = useState<PersonContact[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // New Contact states
  const [givenName, setGivenName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadContacts = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listGoogleContacts(token);
      setContacts(data);
    } catch (err: any) {
      console.error(err);
      setError('Could not download contact connections.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContacts();
  }, [token]);

  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!givenName.trim()) return;
    setIsCreating(true);
    setError(null);
    setSuccess(null);
    try {
      await createGoogleContact(token, givenName, familyName, email, phone, company, jobTitle);
      setGivenName('');
      setFamilyName('');
      setEmail('');
      setPhone('');
      setCompany('');
      setJobTitle('');
      setSuccess(`Contact "${givenName} ${familyName}".trim() registered successfully!`);
      await loadContacts();
    } catch (err: any) {
      console.error(err);
      setError('Contact registration failed: ' + err.message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteContact = async (resourceName: string, name: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete contact "${name}" from Google Connections? This action cannot be undone.`
    );
    if (!confirmed) return;

    setError(null);
    setSuccess(null);
    try {
      await deleteGoogleContact(token, resourceName);
      setSuccess('Contact connection successfully deleted.');
      await loadContacts();
    } catch (err: any) {
      console.error(err);
      setError('Failed to delete contact: ' + err.message);
    }
  };

  const filteredContacts = contacts.filter(contact => {
    const fullName = contact.names?.[0]?.displayName || '';
    const emailVal = contact.emailAddresses?.[0]?.value || '';
    const phoneVal = contact.phoneNumbers?.[0]?.value || '';
    const orgVal = contact.organizations?.[0]?.name || '';

    return (
      fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emailVal.toLowerCase().includes(searchQuery.toLowerCase()) ||
      phoneVal.toLowerCase().includes(searchQuery.toLowerCase()) ||
      orgVal.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-semibold text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-emerald-400" />
          Google Contacts Directory
        </h2>
        <p className="text-xs text-gray-400 mt-1">Manage network directories, system nodes administrators, and client connections.</p>
      </div>

      {!isValidGoogleAccessToken(token) && (
        <WorkspaceAuthBanner
          variant="compact"
          serviceName="Google Contacts"
        />
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-xs text-red-400 font-mono">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-xs text-emerald-400 flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Contact Creator Form */}
        <div className="space-y-6">
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2 flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" />
              ADD CONNECTION
            </h3>
            <form onSubmit={handleCreateContact} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono text-gray-400 uppercase mb-1">First Name</label>
                  <input 
                    type="text" 
                    value={givenName}
                    onChange={(e) => setGivenName(e.target.value)}
                    placeholder="Neil"
                    className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-gray-400 uppercase mb-1">Last Name</label>
                  <input 
                    type="text" 
                    value={familyName}
                    onChange={(e) => setFamilyName(e.target.value)}
                    placeholder="Balog"
                    className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-mono text-gray-400 uppercase mb-1">Email</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="neoxzpress@atlassian.net"
                  className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-gray-400 uppercase mb-1">Phone</label>
                <input 
                  type="tel" 
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+63 917..."
                  className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono text-gray-400 uppercase mb-1">Company</label>
                  <input 
                    type="text" 
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="NEOXZ"
                    className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-gray-400 uppercase mb-1">Job Title</label>
                  <input 
                    type="text" 
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="Director"
                    className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={isCreating}
                className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-medium py-2 rounded text-xs transition-colors cursor-pointer"
              >
                {isCreating ? 'Registering...' : 'Register Contact'}
              </button>
            </form>
          </div>
        </div>

        {/* Connections List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono">
                CONNECTIONS DIRECTORY ({filteredContacts.length})
              </h3>
              <div className="flex items-center gap-3">
                <div className="relative w-48 sm:w-64">
                  <Search className="absolute left-3 top-2 w-3.5 h-3.5 text-gray-500" />
                  <input 
                    type="text"
                    placeholder="Search connections..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-4 py-1.5 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none"
                  />
                </div>
                <button 
                  onClick={loadContacts}
                  disabled={loading}
                  className="p-1.5 hover:bg-white/5 rounded text-gray-400 hover:text-white transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <div className="w-8 h-8 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" />
                  <span className="text-xs font-mono text-gray-500 tracking-widest uppercase font-bold">DOWNLOADING CONNECTIONS...</span>
                </div>
              ) : filteredContacts.map((contact) => {
                const fullName = contact.names?.[0]?.displayName || 'Unnamed Contact';
                const mainEmail = contact.emailAddresses?.[0]?.value || '';
                const mainPhone = contact.phoneNumbers?.[0]?.value || '';
                const organization = contact.organizations?.[0]?.name || '';
                const role = contact.organizations?.[0]?.title || '';

                return (
                  <div key={contact.resourceName} className="bg-white/5 rounded-xl border border-white/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-emerald-400/20 transition-all group">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-mono font-semibold shrink-0">
                        {fullName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="space-y-1 min-w-0">
                        <h4 className="text-sm font-semibold text-white truncate">{fullName}</h4>
                        
                        <div className="flex flex-col sm:flex-row sm:items-center gap-x-3 gap-y-1 text-xs text-gray-400 font-mono">
                          {mainEmail && (
                            <span className="flex items-center gap-1">
                              <Mail className="w-3 h-3 text-emerald-400/65" />
                              {mainEmail}
                            </span>
                          )}
                          {mainPhone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3 text-emerald-400/65" />
                              {mainPhone}
                            </span>
                          )}
                          {(organization || role) && (
                            <span className="flex items-center gap-1">
                              <Briefcase className="w-3 h-3 text-emerald-400/65" />
                              {role ? `${role} at ` : ''}{organization || 'Independent'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteContact(contact.resourceName, fullName)}
                      className="bg-red-500/5 hover:bg-red-500/10 text-red-400 border border-red-500/10 hover:border-red-400/30 p-2 rounded-lg text-xs font-mono transition-all self-end sm:self-center opacity-0 group-hover:opacity-100 cursor-pointer"
                      title="Delete Contact"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}

              {filteredContacts.length === 0 && !loading && (
                <div className="text-center py-12 text-gray-500 space-y-2">
                  <User className="w-10 h-10 text-gray-700 mx-auto" />
                  <p className="text-xs font-mono">NO ACTIVE CONNECTIONS FOUND.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
