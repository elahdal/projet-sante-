import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { authService } from '../services/auth'
import { User, Shield, Key, Save, Edit3 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Profile() {
  const { user, refreshUser } = useAuth()
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    date_of_birth: user?.date_of_birth || '',
    phone: user?.phone || '',
    address: user?.address || '',
    ramq: user?.ramq || '',
  })

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const handleSave = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await authService.updateMe(form)
      await refreshUser()
      toast.success('Profil mis à jour')
      setEditing(false)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur')
    } finally {
      setLoading(false)
    }
  }

  const Field = ({ label, value, name, type = 'text', placeholder }) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {editing ? (
        <input type={type} className="input-field" value={form[name]} onChange={set(name)} placeholder={placeholder} />
      ) : (
        <p className="text-gray-900 py-2 px-3 bg-gray-50 rounded-lg border border-gray-100">
          {value || <span className="text-gray-400">Non renseigné</span>}
        </p>
      )}
    </div>
  )

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Mon profil</h1>
        {!editing && (
          <button onClick={() => setEditing(true)} className="btn-secondary flex items-center gap-2">
            <Edit3 size={16} /> Modifier
          </button>
        )}
      </div>

      {/* Avatar */}
      <div className="card mb-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-2xl font-bold">
            {user?.first_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {user?.first_name && user?.last_name ? `${user.first_name} ${user.last_name}` : user?.email}
            </h2>
            <p className="text-gray-500">{user?.email}</p>
            <span className="badge bg-blue-100 text-blue-700 mt-1 capitalize">{user?.role}</span>
          </div>
        </div>
      </div>

      {/* Informations personnelles */}
      <form onSubmit={handleSave}>
        <div className="card mb-4">
          <div className="flex items-center gap-2 mb-4">
            <User size={18} className="text-gray-500" />
            <h3 className="font-semibold text-gray-900">Informations personnelles</h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Prénom" value={user?.first_name} name="first_name" />
            <Field label="Nom" value={user?.last_name} name="last_name" />
            <Field label="Date de naissance" value={user?.date_of_birth} name="date_of_birth" type="date" />
            <Field label="Téléphone" value={user?.phone} name="phone" placeholder="514-000-0000" />
          </div>
          <div className="mt-4">
            <Field label="Adresse" value={user?.address} name="address" placeholder="123 rue Example, Montréal, QC" />
          </div>
          <div className="mt-4">
            <Field label="Numéro RAMQ" value={user?.ramq ? `${user.ramq.slice(0, 4)}…` : null} name="ramq" placeholder="ABCD 1234 5678" />
          </div>
        </div>

        {/* Sécurité et conformité */}
        <div className="card mb-4">
          <div className="flex items-center gap-2 mb-4">
            <Shield size={18} className="text-green-600" />
            <h3 className="font-semibold text-gray-900">Sécurité et conformité Loi 25</h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-sm text-gray-600">Consentement Loi 25</span>
              <span className={`badge ${user?.consent_given ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {user?.consent_given ? '✓ Accordé' : '✗ Manquant'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-sm text-gray-600">Chiffrement des données</span>
              <span className="badge bg-green-100 text-green-700">✓ AES-256-GCM</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-sm text-gray-600">Authentification JWT</span>
              <span className="badge bg-green-100 text-green-700">✓ 15 min access / 7j refresh</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-gray-600">Audit trail</span>
              <span className="badge bg-green-100 text-green-700">✓ Actif</span>
            </div>
          </div>
        </div>

        {editing && (
          <div className="flex gap-3">
            <button type="button" onClick={() => setEditing(false)} className="btn-secondary flex-1">Annuler</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
              <Save size={16} /> {loading ? 'Sauvegarde...' : 'Sauvegarder'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}
