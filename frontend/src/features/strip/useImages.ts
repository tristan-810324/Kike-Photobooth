import { useEffect, useState } from 'react'
import { loadImage } from './render'

// Loads photos (data URLs) into image elements, and waits for the web fonts the strip uses
export function useImages(sources: string[]): { images: HTMLImageElement[]; ready: boolean } {
  const [loaded, setLoaded] = useState<{ key: string; images: HTMLImageElement[] } | null>(null)
  const key = sources.join('|').length + ':' + sources.map((s) => s.length).join(',') + ':' + (sources[0]?.slice(-24) ?? '')

  useEffect(() => {
    let cancelled = false
    Promise.all([Promise.all(sources.map(loadImage)), document.fonts?.ready ?? Promise.resolve()])
      .then(([images]) => {
        if (!cancelled) setLoaded({ key, images })
      })
      .catch(() => {
        if (!cancelled) setLoaded({ key, images: [] })
      })
    return () => {
      cancelled = true
    }
    // sources is represented by key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const ready = loaded?.key === key && loaded.images.length === sources.length
  return { images: ready ? loaded.images : [], ready }
}
