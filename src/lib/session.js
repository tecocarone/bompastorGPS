import { supabase, isSupabaseConfigured } from './supabase'

// ============================================================
// Sessão ao vivo (tempo real). Governa o estado da sala:
//   - qual slide o líder está mostrando
//   - se o GPS começou / terminou
//   - respostas anônimas das enquetes
//   - contagem de participantes (via presence)
//
// Com Supabase: usa Realtime (Postgres changes + broadcast + presence).
// Sem Supabase (modo preview): usa BroadcastChannel pra sincronizar
// entre abas do mesmo navegador, então você consegue testar líder+participante
// abrindo duas abas.
// ============================================================

// gera um código curto de sala (4 caracteres)
export function makeRoomCode() {
  return Math.random().toString(36).slice(2, 6).toUpperCase()
}

// ---------- Implementação com Supabase ----------
function createSupabaseSession(roomCode, role) {
  const channel = supabase.channel(`gps-room-${roomCode}`, {
    config: { presence: { key: crypto.randomUUID() } },
  })

  const listeners = { state: [], answers: [], presence: [] }

  channel
    .on('broadcast', { event: 'state' }, ({ payload }) => {
      listeners.state.forEach((cb) => cb(payload))
    })
    .on('broadcast', { event: 'answer' }, ({ payload }) => {
      listeners.answers.forEach((cb) => cb(payload))
    })
    .on('presence', { event: 'sync' }, () => {
      const count = Object.keys(channel.presenceState()).length
      listeners.presence.forEach((cb) => cb(count))
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED' && role === 'participant') {
        await channel.track({ joined_at: Date.now() })
      }
    })

  return {
    onState: (cb) => listeners.state.push(cb),
    onAnswer: (cb) => listeners.answers.push(cb),
    onPresence: (cb) => listeners.presence.push(cb),
    setState: (state) =>
      channel.send({ type: 'broadcast', event: 'state', payload: state }),
    sendAnswer: (answer) =>
      channel.send({ type: 'broadcast', event: 'answer', payload: answer }),
    leave: () => supabase.removeChannel(channel),
  }
}

// ---------- Implementação preview (BroadcastChannel) ----------
function createLocalSession(roomCode, role) {
  const bc = new BroadcastChannel(`gps-room-${roomCode}`)
  const listeners = { state: [], answers: [], presence: [] }
  let presenceCount = 0
  const myId = Math.random().toString(36).slice(2)
  const peers = new Set()

  bc.onmessage = (e) => {
    const { event, payload } = e.data
    if (event === 'state') listeners.state.forEach((cb) => cb(payload))
    if (event === 'answer') listeners.answers.forEach((cb) => cb(payload))
    if (event === 'join') {
      peers.add(payload.id)
      // responde pra quem já estava, pra contagem convergir
      bc.postMessage({ event: 'here', payload: { id: myId, role } })
      updatePresence()
    }
    if (event === 'here') {
      peers.add(payload.id)
      updatePresence()
    }
    if (event === 'leave') {
      peers.delete(payload.id)
      updatePresence()
    }
  }

  function updatePresence() {
    presenceCount = peers.size
    listeners.presence.forEach((cb) => cb(presenceCount))
  }

  if (role === 'participant') {
    bc.postMessage({ event: 'join', payload: { id: myId, role } })
  }

  return {
    onState: (cb) => listeners.state.push(cb),
    onAnswer: (cb) => listeners.answers.push(cb),
    onPresence: (cb) => listeners.presence.push(cb),
    setState: (state) => bc.postMessage({ event: 'state', payload: state }),
    sendAnswer: (answer) => bc.postMessage({ event: 'answer', payload: answer }),
    leave: () => {
      bc.postMessage({ event: 'leave', payload: { id: myId } })
      bc.close()
    },
  }
}

export function createSession(roomCode, role) {
  return isSupabaseConfigured
    ? createSupabaseSession(roomCode, role)
    : createLocalSession(roomCode, role)
}
