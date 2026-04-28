import React, { useEffect, useState } from 'react'
import { observationService } from '../services/medications'
import { Activity, Plus, X, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import toast from 'react-hot-toast'

const LOINC_PRESETS = [
  { code: '8310-5', display: 'Température corporelle', unit: '°C' },
  { code: '8867-4', display: 'Fréquence cardiaque', unit: 'bpm' },
  { code: '8480-6', display: 'Pression artérielle systolique', unit: 'mmHg' },
  { code: '8462-4', display: 'Pression artérielle diastolique', unit: 'mmHg' },
  { code: '2708-6', display: 'Saturation en oxygène (SpO2)', unit: '%' },
  { code: '29463-7', display: 'Poids corporel', unit: 'kg' },
  { code: '8302-2', display: 'Taille', unit: 'cm' },
  { code: '39156-5', display: 'IMC', unit: 'kg/m²' },
]

const INTERPRETATION_ICONS = {
  normal: <Minus size={14} className="text-green-600" />,
  high: <TrendingUp size={14} className="text-red-600" />,
  low: <TrendingDown size={14} className="text-blue-600" />,
}

export default function MedicalRecords() {
  const [observations, setObservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [preset, setPreset] = useState(LOINC_PRESETS[0])
  const [form, setForm] = useState({
    code: LOINC_PRESETS[0].code,
    code_display: LOINC_PRESETS[0].display,
    value_quantity: '',
    value_unit: LOINC_PRESETS[0].unit,
    interpretation: 'normal',
    notes: '',
    category: 'vital-signs',
  })

  const load = () => {
    setLoading(true)
    observationService.list()
      .then(({ data }) => setObservations(data.entry || []))
      .catch(() => toast.error('Erreur'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handlePresetChange = (e) => {
    const p = LOINC_PRESETS.find(p => p.code === e.target.value)
    if (p) {
      setPreset(p)
      setForm({ ...form, code: p.code, code_display: p.display, value_unit: p.unit })
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await observationService.create({ ...form, value_quantity: parseFloat(form.value_quantity) })
      toast.success('Observation enregistrée')
      setShowModal(false)
      load()
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur') }
  }

  // Group by category
  const grouped = observations.reduce((acc, ob) => {
    const cat = ob.category?.[0]?.coding?.[0]?.code || 'other'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(ob)
    return acc
  }, {})

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dossier médical</h1>
          <p className="text-gray-500 text-sm mt-1">Observations FHIR R4 — {observations.length} entrée(s)</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Ajouter observation
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="card animate-pulse h-20 bg-gray-100" />)}</div>
      ) : observations.length === 0 ? (
        <div className="card text-center py-12">
          <Activity className="mx-auto text-gray-300 mb-3" size={48} />
          <p className="text-gray-500">Aucune observation enregistrée</p>
        </div>
      ) : (
        Object.entries(grouped).map(([cat, obs]) => (
          <div key={cat} className="mb-6">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">{cat.replace('-', ' ')}</h2>
            <div className="grid md:grid-cols-2 gap-3">
              {obs.map((ob) => (
                <div key={ob.id} className="card">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium text-gray-900">{ob.code?.text}</p>
                    <div className="flex items-center gap-1">
                      {INTERPRETATION_ICONS[ob.interpretation?.[0]?.text] || INTERPRETATION_ICONS.normal}
                      <span className={`badge text-xs ${
                        ob.interpretation?.[0]?.text === 'high' ? 'bg-red-50 text-red-600' :
                        ob.interpretation?.[0]?.text === 'low' ? 'bg-blue-50 text-blue-600' :
                        'bg-green-50 text-green-600'
                      }`}>
                        {ob.interpretation?.[0]?.text || 'normal'}
                      </span>
                    </div>
                  </div>
                  {ob.valueQuantity && (
                    <p className="text-2xl font-bold text-gray-900">
                      {ob.valueQuantity.value}
                      <span className="text-sm font-normal text-gray-500 ml-1">{ob.valueQuantity.unit}</span>
                    </p>
                  )}
                  {ob.valueString && <p className="text-gray-700">{ob.valueString}</p>}
                  <p className="text-xs text-gray-400 mt-2">
                    {ob.effectiveDateTime ? format(parseISO(ob.effectiveDateTime), 'd MMM yyyy HH:mm', { locale: fr }) : '—'}
                  </p>
                  {ob.note?.[0]?.text && <p className="text-sm text-gray-500 mt-1 italic">{ob.note[0].text}</p>}
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-gray-900">Nouvelle observation</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type de mesure *</label>
                <select className="input-field" value={form.code} onChange={handlePresetChange}>
                  {LOINC_PRESETS.map(p => <option key={p.code} value={p.code}>{p.display}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Valeur *</label>
                  <input type="number" step="0.1" className="input-field" value={form.value_quantity} onChange={e => setForm({ ...form, value_quantity: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unité</label>
                  <input className="input-field" value={form.value_unit} onChange={e => setForm({ ...form, value_unit: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Interprétation</label>
                <select className="input-field" value={form.interpretation} onChange={e => setForm({ ...form, interpretation: e.target.value })}>
                  <option value="normal">Normal</option>
                  <option value="high">Élevé</option>
                  <option value="low">Bas</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea className="input-field" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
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
