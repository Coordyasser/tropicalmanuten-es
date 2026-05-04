import { useState, useMemo } from 'react'
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths,
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronDown, ChevronLeft, ChevronRight, Copy, Eye, MapPin, Pencil, Tag, User, Wrench, X } from 'lucide-react'
import type { AdminTicket } from '../../hooks/useAdminTickets'
import type { TicketStatus } from '../../types/database'
import EditTicketModal from './EditTicketModal'

interface CalendarioAdminProps {
  tickets: AdminTicket[]
  loading: boolean
  onVerTicket: (ticket: AdminTicket) => void
  onDuplicarTicket: (ticket: AdminTicket) => void
  onAtenderTicket: (ticket: AdminTicket) => void
  onRefresh: () => void
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab']

function ticketLabel(t: AdminTicket): string {
  const project = t.project?.name ?? '—'
  const local   = [t.unidade, t.bloco ? `Bl.${t.bloco}` : null].filter(Boolean).join(' ')
  return local ? `${project} · ${local}` : project
}

function formatDateTitle(day: Date): string {
  const title = format(day, "d 'de' MMMM 'de' yyyy", { locale: ptBR })
  return title.charAt(0).toUpperCase() + title.slice(1)
}

// ── StatusBadge ───────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: AdminTicket['status'] }) {
  const cfg = status === 'concluido'
    ? { bg: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500', label: 'Concluido' }
    : status === 'pendente'
    ? { bg: 'bg-orange-100 text-orange-700',   dot: 'bg-orange-400',  label: 'Pendente'  }
    : { bg: 'bg-slate-100 text-slate-600',     dot: 'bg-slate-400',   label: 'Aberto'    }
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${cfg.bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}

// ── DayTicketsModal ───────────────────────────────────────────────────────────
interface DayTicketsModalProps {
  day: Date
  tickets: AdminTicket[]
  onClose: () => void
  onVerTicket: (t: AdminTicket) => void
  onEditTicket: (t: AdminTicket) => void
  onDuplicarTicket: (t: AdminTicket) => void
  onAtenderTicket: (t: AdminTicket) => void
}

function DayTicketsModal({
  day, tickets, onClose,
  onVerTicket, onEditTicket, onDuplicarTicket, onAtenderTicket,
}: DayTicketsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />

      {/* Panel */}
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wide mb-0.5">Agenda</p>
            <h2 className="font-bold text-slate-800 text-base">{formatDateTitle(day)}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-100 transition-colors text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {tickets.map(t => (
            <div
              key={t.id}
              className="bg-slate-50 rounded-xl border border-slate-100 px-4 py-3"
            >
              {/* Location */}
              <div className="flex items-center gap-2 mb-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="font-semibold text-sm text-slate-800 truncate">
                  {t.project?.name ?? '—'}
                  {t.unidade && <span className="font-normal text-slate-400"> · Unid. {t.unidade}</span>}
                  {t.bloco   && <span className="font-normal text-slate-400"> / Bl. {t.bloco}</span>}
                </span>
              </div>

              {/* Description */}
              {t.description && (
                <p className="text-xs text-slate-500 line-clamp-2 mb-2">{t.description}</p>
              )}

              {/* Meta row */}
              <div className="flex items-center gap-2 flex-wrap mb-2.5">
                <StatusBadge status={t.status} />
                {t.technician?.name && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <User className="w-3 h-3" /> {t.technician.name}
                  </span>
                )}
                {t.categoria && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <Tag className="w-3 h-3" /> {t.categoria}
                  </span>
                )}
                {t.scheduled_time && (
                  <span className="ml-auto text-[11px] text-slate-400">
                    {t.scheduled_time.slice(0, 5)}
                  </span>
                )}
              </div>

              {/* ── Action buttons ── */}
              <div className="flex items-center gap-0.5 pt-2 border-t border-slate-100">
                <button
                  onClick={() => { onVerTicket(t); onClose() }}
                  title="Visualizar"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-blue-600 hover:bg-blue-50 transition-colors">
                  <Eye className="w-3.5 h-3.5" /> Visualizar
                </button>
                <button
                  onClick={() => { onEditTicket(t); onClose() }}
                  title="Editar"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-500 hover:bg-slate-100 transition-colors">
                  <Pencil className="w-3.5 h-3.5" /> Editar
                </button>
                <button
                  onClick={() => { onDuplicarTicket(t); onClose() }}
                  title="Copiar chamado"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-violet-600 hover:bg-violet-50 transition-colors">
                  <Copy className="w-3.5 h-3.5" /> Copiar
                </button>
                <button
                  onClick={() => { onAtenderTicket(t); onClose() }}
                  title="Responder pelo técnico"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-emerald-600 hover:bg-emerald-50 transition-colors">
                  <Wrench className="w-3.5 h-3.5" /> Responder
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50">
          <p className="text-xs text-slate-400 text-center">
            {tickets.length} chamado{tickets.length !== 1 ? 's' : ''} neste dia
          </p>
        </div>
      </div>
    </div>
  )
}

// ── Status filter config ──────────────────────────────────────────────────────
const STATUS_FILTERS: { value: TicketStatus; label: string; dot: string; active: string; inactive: string }[] = [
  {
    value:    'aberto',
    label:    'Em aberto',
    dot:      'bg-slate-400',
    active:   'bg-slate-100 text-slate-700 border-slate-300',
    inactive: 'bg-white text-slate-400 border-slate-200',
  },
  {
    value:    'pendente',
    label:    'Pendente',
    dot:      'bg-orange-400',
    active:   'bg-orange-50 text-orange-700 border-orange-300',
    inactive: 'bg-white text-slate-400 border-slate-200',
  },
  {
    value:    'concluido',
    label:    'Concluído',
    dot:      'bg-emerald-500',
    active:   'bg-emerald-50 text-emerald-700 border-emerald-300',
    inactive: 'bg-white text-slate-400 border-slate-200',
  },
]

// ── CalendarioAdmin ───────────────────────────────────────────────────────────
export default function CalendarioAdmin({
  tickets, loading,
  onVerTicket, onDuplicarTicket, onAtenderTicket, onRefresh,
}: CalendarioAdminProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [dayModal, setDayModal]         = useState<{ day: Date; tickets: AdminTicket[] } | null>(null)
  const [editTicket,     setEditTicket]    = useState<AdminTicket | null>(null)
  const [activeStatuses, setActiveStatuses] = useState<Set<TicketStatus>>(
    new Set(['aberto', 'pendente'])
  )
  const [techFilter, setTechFilter] = useState<string>('all')

  function toggleStatus(s: TicketStatus) {
    setActiveStatuses(prev => {
      const next = new Set(prev)
      next.has(s) ? next.delete(s) : next.add(s)
      return next
    })
  }

  // Lista de técnicos únicos extraída dos tickets
  const technicians = useMemo(() => {
    const seen = new Map<string, string>()
    tickets.forEach(t => {
      if (t.tech_id && t.technician?.name) seen.set(t.tech_id, t.technician.name)
    })
    return Array.from(seen.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  }, [tickets])

  const filteredTickets = useMemo(
    () => tickets.filter(t =>
      activeStatuses.has(t.status) &&
      (techFilter === 'all' || t.tech_id === techFilter)
    ),
    [tickets, activeStatuses, techFilter]
  )

  const monthStart = startOfMonth(currentMonth)
  const monthEnd   = endOfMonth(currentMonth)
  const calStart   = startOfWeek(monthStart, { weekStartsOn: 0 })
  const calEnd     = endOfWeek(monthEnd,     { weekStartsOn: 0 })
  const days       = eachDayOfInterval({ start: calStart, end: calEnd })
  const today      = new Date()

  function ticketsForDay(day: Date): AdminTicket[] {
    const iso = format(day, 'yyyy-MM-dd')
    return filteredTickets.filter(t => t.scheduled_date === iso)
  }

  function handleDayClick(day: Date, dayTickets: AdminTicket[]) {
    if (dayTickets.length === 0) return
    setDayModal({ day, tickets: dayTickets })
  }

  const monthTitle  = format(currentMonth, 'MMMM yyyy', { locale: ptBR })
  const capitalised = monthTitle.charAt(0).toUpperCase() + monthTitle.slice(1)

  const MAX_VISIBLE = 2

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

        {/* Horizontal scroll wrapper for mobile */}
        <div className="overflow-x-auto">
          <div className="min-w-[560px]">

            {/* ── Calendar header ── */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="font-bold text-slate-800 text-lg">{capitalised}</h2>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentMonth(m => subMonths(m, 1))}
                  className="p-2 rounded-xl hover:bg-slate-100 transition-colors text-slate-500">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentMonth(new Date())}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 transition-colors border border-slate-200">
                  Hoje
                </button>
                <button
                  onClick={() => setCurrentMonth(m => addMonths(m, 1))}
                  className="p-2 rounded-xl hover:bg-slate-100 transition-colors text-slate-500">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* ── Filters bar ── */}
            <div className="flex items-center gap-3 px-6 py-2.5 border-b border-slate-100 bg-slate-50/40 flex-wrap">

              {/* Status chips */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wide">Status:</span>
                {STATUS_FILTERS.map(f => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => toggleStatus(f.value)}
                    className={[
                      'inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border transition-all',
                      activeStatuses.has(f.value) ? f.active : f.inactive,
                    ].join(' ')}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${activeStatuses.has(f.value) ? f.dot : 'bg-slate-300'}`} />
                    {f.label}
                    <span className={[
                      'text-[10px] font-bold px-1 py-px rounded-full ml-0.5',
                      activeStatuses.has(f.value) ? 'bg-white/70' : 'bg-slate-100 text-slate-400',
                    ].join(' ')}>
                      {tickets.filter(t => t.status === f.value).length}
                    </span>
                  </button>
                ))}
                {activeStatuses.size === 0 && (
                  <span className="text-[11px] text-slate-400 italic">Nenhum status selecionado</span>
                )}
              </div>

              {/* Divider */}
              <div className="hidden sm:block w-px h-5 bg-slate-200 mx-1" />

              {/* Technician dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wide whitespace-nowrap">Técnico:</span>
                <div className="relative">
                  <select
                    value={techFilter}
                    onChange={e => setTechFilter(e.target.value)}
                    className="appearance-none pl-2.5 pr-7 py-1 text-xs font-semibold rounded-full border border-slate-200 bg-white text-slate-600 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition cursor-pointer"
                  >
                    <option value="all">Todos</option>
                    {technicians.map(tech => (
                      <option key={tech.id} value={tech.id}>{tech.name}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                </div>
              </div>

            </div>

            {/* ── Weekday labels ── */}
            <div className="grid grid-cols-7 border-b border-slate-300 bg-slate-50">
              {WEEKDAYS.map(d => (
                <div key={d} className="py-2.5 text-center text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  {d}
                </div>
              ))}
            </div>

            {/* ── Day grid ── */}
            {loading ? (
              <div className="flex items-center justify-center h-64 text-slate-400 text-sm">
                Carregando chamados...
              </div>
            ) : (
              <div className="grid grid-cols-7 divide-x divide-slate-300">
                {days.map((day, idx) => {
                  const dayTickets     = ticketsForDay(day)
                  const isCurrentMonth = isSameMonth(day, currentMonth)
                  const isToday        = isSameDay(day, today)
                  const visible        = dayTickets.slice(0, MAX_VISIBLE)
                  const overflow       = dayTickets.length - visible.length
                  const isLastCol      = (idx + 1) % 7 === 0
                  const hasTickets     = dayTickets.length > 0

                  return (
                    <div
                      key={idx}
                      onClick={() => handleDayClick(day, dayTickets)}
                      className={[
                        'min-h-[100px] p-2 border-b border-slate-300 flex flex-col gap-1',
                        !isCurrentMonth ? 'bg-slate-50/60' : 'bg-white',
                        isLastCol ? 'border-r-0' : '',
                        hasTickets ? 'cursor-pointer hover:bg-blue-50/30 transition-colors' : '',
                      ].join(' ')}>

                      {/* Day number */}
                      <div className="flex justify-end mb-0.5">
                        <span className={[
                          'w-7 h-7 flex items-center justify-center rounded-full text-sm font-medium',
                          isToday
                            ? 'bg-brand-red text-white font-bold'
                            : isCurrentMonth
                              ? 'text-slate-700'
                              : 'text-slate-300',
                        ].join(' ')}>
                          {format(day, 'd')}
                        </span>
                      </div>

                      {/* Ticket pills */}
                      <div className="flex flex-col gap-0.5">
                        {visible.map(t => (
                          <div
                            key={t.id}
                            title={ticketLabel(t)}
                            className={[
                              'w-full text-left text-[11px] font-medium px-1.5 py-[3px] rounded-md truncate leading-tight flex items-center gap-1',
                              t.ticket_type === 'vistoria'
                                ? 'bg-violet-100 text-violet-800'
                                : 'bg-blue-100 text-blue-800',
                            ].join(' ')}>
                            <span className={[
                              'w-1.5 h-1.5 rounded-full shrink-0',
                              t.status === 'concluido' ? 'bg-emerald-500'
                              : t.status === 'pendente' ? 'bg-orange-500'
                              : 'bg-slate-400',
                            ].join(' ')} />
                            {ticketLabel(t)}
                          </div>
                        ))}

                        {/* Overflow indicator */}
                        {overflow > 0 && (
                          <div className="text-[10px] text-brand-red font-semibold pl-1 mt-0.5 hover:underline">
                            +{overflow} chamado{overflow > 1 ? 's' : ''}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

          </div>{/* end min-w */}
        </div>{/* end overflow-x-auto */}

        {/* ── Legend ── */}
        <div className="flex items-center gap-4 px-6 py-3 border-t border-slate-100 bg-slate-50/50 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-blue-100" />
              <span className="text-xs font-medium text-blue-800">Manutenção</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-violet-100" />
              <span className="text-xs font-medium text-violet-800">Vistoria</span>
            </div>
          </div>
          <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
            <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-400" /><span className="text-xs text-slate-500">Aberto</span></div>
            <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" /><span className="text-xs text-slate-500">Pendente</span></div>
            <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /><span className="text-xs text-slate-500">Concluído</span></div>
          </div>
          <span className="ml-auto text-xs text-slate-400">Clique no dia para ver todos</span>
        </div>
      </div>

      {/* ── Day modal ── */}
      {dayModal && (
        <DayTicketsModal
          day={dayModal.day}
          tickets={dayModal.tickets}
          onClose={() => setDayModal(null)}
          onVerTicket={onVerTicket}
          onEditTicket={t => setEditTicket(t)}
          onDuplicarTicket={onDuplicarTicket}
          onAtenderTicket={onAtenderTicket}
        />
      )}

      {/* ── Edit modal (local) ── */}
      <EditTicketModal
        ticket={editTicket}
        onClose={() => setEditTicket(null)}
        onSuccess={() => { setEditTicket(null); onRefresh() }}
      />
    </>
  )
}
