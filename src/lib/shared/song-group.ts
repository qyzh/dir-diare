import type { Song } from '../server/content/songs'

export type SongGroup = { date: string; display: string; songs: Song[] }

export function groupSongsByDate(songs: Song[]): SongGroup[] {
    const map = new Map<string, SongGroup>()
    for (const song of songs) {
        const date = song.date.slice(0, 10)
        if (!map.has(date)) {
            map.set(date, { date, display: date, songs: [] })
        }
        map.get(date)!.songs.push(song)
    }
    return Array.from(map.values())
}
