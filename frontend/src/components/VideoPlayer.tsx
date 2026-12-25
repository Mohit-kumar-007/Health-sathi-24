import { ownVideoUrl } from '../lib/ownVideos'
import { embedUrl } from '../lib/youtube'

interface VideoPlayerProps {
  videoId: string | null
  title: string
}

export function VideoPlayer({ videoId, title }: VideoPlayerProps) {
  if (!videoId) {
    return (
      <div className="flex aspect-video items-center justify-center rounded-2xl bg-pale text-ink-soft">
        The video for this lesson isn't available yet.
      </div>
    )
  }

  const ownUrl = ownVideoUrl(videoId)
  if (ownUrl) {
    // Captions are part of the picture, so there is no separate <track>.
    return (
      <div className="aspect-video overflow-hidden rounded-2xl bg-navy">
        <video
          key={videoId}
          className="h-full w-full"
          src={ownUrl}
          aria-label={title}
          controls
          playsInline
          preload="metadata"
        />
      </div>
    )
  }

  // The sandbox leaves out allow-popups and allow-top-navigation, so clicking the YouTube logo or title
  // inside the player does nothing: the learner stays on the site.
  return (
    <div className="aspect-video overflow-hidden rounded-2xl bg-navy">
      <iframe
        key={videoId}
        className="h-full w-full"
        src={embedUrl(videoId)}
        title={title}
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        sandbox="allow-scripts allow-same-origin allow-presentation"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  )
}
