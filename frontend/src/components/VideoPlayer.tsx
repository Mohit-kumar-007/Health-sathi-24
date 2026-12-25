import { useState, type SyntheticEvent } from 'react'
import { embedUrl } from '../lib/youtube'

interface VideoPlayerProps {
  videoId: string | null
  title: string
}

export function VideoPlayer({ videoId, title }: VideoPlayerProps) {
  const [youtubeOnlyId, setYoutubeOnlyId] = useState<string | null>(null)

  // Only a video that never opened counts as "no file of our own". A dropped connection halfway through does not.
  function handleError(event: SyntheticEvent<HTMLVideoElement>) {
    if (event.currentTarget.readyState === 0) setYoutubeOnlyId(videoId)
  }

  if (!videoId) {
    return (
      <div className="flex aspect-video items-center justify-center rounded-2xl bg-pale text-ink-soft">
        The video for this lesson isn't available yet.
      </div>
    )
  }

  // Our own file is public/videos/<YouTube ID>.mp4. A lesson without one plays from YouTube instead.
  if (videoId !== youtubeOnlyId) {
    // Captions are part of the picture, so there is no separate <track>.
    return (
      <div className="aspect-video overflow-hidden rounded-2xl bg-navy">
        <video
          key={videoId}
          className="h-full w-full"
          src={`/videos/${videoId}.mp4`}
          onError={handleError}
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
