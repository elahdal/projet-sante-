import React, { useEffect, useState } from 'react'
import { medicationService } from '../services/medications'
import { Pill, Plus, X, AlertCircle } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import toast from 'react-hot-toast'

const STATUS_COLORS = {
  active: 'bg-green-100 text-green-700',
  completed: 'bg-gray-100 text-gray-600',
  stopped: 'bg-red-100 text-red-700',
  cancelled: 'bg-red-100 text-red-700',
}

export default function Medications() {
  const [medications, setMedications] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({
    medication_name: '', medication_code: '', dosage_instruction: '',
    frequency: '', route: 'orale', quantity: '', refills: 0, notes: '',
  })

  const load = () => {
    setLoading(true)
    medicationService.list()
      .then(({ data }) => setMedications(data.entry || []))
      .catch(() => toast.error('Erreur de chargement'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await medicationService.create(form)
      toast.success('Médicament ajouté')
      setShowModal(false)
      setForm({ medication_name: '', medication_code: '', dosage_instruction: '', frequency: '', route: 'orale', quantity: '', refills: 0, notes: '' })
      load()
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur') }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const active = medications.filter(m => m.status === 'active')

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Médicaments</h1>
          <p className="text-gray-500 text-sm mt-1">{active.length} ordonnance(s) active(s)</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Ajouter
        </button>
      </div>

      {active.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-start gap-3">
          <AlertCircle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800">
            Vous avez <strong>{active.length}</strong> médicament(s) actif(s). Respectez les posologies prescrites.
          </p>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="card animate-pulse h-24 bg-gray-100" />)}</div>
      ) : medications.length === 0 ? (
        <div className="card text-center py-12">
          <Pill className="mx-auto text-gray-300 mb-3" size={48} />
          <p className="text-gray-500">Aucune ordonnance enregistrée</p>
        </div>
      ) : (
        <div className="space-y-3">
          {medications.map((med) => (
            <div key={med.id} className="card">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Pill size={22} className="text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-gray-900">
                        {med.medicationCodeableConcept?.text}
                        {med.medicationCodeableConcept?.coding?.[0]?.code && (
                          <span className="text-sm text-gray-400 ml-2">DIN: {med.medicationCodeableConcept.coding[0].code}</span>
                        )}
                      </p>
                      {med.dosageInstruction?.[0]?.text && (
                        <p className="text-sm text-gray-600 mt-1">💊 {med.dosageInstruction[0].text}</p>
                      )}
                      {med.dosageInstruction?.[0]?.route?.text && (
                        <p className="text-sm text-gray-500">Voie : {med.dosageInstruction[0].route.text}</p>
                      )}
                      {med.note?.[0]?.text && (
                        <p className="text-sm text-gray-500 mt-1 italic">{med.note[0].text}</p>
                      )}
                      <p className="text-xs text-gray-400 mt-1">
                        Prescrit le {med.authoredOn ? format(parseISO(med.authoredOn), 'd MMM yyyy', { locale: fr }) : '—'}
                      </p>
                    </div>
                    <span className={`badge ${STATUS_COLORS[med.status] || 'bg-gray-100 text-gray-600'} flex-shrink-0`}>
                      {med.status === 'active' ? 'Actif' : med.status === 'completed' ? 'Terminé' : 'Arrêté'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-gray-900">Nouvelle ordonnance</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Médicament *</label>
                <input className="input-field" value={form.medication_name} onChange={set('medication_name')} placeholder="Ex: Metformine" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Code DIN</label>
                <input className="input-field" value={form.medication_code} onChange={set('medication_code')} placeholder="Ex: 02229975" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Posologie *</label>
                <input className="input-field" value={form.dosage_instruction} onChange={set('dosage_instruction')} placeholder="Ex: 500mg deux fois par jour" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fréquence</label>
                  <input className="input-field" value={form.frequency} onChange={set('frequency')} placeholder="2x/jour" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Voie</label>
                  <select className="input-field" value={form.route} onChange={set('route')}>
                    <option value="orale">Orale</option>
                    <option value="IV">IV</option>
                    <option value="SC">Sous-cutanée</option>
                    <option value="topique">Topique</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantité</label>
                  <input className="input-field" value={form.quantity} onChange={set('quantity')} placeholder="Ex: 30 comprimés" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Renouvellements</label>
                  <input type="number" className="input-field" value={form.refills} onChange={set('refills')} min="0" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea className="input-field" rows={2} value={form.notes} onChange={set('notes')} placeholder="Instructions supplémentaires" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Annuler</button>
                <button type="submit" className="btn-primary flex-1">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
