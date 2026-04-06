import { supabase } from './supabase'
import type { Snapshot } from '@/types/battlePass'

export async function getLatestSnapshots(players: string[]): Promise<Snapshot[]> {
  const results = await Promise.all(
    players.map(player =>
      supabase
        .from('battle_pass_snapshots')
        .select('*')
        .eq('player', player)
        .order('created_at', { ascending: false })
        .limit(1)
        .single(),
    ),
  )
  return results.filter(r => r.data != null).map(r => r.data as Snapshot)
}

export async function getSeasonHistory(players: string[]): Promise<Snapshot[]> {
  const { data, error } = await supabase
    .from('battle_pass_snapshots')
    .select('*')
    .in('player', players)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data as Snapshot[]
}
